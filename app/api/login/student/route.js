
import { NextResponse } from "next/server";

const students = [
  { id: 1, username: "Muneeb", password: "123" },
  { id: 2, username: "Saidal", password: "1276" },
  { id: 3, username: "Hamad", password: "13" },
];

export async function GET() {
  return NextResponse.json({
    message: "Students fetched successfully",
    students: students,
  });
}
