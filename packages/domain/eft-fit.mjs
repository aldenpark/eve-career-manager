/**
 * Parse user-pasted EFT-style fit text without contacting EVE or resolving
 * names. Resolution stays with the pinned public SDE catalogue in the UI.
 */
export function parseEftFit(value) {
  if (typeof value !== 'string') return { shipName: null, fitName: null, modules: [], warnings: ['fit text is not text'] }

  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const header = lines.find((line) => /^\[[^,\]]+,[^\]]+\]$/.test(line))
  const match = header?.match(/^\[([^,\]]+),([^\]]+)\]$/)
  const warnings = []
  if (!match) warnings.push('fit header not found')

  const modules = []
  for (const line of lines) {
    if (line === header || /^\[Empty .* slot\]$/i.test(line)) continue
    if (line.startsWith('[')) {
      warnings.push('unrecognized fit line: ' + line)
      continue
    }
    const quantityMatch = line.match(/^(\d+)x\s+(.+)$/i)
    const quantity = quantityMatch ? Number(quantityMatch[1]) : 1
    const name = (quantityMatch ? quantityMatch[2] : line).trim()
    if (name) modules.push({ name, quantity })
  }

  return {
    shipName: match?.[1]?.trim() ?? null,
    fitName: match?.[2]?.trim() ?? null,
    modules,
    warnings: [...new Set(warnings)],
  }
}
