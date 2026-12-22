import { useRef, useState } from 'react'
import { collection, doc, getDocs, getFirestore, setDoc } from 'firebase/firestore'
import { normalizePersonalFitRecord } from '../packages/domain/personal-fit.mjs'
import { buildPersonalSkillPlanRecord, normalizePersonalSkillPlanRecord } from '../packages/domain/personal-skill-plan-record.mjs'
import { buildPrivateLibraryBackup, parsePrivateLibraryBackup } from '../packages/domain/private-library-backup.mjs'
import { getSignedInOwner, signInOwner } from './auth'
import { firebaseApp } from './firebase'

const ownerFirestore = getFirestore(firebaseApp)
const maxBackupFileBytes = 2_000_000

type BackupStatus = 'idle' | 'working' | 'error' | 'success'

async function getOwnerAfterExplicitAction() {
  return (await getSignedInOwner()) ?? signInOwner()
}

export function PrivateLibraryBackup() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<BackupStatus>('idle')
  const [message, setMessage] = useState('')

  async function exportLibrary() {
    setStatus('working')
    setMessage('Preparing private library backup…')
    try {
      const owner = await getOwnerAfterExplicitAction()
      const [fitSnapshot, planSnapshot] = await Promise.all([
        getDocs(collection(ownerFirestore, 'owners', owner.uid, 'fits')),
        getDocs(collection(ownerFirestore, 'owners', owner.uid, 'plans')),
      ])
      const fits = fitSnapshot.docs.flatMap((entry) => {
        const record = normalizePersonalFitRecord(entry.data())
        return record ? [{ id: entry.id, ...record }] : []
      })
      const plans = planSnapshot.docs.flatMap((entry) => {
        const plan = normalizePersonalSkillPlanRecord(entry.data(), entry.id)
        return plan ? [{ id: entry.id, ...buildPersonalSkillPlanRecord(plan) }] : []
      })
      const backup = buildPrivateLibraryBackup({ fits, plans, exportedAt: new Date().toISOString() })
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `eve-career-manager-personal-library-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
      setStatus('success')
      setMessage(`Private library backup downloaded: ${backup.fits.length} fits, ${backup.plans.length} plans.`)
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Private library backup failed.')
    }
  }

  async function restoreLibrary(file: File) {
    setStatus('working')
    setMessage('Validating private library backup…')
    try {
      if (file.size > maxBackupFileBytes) throw new Error('Private library backup is too large.')
      const backup = parsePrivateLibraryBackup(JSON.parse(await file.text()))
      const confirmed = window.confirm(`Restore ${backup.fits.length} fits and ${backup.plans.length} plans? Existing records with matching IDs will be overwritten; other records are retained. Character snapshots and EVE access are not included.`)
      if (!confirmed) {
        setStatus('idle')
        setMessage('Private library restore cancelled.')
        return
      }
      const owner = await getOwnerAfterExplicitAction()
      // Use sequential writes to keep a large personal library inside Spark's
      // request limits and make partial progress predictable if a write fails.
      for (const fit of backup.fits) {
        const { id, ...record } = fit
        await setDoc(doc(ownerFirestore, 'owners', owner.uid, 'fits', id), record)
      }
      for (const plan of backup.plans) {
        const { id, ...record } = plan
        await setDoc(doc(ownerFirestore, 'owners', owner.uid, 'plans', id), record)
      }
      setStatus('success')
      setMessage(`Private library restored: ${backup.fits.length} fits, ${backup.plans.length} plans. Existing records not present in file were retained.`)
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Private library restore failed.')
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return <section className="private-library-backup" aria-label="Personal library backup">
    <div className="section-heading"><div><p className="eyebrow">OWNER-ONLY RECOVERY</p><h3>Personal library backup</h3></div><span className="source-pill">Fits and plans only</span></div>
    <p className="source-note">Download or restore an allowlisted private JSON backup. No character snapshots, EVE tokens, queue data or official plans are included. This is a bounded personal-library recovery tool, not full Firestore disaster recovery.</p>
    <div className="private-library-backup-actions"><button type="button" className="character-action" onClick={() => void exportLibrary()} disabled={status === 'working'}>Download private library backup</button><button type="button" className="character-action" onClick={() => fileInput.current?.click()} disabled={status === 'working'}>Restore private library</button><input ref={fileInput} className="private-library-backup-file" type="file" accept="application/json,.json" onChange={(event) => { const file = event.target.files?.[0]; if (file) void restoreLibrary(file) }} /></div>
    {message && <p className={status === 'error' ? 'unknown-box' : 'source-note'} role="status">{message}</p>}
  </section>
}
