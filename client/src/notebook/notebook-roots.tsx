/**
 * Manage the local Markdown folder and complete editable backups through native pickers. Restores create a new root and never replace the current notebook.
 *
 * @file
 */
import { useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Archive, ChevronRight, FolderOpen, RotateCcw, Upload, X } from 'lucide-react'
import { Button } from '../component-library'
import './notebook-file-dialog.css'

/** Expose filesystem organization and recovery without requiring users to locate hidden app storage. */
export function NotebookRoots({ path, onReload, onClose }: { path: string; onReload: () => void; onClose: () => void }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  /** Keep a native picker's owner mounted until the operation settles. */
  function close(open: boolean) {
    if (!open && !busy) onClose()
  }
  /** Run one native operation and surface its actual result. */
  async function run(action: 'open' | 'reveal' | 'reload' | 'backup' | 'restore') {
    setBusy(true)
    setMessage('')
    setFailed(false)
    try {
      const desktop = window.folioDesktop
      if (!desktop) throw new Error('Local Roots folders are available in Folio desktop.')
      if (action === 'reveal') await desktop.revealRoots()
      else if (action === 'backup') {
        const result = await desktop.backupRoots()
        setMessage(result.canceled ? 'Backup canceled.' : `Saved to ${result.path}`)
      } else if (action === 'reload') {
        onReload()
        setMessage('Roots reloaded from disk.')
      } else if (await (action === 'open' ? desktop.chooseRoots() : desktop.restoreRoots())) {
        onReload()
        setMessage(action === 'open' ? 'Opened the selected folder.' : 'Restored into a new folder. Your previous Roots is unchanged.')
      }
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof Error ? error.message : String(error))
    } finally {
      setBusy(false)
    }
  }
  /** Choose another local Markdown folder. */
  function openRoot() {
    void run('open')
  }
  /** Reveal ordinary Markdown files in the file manager. */
  function reveal() {
    void run('reveal')
  }
  /** Incorporate external edits immediately. */
  function reload() {
    void run('reload')
  }
  /** Save every page and its editable graph data. */
  function backup() {
    void run('backup')
  }
  /** Restore a portable notebook into a separate folder. */
  function restore() {
    void run('restore')
  }
  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Backdrop className="focus-cell-backdrop" />
        <Dialog.Popup className="focus-cell-dialog notebook-file-dialog" aria-busy={busy}>
          <header className="file-dialog-heading">
            <div>
              <Dialog.Title>Roots</Dialog.Title>
              <Dialog.Description>Your notes, in a folder on this Mac.</Dialog.Description>
            </div>
            <Button variant="icon" aria-label="Close Roots" onClick={onClose} disabled={busy}>
              <X size={18} aria-hidden="true" />
            </Button>
          </header>
          <section className="file-dialog-section" aria-labelledby="roots-folder-heading">
            <h3 id="roots-folder-heading">Current folder</h3>
            <div className="file-dialog-location">
              <FolderOpen size={20} aria-hidden="true" />
              <span>{path || 'No folder loaded'}</span>
            </div>
            <div className="file-dialog-toolbar">
              <Button onClick={reveal} disabled={busy || !path}>
                Show folder
              </Button>
              <Button onClick={openRoot} disabled={busy}>
                Open folder…
              </Button>
              <Button variant="quiet" onClick={reload} disabled={busy || !path} title="Reload changes made outside Folio">
                <RotateCcw size={14} aria-hidden="true" /> Reload
              </Button>
            </div>
          </section>
          <section className="file-dialog-section" aria-labelledby="roots-backup-heading">
            <h3 id="roots-backup-heading">Backup & restore</h3>
            <Button variant="quiet" className="file-dialog-action" onClick={backup} disabled={busy}>
              <Archive size={20} aria-hidden="true" />
              <span>
                <strong>Save backup</strong>
                <small>All pages, folders, and editable graphs in one file.</small>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
            <Button variant="quiet" className="file-dialog-action" onClick={restore} disabled={busy}>
              <Upload size={20} aria-hidden="true" />
              <span>
                <strong>Restore backup</strong>
                <small>Open a backup in a new folder. Existing notes stay safe.</small>
              </span>
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </section>
          <details className="file-dialog-details">
            <summary>About your files</summary>
            <p>Notes are Markdown files. Keep the hidden .folio folder and assets with them to preserve block structure and editable graphs. App settings are stored separately and aren’t included in backups.</p>
          </details>
          <p className="file-dialog-status" role={failed ? 'alert' : 'status'} data-error={failed || undefined}>
            {busy ? 'Working…' : message}
          </p>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
