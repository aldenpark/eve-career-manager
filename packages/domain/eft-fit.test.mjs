import assert from 'node:assert/strict'
import { parseEftFit } from './eft-fit.mjs'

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
console.log('EFT fit parser fixtures passed')
