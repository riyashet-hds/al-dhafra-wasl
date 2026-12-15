import { timingSafeEqual } from "crypto";
export function isAdmin(req: Request): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  const got = req.headers.get("x-admin-password") ?? "";
  if (!expected) return false;
  const a = Buffer.from(expected), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}
