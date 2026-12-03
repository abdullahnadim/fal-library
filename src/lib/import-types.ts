export const IMPORT_COLUMNS = [
  "referenceNumber",
  "fabricName",
  "categories",
  "hangerReference",
  "hangerPreparingDate",
  "style",
  "fabricConstruction",
  "fabricComposition",
  "yarnCount",
  "stitchLength",
  "color",
  "gsm",
  "foundGsm",
  "dyeingBatchNumber",
  "machineSpecification",
  "machineDiameter",
  "gauge",
  "finishedWidth",
  "specialFinish",
  "remarks",
  "description",
  "technicalNotes",
  "applications",
  "availableColors",
  "status",
] as const;

export interface ImportPreviewRow {
  rowNumber: number;
  referenceNumber: string;
  fabricName: string;
  categories: string;
  matchedCategoryIds: string[];
  hangerReference: string | null;
  hangerPreparingDate: string | null;
  style: string | null;
  fabricConstruction: string | null;
  fabricComposition: string | null;
  yarnCount: string | null;
  stitchLength: string | null;
  color: string | null;
  gsm: number | null;
  foundGsm: number | null;
  gsmText: string | null;
  dyeingBatchNumber: string | null;
  machineSpecification: string | null;
  machineDiameter: string | null;
  gauge: string | null;
  finishedWidth: string | null;
  specialFinish: string | null;
  remarks: string | null;
  description: string | null;
  technicalNotes: string | null;
  applications: string | null;
  availableColors: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  valid: boolean;
  errors: string[];
  warnings: string[];
}
