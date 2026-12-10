import { NextResponse } from "next/server";
import dbConnection from "@/lib/db";
import { getCurrentUser } from "@/lib/apiAuth";
import Purchase from "@/models/Purchase";
import Bill from "@/models/Bill";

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

    const purchase = await Purchase.findById(id)
      .populate("supplier", "name phone initialBalance status")
      .lean();

    if (!purchase) {
      return NextResponse.json(
        { success: false, error: "Purchase not found" },
        { status: 404 },
      );
    }

    const bill = await Bill.findOne({ purchase: purchase._id }).lean();

    return NextResponse.json(
      { success: true, data: { purchase, bill } },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
