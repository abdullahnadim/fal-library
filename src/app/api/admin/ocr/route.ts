import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { extractHangerLabelFromBuffer, getOcrConfigStatus } from "@/lib/ocr";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(getOcrConfigStatus());
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Label image file is required." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await extractHangerLabelFromBuffer(
      buffer,
      file.type || "image/jpeg"
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("OCR extraction error:", error);
    return NextResponse.json(
      { error: "OCR extraction failed. Please enter fields manually." },
      { status: 500 }
    );
  }
}
