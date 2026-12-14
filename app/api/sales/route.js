import { NextResponse } from "next/server";
import dbConnection from "@/lib/db";
import { getCurrentUser } from "@/lib/apiAuth";
import Sale from "@/models/Sale";
import CustomerBill from "@/models/CustomerBill";
import Product from "@/models/Product";
import Customer from "@/models/Customer";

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

    const sales = await Sale.find()
      .populate("customer", "name phone status")
      .sort({ saleDate: -1, createdAt: -1 })
      .lean();

    const bills = await CustomerBill.find({
      sale: { $in: sales.map((sale) => sale._id) },
    }).lean();

    const billBySale = new Map(
      bills.map((bill) => [String(bill.sale), bill]),
    );

    const data = sales.map((sale) => ({
      ...sale,
      bill: billBySale.get(String(sale._id)) || null,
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
    const {
      customer: customerId,
      saleDate,
      dueDate,
      note,
      items,
      paidAmount: requestedPaidAmount,
      paidInFull,
    } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "At least one product is required" },
        { status: 400 },
      );
    }

    let customer;

    if (customerId) {
      customer = await Customer.findById(customerId);
      if (!customer) {
        return NextResponse.json(
          { success: false, error: "Customer not found" },
          { status: 404 },
        );
      }
    } else {
      // POS default customer. Reuse the same record for every walk-in sale.
      customer = await Customer.findOneAndUpdate(
        { name: "Walk-in Customer" },
        {
          $setOnInsert: {
            name: "Walk-in Customer",
            phone: "0000000000",
            initialBalance: 0,
            status: "active",
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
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
      const unitPrice = Number(item?.unitPrice);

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

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return NextResponse.json(
          {
            success: false,
            error: `Unit price for ${product.name} cannot be negative`,
          },
          { status: 400 },
        );
      }

      normalizedItems.push({
        product: product._id,
        sku: product.sku,
        name: product.name,
        quantity,
        unitPrice: round2(unitPrice),
        lineTotal: round2(quantity * unitPrice),
      });
    }

    // Validate stock using the total quantity per product, so adding the same
    // product on multiple lines cannot oversell it.
    const requiredQtyByProduct = new Map();
    for (const item of normalizedItems) {
      const key = String(item.product);
      requiredQtyByProduct.set(
        key,
        (requiredQtyByProduct.get(key) || 0) + item.quantity,
      );
    }

    for (const [productId, requiredQty] of requiredQtyByProduct) {
      const product = productById.get(productId);
      const availableQty = Number(product.availableQty || 0);

      if (availableQty < requiredQty) {
        return NextResponse.json(
          {
            success: false,
            error: `Not enough stock for ${product.name}. Available: ${availableQty}, required: ${requiredQty}`,
          },
          { status: 400 },
        );
      }
    }

    const totalAmount = round2(
      normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    );

    const rawPaidAmount = Number(requestedPaidAmount || 0);

    if (!Number.isFinite(rawPaidAmount) || rawPaidAmount < 0) {
      return NextResponse.json(
        { success: false, error: "Paid amount cannot be negative" },
        { status: 400 },
      );
    }

    // A payment can never exceed the bill. Change (cash tendered above the
    // total) is handled by the POS client and is not stored on the bill.
    // "paidInFull" guarantees a POS sale settles the bill even if the client
    // and server round line totals differently by a cent.
    const appliedPayment =
      paidInFull === true
        ? totalAmount
        : round2(Math.min(rawPaidAmount, totalAmount));

    const parsedSaleDate = saleDate ? new Date(saleDate) : new Date();

    if (Number.isNaN(parsedSaleDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "Invalid sale date" },
        { status: 400 },
      );
    }

    const parsedDueDate = dueDate
      ? new Date(dueDate)
      : addDays(parsedSaleDate, 30);

    if (Number.isNaN(parsedDueDate.getTime())) {
      return NextResponse.json(
        { success: false, error: "Invalid due date" },
        { status: 400 },
      );
    }

    if (parsedDueDate < parsedSaleDate) {
      return NextResponse.json(
        {
          success: false,
          error: "Payment due date cannot be before the sale date",
        },
        { status: 400 },
      );
    }

    const sale = await Sale.create({
      invoiceNo: generateNumber("SAL"),
      customer: customer._id,
      saleDate: parsedSaleDate,
      items: normalizedItems,
      totalAmount,
      note: note || "",
    });

    let bill;

    try {
      bill = await CustomerBill.create({
        billNumber: generateNumber("CINV"),
        sale: sale._id,
        customer: customer._id,
        customerName: customer.name,
        customerPhone: customer.phone,
        amount: totalAmount,
        paidAmount: appliedPayment,
        dueDate: parsedDueDate,
        status:
          appliedPayment > 0 && appliedPayment >= totalAmount
            ? "paid"
            : appliedPayment > 0
              ? "partial"
              : "unpaid",
        payments:
          appliedPayment > 0
            ? [
                {
                  amount: appliedPayment,
                  paidOn: parsedSaleDate,
                  note: "Paid at POS",
                },
              ]
            : [],
      });

      await Product.bulkWrite(
        [...requiredQtyByProduct.entries()].map(([productId, quantity]) => ({
          updateOne: {
            filter: { _id: productId },
            update: { $inc: { availableQty: -quantity } },
          },
        })),
      );
    } catch (error) {
      // Roll back the sale and invoice if the stock update failed.
      if (bill) {
        await CustomerBill.findByIdAndDelete(bill._id).catch(() => {});
      }
      await Sale.findByIdAndDelete(sale._id).catch(() => {});
      throw error;
    }

    return NextResponse.json(
      { success: true, data: { sale, bill } },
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
        { success: false, error: "Sale ID is required" },
        { status: 400 },
      );
    }

    const sale = await Sale.findById(id);
    if (!sale) {
      return NextResponse.json(
        { success: false, error: "Sale not found" },
        { status: 404 },
      );
    }

    const bill = await CustomerBill.findOne({ sale: sale._id });

    if (bill && bill.paidAmount > 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Cannot delete a sale whose invoice already has payments recorded",
        },
        { status: 400 },
      );
    }

    if (bill) {
      await CustomerBill.findByIdAndDelete(bill._id);
    }

    const restoreQtyByProduct = new Map();
    for (const item of sale.items) {
      const key = String(item.product);
      restoreQtyByProduct.set(
        key,
        (restoreQtyByProduct.get(key) || 0) + item.quantity,
      );
    }

    await Product.bulkWrite(
      [...restoreQtyByProduct.entries()].map(([productId, quantity]) => ({
        updateOne: {
          filter: { _id: productId },
          update: { $inc: { availableQty: quantity } },
        },
      })),
    );

    await Sale.findByIdAndDelete(sale._id);

    return NextResponse.json(
      {
        success: true,
        message: "Sale deleted and stock restored",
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
