import { NextResponse } from "next/server";
import dbConnection from "@/lib/db";
import { getCurrentUser } from "@/lib/apiAuth";
import CustomerBill from "@/models/CustomerBill";

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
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

    const bills = await CustomerBill.find()
      .populate("customer", "name phone status")
      .populate("sale", "invoiceNo saleDate")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, data: bills }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

export async function PATCH(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    await dbConnection();
    const body = await request.json();
    const { id, amount, paidOn, note } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Bill ID is required" },
        { status: 400 },
      );
    }

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return NextResponse.json(
        { success: false, error: "Payment amount must be greater than 0" },
        { status: 400 },
      );
    }

    const bill = await CustomerBill.findById(id);

    if (!bill) {
      return NextResponse.json(
        { success: false, error: "Bill not found" },
        { status: 404 },
      );
    }

    const balance = round2(bill.amount - bill.paidAmount);

    if (paymentAmount > balance + 0.001) {
      return NextResponse.json(
        {
          success: false,
          error: `Payment exceeds the remaining balance of ${balance}`,
        },
        { status: 400 },
      );
    }

    const parsedPaidOn = paidOn ? new Date(paidOn) : new Date();

    if (Number.isNaN(parsedPaidOn.getTime())) {
      return NextResponse.json(
        { success: false, error: "Invalid payment date" },
        { status: 400 },
      );
    }

    bill.paidAmount = round2(bill.paidAmount + paymentAmount);
    bill.payments.push({
      amount: round2(paymentAmount),
      paidOn: parsedPaidOn,
      note: note || "",
    });

    if (bill.paidAmount >= bill.amount) {
      bill.status = "paid";
    } else if (bill.paidAmount > 0) {
      bill.status = "partial";
    } else {
      bill.status = "unpaid";
    }

    await bill.save();

    return NextResponse.json(
      { success: true, data: bill },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}
