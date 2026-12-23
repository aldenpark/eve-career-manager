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

console.log('Apps Script reference-sheet planning fixtures passed')
