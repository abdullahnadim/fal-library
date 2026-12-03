export interface OcrExtractedField {
  value: string | null;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  needsVerification: boolean;
}

export interface OcrExtractionResult {
  configured: boolean;
  provider: string | null;
  message: string;
  fields?: {
    referenceNumber: OcrExtractedField;
    hangerPreparingDate: OcrExtractedField;
    style: OcrExtractedField;
    fabricConstruction: OcrExtractedField;
    fabricComposition: OcrExtractedField;
    yarnCount: OcrExtractedField;
    stitchLength: OcrExtractedField;
    color: OcrExtractedField;
    gsmText: OcrExtractedField;
    dyeingBatchNumber: OcrExtractedField;
    machineSpecification: OcrExtractedField;
    machineDiameter: OcrExtractedField;
    gauge: OcrExtractedField;
    finishedWidth: OcrExtractedField;
    specialFinish: OcrExtractedField;
    remarks: OcrExtractedField;
  };
}

export function getOcrConfigStatus() {
  const provider = (process.env.OCR_PROVIDER || "").trim();
  const apiKey = (process.env.AI_OCR_API_KEY || "").trim();
  const configured = Boolean(provider && apiKey);
  return {
    configured,
    provider: configured ? provider : null,
  };
}

/**
 * Integration-ready hanger label OCR service.
 * Never fabricates extracted values when no OCR provider is configured.
 * If OCR_PROVIDER="openai" and AI_OCR_API_KEY are configured, calls OpenAI Vision JSON extraction
 * with strict rules to preserve original units and flag uncertain fields.
 */
export async function extractHangerLabelFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<OcrExtractionResult> {
  const status = getOcrConfigStatus();
  if (!status.configured) {
    return {
      configured: false,
      provider: null,
      message:
        "AI OCR is not configured (OCR_PROVIDER / AI_OCR_API_KEY missing in environment). Retain the uploaded label photo as a reference and enter or verify the specification fields manually.",
    };
  }

  if (status.provider?.toLowerCase() === "openai") {
    const apiKey = process.env.AI_OCR_API_KEY!;
    const base64 = buffer.toString("base64");
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You extract printed technical specifications from physical textile fabric hanger labels. Never invent missing values; return null for unreadable or absent fields. Preserve exact units and original spelling. Mark any partially legible field with needsVerification: true and confidence: 'LOW' or 'MEDIUM'. Return JSON with key 'fields' containing keys: referenceNumber, hangerPreparingDate, style, fabricConstruction, fabricComposition, yarnCount, stitchLength, color, gsmText, dyeingBatchNumber, machineSpecification, machineDiameter, gauge, finishedWidth, specialFinish, remarks, each as { value, confidence, needsVerification }.",
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extract the printed specification table from this Northern Tosrifa Group fabric hanger label.",
              },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64}` },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`OCR provider request failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OCR provider returned an empty response");
    }
    const parsed = JSON.parse(content);
    return {
      configured: true,
      provider: "openai",
      message: "Fields extracted via OCR. All values require human verification before publishing.",
      fields: parsed.fields,
    };
  }

  return {
    configured: false,
    provider: status.provider,
    message: `Unsupported OCR_PROVIDER "${status.provider}". Please use manual entry or configure "openai".`,
  };
}
