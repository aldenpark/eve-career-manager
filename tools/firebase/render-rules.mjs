import { readFile, writeFile } from 'node:fs/promises'

const marker = '__FIREBASE_OWNER_UID__'
const syntheticOwner = 'syntheticowner0000000000000000'
const ownerUid = process.argv.includes('--synthetic') ? syntheticOwner : process.env.FIREBASE_OWNER_UID

if (!ownerUid) throw new Error('FIREBASE_OWNER_UID is required to render Firestore Rules')
if (!/^[A-Za-z0-9_-]{1,128}$/.test(ownerUid)) throw new Error('FIREBASE_OWNER_UID contains unsupported characters')

const templatePath = new URL('../../firestore.rules', import.meta.url)
const outputPath = new URL('../../firestore.rules.generated', import.meta.url)
const template = await readFile(templatePath, 'utf8')
if (!template.includes(marker)) throw new Error(`Firestore Rules marker ${marker} is missing`)

await writeFile(outputPath, template.replaceAll(marker, ownerUid), 'utf8')
console.log(`Rendered Firestore Rules for ${process.argv.includes('--synthetic') ? 'synthetic tests' : 'the configured deployment owner'}`)
