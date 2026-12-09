import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { DownloadIcon } from './Icons'

/** Hide built-in PDF toolbar, thumbnails, and side panes in Chromium/Acrobat viewers. */
function pdfViewerSrc(src: string) {
  const path = src.split('#')[0]
  return `${path}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`
}

export function ResumeModal({
  open,
  onClose,
  src,
}: {
  open: boolean
  onClose: () => void
  src: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  const viewerSrc = useMemo(() => pdfViewerSrc(src), [src])

  if (!open) return null

  return createPortal(
    <div className="resumeModal" role="dialog" aria-modal="true" aria-label="Resume preview">
      <button type="button" className="resumeModalBackdrop" aria-label="Close resume" onClick={onClose} />
      <div className="resumeModalWrap">
        <button type="button" className="resumeModalClose" onClick={onClose} aria-label="Close">
          <span aria-hidden>×</span>
        </button>
        <div className="resumeModalPanel">
          <iframe className="resumeModalFrame" src={viewerSrc} title="Resume PDF" />
        </div>
      </div>
      <a className="resumeModalDownload" href={src} download>
        <DownloadIcon width={18} height={18} />
        Download
      </a>
    </div>,
    document.body,
  )
}