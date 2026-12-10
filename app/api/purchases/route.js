import { NextResponse } from "next/server";
import dbConnection from "@/lib/db";
import { getCurrentUser } from "@/lib/apiAuth";
import Purchase from "@/models/Purchase";
import Bill from "@/models/Bill";
import Product from "@/models/Product";
import Supplier from "@/models/Supplier";

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function generateNumber(prefix) {
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${date}-${random}`;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Please login first" },
        { status: 401 },
      ),
    };
  }
  if (user.role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Admins only" },
        { status: 403 },
      ),
    };
  }
  return { user };
}

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    await dbConnection();

    const purchases = await Purchase.find()
      .populate("supplier", "name phone status")
      .sort({ purchaseDate: -1, createdAt: -1 })
      .lean();

    const bills = await Bill.find({
      purchase: { $in: purchases.map((purchase) => purchase._id) },
    }).lean();

    const billByPurchase = new Map(
      bills.map((bill) => [String(bill.purchase), bill]),
    );

    const data = purchases.map((purchase) => ({
      ...purchase,
      bill: billByPurchase.get(String(purchase._id)) || null,
    }));

    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    await dbConnection();
    const body = await request.json();
    const { supplier: supplierId, purchaseDate, dueDate, note, items } = body;

    if (!supplierId) {
      return NextResponse.json(
        { success: false, error: "Supplier is required" },
        { status: 400 },
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "At least one product is required" },
        { status: 400 },
      );
    }

    const supplier = await Supplier.findById(supplierId);
    if (!supplier) {
      return NextResponse.json(
        { success: false, error: "Supplier not found" },
        { status: 404 },
      );
    }

    const productIds = items.map((item) => item?.product).filter(Boolean);
    const products = await Product.find({ _id: { $in: productIds } });
    const productById = new Map(
      products.map((product) => [String(product._id), product]),
    );

    const normalizedItems = [];

    for (const item of items) {
      const product = productById.get(String(item?.product));
      const quantity = Number(item?.quantity);
      const unitCost = Number(item?.unitCost);

      if (!product) {
        return NextResponse.json(
          { success: false, error: "One of the selected products was not found" },
          { status: 400 },
        );
      }

      if (!Number.isFinite(quantity) || quantity <= 0) {
        return NextResponse.json(
          {
            success: false,
            error: `Quantity for ${product.name} must be greater than 0`,
          },
          { status: 400 },
        );
      }

      if (!Number.isFinite(unitCost) || unitCost < 0) {
        return NextResponse.json(
          {
            success: false,
            error: `Unit cost for ${product.name} cannot be negative`,
          },
          { status: 400 },
        );
      }

      normalizedItems.push({
        product: product._id,
        sku: product.sku,
        name: product.name,
        quantity,
        unitCost: round2(unitCost),
        lineTotal: round2(quantity * unitCost),
      });
    }

    const totalAmount = round2(
      normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    );

    const parsedPurchaseDate = purchaseDate
      ? new Date(purchaseDate)
      : new Date();

    if (Number.isNaN(parsedPurchaseDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "Invalid purchase date" },
        { status: 400 },
      );
    }

    const parsedDueDate = dueDate
      ? new Date(dueDate)
      : addDays(parsedPurchaseDate, 30);

    if (Number.isNaN(parsedDueDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "Invalid due date" },
        { status: 400 },
      );
    }

    const purchase = await Purchase.create({
      invoiceNo: generateNumber("PUR"),
      supplier: supplier._id,
      purchaseDate: parsedPurchaseDate,
      items: normalizedItems,
      totalAmount,
      note: note || "",
    });

    let bill;

    try {
      bill = await Bill.create({
        billNumber: generateNumber("BILL"),
        purchase: purchase._id,
        supplier: supplier._id,
        supplierName: supplier.name,
        supplierPhone: supplier.phone,
        amount: totalAmount,
        paidAmount: 0,
        dueDate: parsedDueDate,
        status: "unpaid",
        payments: [],
      });

      await Product.bulkWrite(
        normalizedItems.map((item) => ({
          updateOne: {
            filter: { _id: item.product },
            update: { $inc: { availableQty: item.quantity } },
          },
        })),
      );
    } catch (error) {
      // Roll back the purchase if the bill or stock update failed.
      await Purchase.findByIdAndDelete(purchase._id).catch(() => {});
      throw error;
    }

    return NextResponse.json(
      { success: true, data: { purchase, bill } },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}

export async function DELETE(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    await dbConnection();
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Purchase ID is required" },
        { status: 400 },
      );
    }

    const purchase = await Purchase.findById(id);
    if (!purchase) {
      return NextResponse.json(
        { success: false, error: "Purchase not found" },
        { status: 404 },
      );
    }

    const bill = await Bill.findOne({ purchase: purchase._id });

    if (bill && bill.paidAmount > 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Cannot delete a purchase whose bill already has payments recorded",
        },
        { status: 400 },
      );
    }

    if (bill) {
      await Bill.findByIdAndDelete(bill._id);
    }

    await Product.bulkWrite(
      purchase.items.map((item) => ({
        updateOne: {
          filter: { _id: item.product },
          update: { $inc: { availableQty: -item.quantity } },
        },
      })),
    );

    await Purchase.findByIdAndDelete(purchase._id);

    return NextResponse.json(
      {
        success: true,
        message: "Purchase deleted and stock reversed",
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}
