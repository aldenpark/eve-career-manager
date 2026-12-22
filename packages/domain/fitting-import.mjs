const slotOrder = ['low', 'medium', 'high', 'rig', 'subsystem', 'service']
const emptySlotPattern = /^\[Empty\s+(low|med|high|rig|service)\s+slot\]$/i

function emptySlots() {
  return Object.fromEntries(slotOrder.map((slot) => [slot, []]))
}

function normalizeEmptySlot(value) {
  return value.toLowerCase() === 'med' ? 'medium' : value.toLowerCase()
}

function parseLine(line) {
  const offline = /\/offline$/i.test(line)
  const withoutOffline = offline ? line.replace(/\s*\/offline$/i, '') : line
  const quantity = withoutOffline.match(/\s+x(\d+)$/i)
  return {
    name: (quantity ? withoutOffline.slice(0, quantity.index) : withoutOffline).trim(),
    quantity: quantity ? Number(quantity[1]) : 1,
    offline,
  }
}

function splitBlocks(lines) {
  const blocks = []
  let current = []
  for (const line of lines) {
    if (line.trim() === '') {
      if (current.length > 0) {
        blocks.push(current)
        current = []
      }
      continue
    }
    current.push(line.trim())
  }
  if (current.length > 0) blocks.push(current)
  return blocks
}

function invalid(reason) {
  return {
    format: 'eft',
    status: 'invalid',
    hullName: null,
    fittingName: null,
    slots: emptySlots(),
    drones: [],
    cargo: [],
    unclassifiedItems: [],
    warnings: [reason],
    provenance: 'user-entered',
  }
}

/**
 * Parses the text format documented by CCP for in-game EFT clipboard fits.
 * It preserves ambiguous inventory placement instead of guessing drone versus
 * cargo, and reports omitted empty slot sections as a partial parse.
 */
export function parseEftFit(input) {
  if (typeof input !== 'string' || input.trim() === '') return invalid('Fit text is empty.')
  const lines = input.replace(/\r\n?/g, '\n').trim().split('\n')
  const header = lines.shift()?.trim().match(/^\[([^,\]]+),\s*([^\]]+)\]$/)
  if (!header) return invalid('First line must be [Ship name, fitting name].')

  const result = {
    format: 'eft',
    status: 'parsed',
    hullName: header[1].trim(),
    fittingName: header[2].trim(),
    slots: emptySlots(),
    drones: [],
    cargo: [],
    unclassifiedItems: [],
    warnings: [],
    provenance: 'user-entered',
  }
  const blocks = splitBlocks(lines)
  let slotIndex = 0
  let inventoryStarted = false
  const inventoryBlocks = []

  for (const block of blocks) {
    const entries = block.map(parseLine)
    const explicitSlots = block.map((line) => line.match(emptySlotPattern)).filter(Boolean)
    const hasQuantity = entries.some((entry) => entry.quantity !== 1)
    if (!inventoryStarted && explicitSlots.length === block.length) {
      for (const match of explicitSlots) {
        const slot = normalizeEmptySlot(match[1])
        result.slots[slot] = []
        slotIndex = Math.max(slotIndex, slotOrder.indexOf(slot) + 1)
      }
      continue
    }
    if (!inventoryStarted && !hasQuantity && slotIndex < slotOrder.length) {
      result.slots[slotOrder[slotIndex]] = entries
      slotIndex += 1
      continue
    }
    inventoryStarted = true
    inventoryBlocks.push(entries)
  }

  if (slotIndex < slotOrder.length && inventoryBlocks.length === 0) {
    result.status = 'partial'
    result.warnings.push('The text omits one or more empty slot sections; only observed slot blocks were assigned.')
  }
  if (inventoryBlocks.length === 1) {
    result.unclassifiedItems = inventoryBlocks[0]
    result.status = 'partial'
    result.warnings.push('The inventory block is ambiguous: the source does not identify it as drones or cargo.')
  } else if (inventoryBlocks.length >= 2) {
    result.drones = inventoryBlocks[0]
    result.cargo = inventoryBlocks[1]
    if (inventoryBlocks.length > 2) {
      result.status = 'partial'
      result.warnings.push('More than two inventory blocks were supplied; extra blocks were not assigned.')
      result.unclassifiedItems = inventoryBlocks.slice(2).flat()
    }
  }

  if (blocks.length === 0) {
    result.status = 'partial'
    result.warnings.push('The fit contains no hardware rows.')
  }
  return result
}

