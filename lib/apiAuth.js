import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";

// Returns the logged-in user from the auth_token cookie, or null.
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  return token ? await verifyToken(token) : null;
}
