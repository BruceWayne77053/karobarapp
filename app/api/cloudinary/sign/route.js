// app/api/cloudinary/sign/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import cloudinary from "@/lib/cloudinary";
import { verifyToken } from "@/lib/auth";

export async function POST(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  const user = token ? await verifyToken(token) : null;

  if (!user) {
    return NextResponse.json({ error: "Please login first" }, { status: 401 });
  }

  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admins only" }, { status: 403 });
  }

  try {
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!apiSecret || /^\*+$/.test(apiSecret)) {
      return NextResponse.json(
        {
          error:
            "Cloudinary API secret is not configured. Set the real secret in .env.",
        },
        { status: 500 },
      );
    }

    const { paramsToSign } = await request.json();

    if (!paramsToSign || typeof paramsToSign !== "object") {
      return NextResponse.json(
        { error: "paramsToSign is required" },
        { status: 400 },
      );
    }

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      apiSecret,
    );

    return NextResponse.json({ signature });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
