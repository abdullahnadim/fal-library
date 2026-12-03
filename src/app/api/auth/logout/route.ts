import { NextResponse } from "next/server";
import { LIBRARY_PASS_COOKIE_NAME, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete(LIBRARY_PASS_COOKIE_NAME);
  return response;
}
