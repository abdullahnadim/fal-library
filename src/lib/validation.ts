import { z } from "zod";

export const FABRIC_STATUS_VALUES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const IMAGE_TYPE_VALUES = [
  "MAIN_SWATCH",
  "CLOSEUP_TEXTURE",
  "FULL_HANGER",
  "LABEL",
  "ADDITIONAL_ANGLE",
] as const;

export const IMAGE_TYPE_LABELS: Record<string, string> = {
  MAIN_SWATCH: "Main Swatch",
  CLOSEUP_TEXTURE: "Close-up Texture",
  FULL_HANGER: "Full Hanger",
  LABEL: "Hanger Label",
  ADDITIONAL_ANGLE: "Additional Angle",
};

const optionalString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === "" || val === undefined ? null : val));

const optionalInt = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const num = typeof val === "number" ? val : Number(String(val).trim());
    return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
  });

export const fabricInputSchema = z.object({
  referenceNumber: z.string().trim().min(1, "Reference Number is required").max(80),
  hangerReference: optionalString,
  fabricName: z.string().trim().min(1, "Fabric Name is required").max(160),
  hangerPreparingDate: optionalString,
  style: optionalString,
  fabricConstruction: optionalString,
  fabricComposition: optionalString,
  yarnCount: optionalString,
  stitchLength: optionalString,
  color: optionalString,
  gsm: optionalInt,
  foundGsm: optionalInt,
  gsmText: optionalString,
  dyeingBatchNumber: optionalString,
  machineSpecification: optionalString,
  machineDiameter: optionalString,
  gauge: optionalString,
  finishedWidth: optionalString,
  specialFinish: optionalString,
  remarks: optionalString,
  description: optionalString,
  technicalNotes: optionalString,
  applications: optionalString,
  availableColors: optionalString,
  status: z.enum(FABRIC_STATUS_VALUES).default("DRAFT"),
  isFeatured: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  dataSource: z
    .enum(["MANUAL", "PHYSICAL_HANGER_SAMPLE", "CSV_IMPORT", "OCR_VERIFIED"])
    .default("MANUAL"),
  ocrMetadata: optionalString,
  categoryIds: z.array(z.string().min(1)).default([]),
});

export type FabricInput = z.infer<typeof fabricInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(120),
  description: optionalString,
  imageUrl: optionalString,
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export function parseGsmFields(rawGsm?: string | number | null, rawFoundGsm?: string | number | null) {
  if (typeof rawGsm === "number") {
    return {
      gsm: Number.isFinite(rawGsm) && rawGsm > 0 ? Math.round(rawGsm) : null,
      foundGsm:
        typeof rawFoundGsm === "number" && Number.isFinite(rawFoundGsm) && rawFoundGsm > 0
          ? Math.round(rawFoundGsm)
          : null,
      gsmText: String(rawGsm),
    };
  }

  const text = (rawGsm ?? "").trim();
  if (!text) {
    const foundNum =
      rawFoundGsm !== undefined && rawFoundGsm !== null && String(rawFoundGsm).trim() !== ""
        ? Number(String(rawFoundGsm).trim())
        : null;
    return {
      gsm: null,
      foundGsm: foundNum && Number.isFinite(foundNum) ? Math.round(foundNum) : null,
      gsmText: null,
    };
  }

  const primaryMatch = text.match(/\d{2,4}/);
  const foundMatch = text.match(/found\s*:?\s*(\d{2,4})/i);
  const gsm = primaryMatch ? parseInt(primaryMatch[0], 10) : null;
  let foundGsm = foundMatch ? parseInt(foundMatch[1], 10) : null;
  if (!foundGsm && rawFoundGsm !== undefined && rawFoundGsm !== null && String(rawFoundGsm).trim() !== "") {
    const parsed = parseInt(String(rawFoundGsm).trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) foundGsm = parsed;
  }

  return {
    gsm: gsm && Number.isFinite(gsm) ? gsm : null,
    foundGsm: foundGsm && Number.isFinite(foundGsm) ? foundGsm : null,
    gsmText: text,
  };
}
