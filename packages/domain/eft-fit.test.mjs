import assert from 'node:assert/strict'
import { parseEftFit, serializeEftFit } from './eft-fit.mjs'

assert.deepEqual(parseEftFit('[Heron, Exploration]\nCore Probe Launcher I\n2x Scan Rangefinding Array I\n[Empty High slot]\n'), {
  shipName: 'Heron',
  fitName: 'Exploration',
  modules: [
    { name: 'Core Probe Launcher I', quantity: 1 },
    { name: 'Scan Rangefinding Array I', quantity: 2 },
  ],
  warnings: [],
})

assert.deepEqual(parseEftFit('Core Probe Launcher I\n[Unexpected line]'), {
  shipName: null,
  fitName: null,
  modules: [{ name: 'Core Probe Launcher I', quantity: 1 }],
  warnings: ['fit header not found', 'unrecognized fit line: [Unexpected line]'],
})

assert.deepEqual(parseEftFit(null), { shipName: null, fitName: null, modules: [], warnings: ['fit text is not text'] })

const exported = serializeEftFit({
  shipName: 'Heron',
  fitName: 'Exploration',
  modules: [
    { name: 'Core Probe Launcher I', quantity: 1 },
    { name: 'Scan Rangefinding Array I', quantity: 2 },
  ],
})
assert.equal(exported, '[Heron, Exploration]\nCore Probe Launcher I\n2x Scan Rangefinding Array I\n')
assert.deepEqual(parseEftFit(exported), {
  shipName: 'Heron',
  fitName: 'Exploration',
  modules: [
    { name: 'Core Probe Launcher I', quantity: 1 },
    { name: 'Scan Rangefinding Array I', quantity: 2 },
  ],
  warnings: [],
})
assert.equal(serializeEftFit({ shipName: 'Heron', fitName: 'Unsafe, [name]', modules: [{ name: 'A\nB', quantity: 0 }] }), '[Heron, Unsafe name]\n\n')
assert.equal(serializeEftFit({ shipName: '', modules: [] }), '')

console.log('EFT fit parser fixtures passed')
