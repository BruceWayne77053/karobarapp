import { NextResponse } from "next/server";
import Customer from "@/models/Customer";
import dbConnection from "@/lib/db";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;

  // Authentication check
  if (!user) {
    return NextResponse.json({ error: "Please login first" }, { status: 401 });
  }

  // Authorization check
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admins only" }, { status: 403 });
  }

  try {
    await dbConnection();
    const customers = await Customer.find({}).sort({ createdAt: -1 });
    return NextResponse.json(
      { success: true, data: customers },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;

  // Authentication check
  if (!user) {
    return NextResponse.json({ error: "Please login first" }, { status: 401 });
  }

  // Authorization check
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admins only" }, { status: 403 });
  }

  try {
    await dbConnection();
    const body = await request.json();
    const newCustomer = await Customer.create({
      name: body.name,
      phone: body.phone,
      initialBalance: Number(body.initialBalance) || 0,
      status: body.status || "active",
    });
    return NextResponse.json(
      { success: true, data: newCustomer },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}

export async function PUT(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;

  // Authentication check
  if (!user) {
    return NextResponse.json({ error: "Please login first" }, { status: 401 });
  }

  // Authorization check
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admins only" }, { status: 403 });
  }

  try {
    await dbConnection();
    const body = await request.json();
    const { _id, name, phone, initialBalance, status } = body;

    if (!_id) {
      return NextResponse.json(
        { success: false, error: "Customer ID is required" },
        { status: 400 },
      );
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (initialBalance !== undefined)
      updateData.initialBalance = Number(initialBalance) || 0;
    if (status !== undefined) updateData.status = status;

    const updatedCustomer = await Customer.findByIdAndUpdate(_id, updateData, {
      new: true,
    });

    if (!updatedCustomer) {
      return NextResponse.json(
        { success: false, error: "Customer not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { success: true, data: updatedCustomer },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;

  // Authentication check
  if (!user) {
    return NextResponse.json({ error: "Please login first" }, { status: 401 });
  }

  // Authorization check
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admins only" }, { status: 403 });
  }

  try {
    await dbConnection();
    const body = await request.json();
    const { _id } = body;

    if (!_id) {
      return NextResponse.json(
        { success: false, error: "Customer ID is required" },
        { status: 400 },
      );
    }

    const deletedCustomer = await Customer.findByIdAndUpdate(
      _id,
      { status: "inactive" },
      { new: true },
    );

    if (!deletedCustomer) {
      return NextResponse.json(
        { success: false, error: "Customer not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { success: true, data: deletedCustomer, message: "Customer deactivated" },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}
