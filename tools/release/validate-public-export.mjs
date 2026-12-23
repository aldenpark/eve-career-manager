import { createHash } from 'node:crypto'
import { readFile, readdir, stat } from 'node:fs/promises'
import { resolve, relative, sep } from 'node:path'

const PRIVATE_PATH_PATTERN = /(?:^|\/)(?:\.env(?:\..*)?|\.clasprc(?:\.json)?|private|secrets?|exports\/private|.*service[-_]?account.*|.*credentials.*|.*client_secret.*|.*\.pem|.*\.key|.*tokens\.json)(?:\/|$)/i
const PRIVATE_VALUE_PATTERNS = [
  /-----BEGIN [A-Z ]+PRIVATE KEY-----/,
  /"(?:private_key|client_secret|refresh_token|access_token)"\s*:\s*"[^"\n]+"/i,
  /(?:EVE_CLIENT_SECRET|FIREBASE_SERVICE_ACCOUNT_JSON|CLASPRC_JSON)\s*=\s*[^\s#]+/,
]

function normalizePath(filePath) {
  const normalized = String(filePath).replaceAll(sep, '/').replace(/^\.\//, '')
  if (!normalized || normalized.startsWith('/') || normalized.split('/').includes('..')) throw new Error(`Invalid export path: ${filePath}`)
  return normalized
}

function checkPublicExportEntry(entry) {
  const path = normalizePath(entry.path)
  const errors = []
  if (PRIVATE_PATH_PATTERN.test(path)) errors.push(`${path}: private or credential path is not exportable`)
  if (typeof entry.content !== 'string') errors.push(`${path}: content must be text for scanning`)
  else if (PRIVATE_VALUE_PATTERNS.some((pattern) => pattern.test(entry.content))) errors.push(`${path}: private credential value pattern detected`)
  return { path, errors }
}

/** Validate explicit public backup inputs without reading accounts or uploading data. */
export function validatePublicExportEntries(entries) {
  if (!Array.isArray(entries) || entries.length === 0) throw new Error('At least one export path is required')
  const checked = entries.map(checkPublicExportEntry)
  const errors = checked.flatMap((entry) => entry.errors)
  return { valid: errors.length === 0, errors, paths: checked.map((entry) => entry.path).sort() }
}

export function buildPublicBackupManifest(entries) {
  const validation = validatePublicExportEntries(entries)
  if (!validation.valid) throw new Error(validation.errors.join('; '))
  const files = entries.map((entry) => ({
    path: normalizePath(entry.path),
    bytes: Buffer.byteLength(entry.content),
    sha256: createHash('sha256').update(entry.content).digest('hex'),
  })).sort((left, right) => left.path.localeCompare(right.path))
  const revision = createHash('sha256').update(JSON.stringify(files)).digest('hex')
  return { schemaVersion: 1, revision, files }
}

async function collectFiles(path, root = path) {
  const info = await stat(path)
  if (info.isFile()) return [{ path: relative(process.cwd(), path) || path.split(sep).at(-1), content: await readFile(path, 'utf8') }]
  if (!info.isDirectory()) return []
  const children = await readdir(path, { withFileTypes: true })
  const files = []
  for (const child of children) files.push(...await collectFiles(resolve(path, child.name), root))
  return files
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const separator = process.argv.indexOf('--paths')
  const requested = separator >= 0 ? process.argv.slice(separator + 1) : []
  if (requested.length === 0) throw new Error('Usage: node tools/release/validate-public-export.mjs --paths <file-or-directory> [...]')
  const entries = []
  for (const requestedPath of requested) entries.push(...await collectFiles(resolve(requestedPath)))
  process.stdout.write(`${JSON.stringify(buildPublicBackupManifest(entries), null, 2)}\n`)
}
