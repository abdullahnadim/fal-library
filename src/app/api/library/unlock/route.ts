import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  LIBRARY_PASS_COOKIE_NAME,
  signLibraryPassToken,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const passcode = typeof body?.passcode === "string" ? body.passcode.trim() : "";

    if (!passcode) {
      return NextResponse.json({ error: "Access passcode is required." }, { status: 400 });
    }

    const setting = await prisma.appSetting.findUnique({ where: { id: "default" } });
    if (!setting?.libraryPasscodeHash) {
      return NextResponse.json(
        { error: "Library passcode has not been configured by an administrator." },
        { status: 400 }
      );
    }

    const valid = await verifyPassword(passcode, setting.libraryPasscodeHash);
    if (!valid) {
      return NextResponse.json({ error: "Incorrect library passcode." }, { status: 401 });
    }

    const token = await signLibraryPassToken();
    const response = NextResponse.json({ unlocked: true });
    response.cookies.set(LIBRARY_PASS_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch (error) {
    console.error("Library unlock error:", error);
    return NextResponse.json({ error: "Failed to verify passcode." }, { status: 500 });
  }
}
