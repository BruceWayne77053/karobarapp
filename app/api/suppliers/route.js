import { NextResponse } from "next/server";
import Supplier from "@/models/Supplier";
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
    const suppliers = await Supplier.find({}).sort({ createdAt: -1 });
    return NextResponse.json(
      { success: true, data: suppliers },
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
    const newSupplier = await Supplier.create({
      name: body.name,
      phone: body.phone,
      initialBalance: Number(body.initialBalance) || 0,
      status: body.status || "active",
    });
    return NextResponse.json(
      { success: true, data: newSupplier },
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
        { success: false, error: "Supplier ID is required" },
        { status: 400 },
      );
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (initialBalance !== undefined)
      updateData.initialBalance = Number(initialBalance) || 0;
    if (status !== undefined) updateData.status = status;

    const updatedSupplier = await Supplier.findByIdAndUpdate(_id, updateData, {
      new: true,
    });

    if (!updatedSupplier) {
      return NextResponse.json(
        { success: false, error: "Supplier not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { success: true, data: updatedSupplier },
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
        { success: false, error: "Supplier ID is required" },
        { status: 400 },
      );
    }

    const deletedSupplier = await Supplier.findByIdAndUpdate(
      _id,
      { status: "inactive" },
      { new: true },
    );

    if (!deletedSupplier) {
      return NextResponse.json(
        { success: false, error: "Supplier not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { success: true, data: deletedSupplier, message: "Supplier deactivated" },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    );
  }
}
