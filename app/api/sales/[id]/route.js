import { NextResponse } from "next/server";
import dbConnection from "@/lib/db";
import { getCurrentUser } from "@/lib/apiAuth";
import Sale from "@/models/Sale";
import CustomerBill from "@/models/CustomerBill";

export async function GET(request, { params }) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Please login first" }, { status: 401 });
  }

  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Admins only" },
      { status: 403 },
    );
  }

  try {
    await dbConnection();
    const { id } = await params;

    const sale = await Sale.findById(id)
      .populate("customer", "name phone initialBalance status")
      .lean();

    if (!sale) {
      return NextResponse.json(
        { success: false, error: "Sale not found" },
        { status: 404 },
      );
    }

    const bill = await CustomerBill.findOne({ sale: sale._id }).lean();

    return NextResponse.json(
      { success: true, data: { sale, bill } },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
