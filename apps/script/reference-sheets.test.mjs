import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const adapter = await readFile(new URL('./reference-sheets.js', import.meta.url), 'utf8')
const code = await readFile(new URL('./Code.js', import.meta.url), 'utf8')
const context = { console: { log() {}, error() {} } }
vm.runInNewContext(adapter, context)
vm.runInNewContext(code, context)

const desired = {
  Activities: [
    { activityId: 'scan', label: 'Scanning', sourceUrl: 'https://www.eveonline.com/' },
    { activityId: 'mine', label: 'Mining' },
  ],
  ShipGroups: [{ groupId: 25, label: 'Frigate' }],
}
const first = context.prepareReferenceSheetExport_(desired, {})
assert.deepEqual(Array.from(first.changedTabs), ['Activities', 'ShipGroups'])
assert.deepEqual(Array.from(first.skippedTabs), [])

const second = context.prepareReferenceSheetExport_(
  { ShipGroups: [...desired.ShipGroups], Activities: [desired.Activities[1], desired.Activities[0]] },
  { Activities: first.tabs.Activities.revision, ShipGroups: first.tabs.ShipGroups.revision },
)
assert.deepEqual(Array.from(second.changedTabs), [])
assert.deepEqual(Array.from(second.skippedTabs), ['Activities', 'ShipGroups'])
assert.equal(first.tabs.Activities.generated, false)
assert.equal(first.tabs.ShipGroups.generated, true)

assert.throws(() => context.prepareReferenceSheetExport_({ Activities: [{ activityId: 'bad', refreshToken: 'secret' }] }, {}), /prohibited private field/)
assert.throws(() => context.prepareReferenceSheetExport_({ Characters: [] }, {}), /Unknown reference tab/)
assert.throws(() => context.prepareReferenceSheetExport_({ Activities: [{ activityId: 'duplicate' }, { activityId: 'duplicate' }] }, {}), /duplicates stable key/)

const sheetWrites = []
const sheetByName = new Map()
const files = []
const folder = {
  getSharingAccess() { return 'PRIVATE' },
  getFilesByName() {
    let index = 0
    return { hasNext() { return index < files.length }, next() { return files[index++] } }
  },
}
const spreadsheet = {
  getId() { return 'reference-sheet-1' },
  getUrl() { return 'https://docs.google.com/spreadsheets/d/reference-sheet-1/edit' },
  getSheetByName(name) { return sheetByName.get(name) || null },
  insertSheet(name) {
    const sheet = {
      clearContents() { sheetWrites.push({ name, action: 'clear' }) },
      getRange(row, column, rowCount, columnCount) {
        return { setValues(values) { sheetWrites.push({ name, action: 'write', row, column, rowCount, columnCount, values }) } }
      },
    }
    sheetByName.set(name, sheet)
    return sheet
  },
}
const services = {
  drive: {
    Access: { PRIVATE: 'PRIVATE' },
    getFolderById(id) { assert.equal(id, 'private-folder'); return folder },
    getFileById(id) {
      assert.equal(id, 'reference-sheet-1')
      return { getId() { return 'reference-sheet-1' }, getMimeType() { return 'application/vnd.google-apps.spreadsheet' }, moveTo() { if (!files.includes(this)) files.push(this) } }
    },
  },
  spreadsheetApp: {
    create(name, rows, columns) {
      assert.deepEqual([name, rows, columns], ['Reference export', 1, 1])
      return spreadsheet
    },
    openById(id) { assert.equal(id, 'reference-sheet-1'); return spreadsheet },
  },
}
const written = context.writeReferenceSheetExport_(desired, {}, services, { folderId: 'private-folder', spreadsheetName: 'Reference export' })
assert.equal(written.created, true)
assert.deepEqual(Array.from(written.writtenTabs), ['Activities', 'ShipGroups'])
assert.equal(sheetWrites.filter((entry) => entry.action === 'write').length, 2)
assert.deepEqual(JSON.parse(JSON.stringify(sheetWrites.find((entry) => entry.name === 'Activities' && entry.action === 'write').values)), [
  ['activityId', 'label', 'sourceUrl'],
  ['mine', 'Mining', ''],
  ['scan', 'Scanning', 'https://www.eveonline.com/'],
])

const repeat = context.writeReferenceSheetExport_(
  { ShipGroups: [...desired.ShipGroups], Activities: [desired.Activities[1], desired.Activities[0]] },
  written.revisions,
  services,
  { folderId: 'private-folder', spreadsheetName: 'Reference export' },
)
assert.equal(repeat.created, false)
assert.deepEqual(Array.from(repeat.writtenTabs), [])
assert.deepEqual(Array.from(repeat.skippedTabs), ['Activities', 'ShipGroups'])
assert.equal(sheetWrites.filter((entry) => entry.action === 'write').length, 2)

folder.getSharingAccess = () => 'ANYONE'
assert.throws(() => context.writeReferenceSheetExport_(desired, {}, services, { folderId: 'private-folder' }), /private sharing access/)

console.log('Apps Script reference-sheet planning fixtures passed')
