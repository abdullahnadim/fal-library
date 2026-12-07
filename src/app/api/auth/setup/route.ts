import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

export async function GET() {
  try {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    return NextResponse.json({ needsSetup: adminCount === 0 });
  } catch {
    return NextResponse.json({ needsSetup: false });
  }
}

export async function POST(request: Request) {
  try {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount > 0) {
      return NextResponse.json(
        { error: "Initial setup is already complete. Please sign in." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Name, valid email, and a password of at least 8 characters are required." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
    });

    const token = await signSessionToken({
      userId: created.id,
      email: created.email,
      name: created.name,
      role: "ADMIN",
    });

    const response = NextResponse.json(
      {
        user: {
          id: created.id,
          email: created.email,
          name: created.name,
          role: "ADMIN",
        },
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Setup error:", error);
    return NextResponse.json({ error: "Failed to complete initial admin setup." }, { status: 500 });
  }
}
