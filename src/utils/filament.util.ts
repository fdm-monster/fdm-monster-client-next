/**
 * Distinct filament types of a file, in tool order: "PLA;PLA;PETG" -> ["PLA", "PETG"].
 */
export function uniqueFilamentTypes(filamentType?: string | null): string[] {
  if (!filamentType) return []
  const types = filamentType
    .split(/[;,]/)
    .map((type) => type.trim())
    .filter(Boolean)
  return [...new Set(types)]
}
