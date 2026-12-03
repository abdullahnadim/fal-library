export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildFabricSlug(referenceNumber: string, fabricName?: string): string {
  const refPart = slugify(referenceNumber);
  const namePart = fabricName ? slugify(fabricName) : "";
  if (namePart && refPart) {
    return `${refPart}-${namePart}`.slice(0, 90);
  }
  return refPart || `fabric-${Date.now()}`;
}
