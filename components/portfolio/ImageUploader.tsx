'use client'

import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { Contrast, Grid3x3, ImagePlus, Link2, Loader2, RotateCcw, SunMoon, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePortfolio, type ImageSlot } from './PortfolioProvider'

const MAX_WIDTH = 900
const QUALITY = 0.82
const MAX_FILE_BYTES = 25 * 1024 * 1024

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('DECODE_FAILED'))
    img.src = src
  })
}

async function compressFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await loadImage(objectUrl)
    const ratio = Math.min(1, MAX_WIDTH / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const webp = canvas.toDataURL('image/webp', QUALITY)
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', QUALITY)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function normalizeImageUrl(raw: string): string | null {
  const value = raw.trim()
  if (/^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=\s]+$/i.test(value)) return value.replace(/\s/g, '')
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return value.startsWith('/') ? value : null
  }
}

function imageFilter(slot: ImageSlot) {
  return [slot.grayscale ? 'grayscale(1) contrast(1.15)' : '', slot.invert ? 'invert(1)' : ''].filter(Boolean).join(' ') || undefined
}

export function ImageDisplay({ slot, className }: { slot: ImageSlot; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const broken = !!slot.src && failedSrc === slot.src

  return (
    <div className={cn('relative isolate size-full overflow-hidden bg-ink', className)}>
      {slot.src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-supplied data URLs and remote URLs
        <img
          key={slot.src}
          src={slot.src}
          alt={slot.alt}
          className="relative z-0 size-full object-cover"
          style={{ filter: imageFilter(slot) }}
          draggable={false}
          onError={() => setFailedSrc(slot.src)}
        />
      ) : (
        <div
          role="img"
          aria-label={slot.alt || 'Empty image slot'}
          className="relative z-0 flex size-full items-center justify-center font-mono text-xs tracking-widest text-ash"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, color-mix(in oklab, var(--fg-ash) 18%, transparent) 0 1px, transparent 1px 8px)',
          }}
        >
          {broken ? 'SIGNAL_LOST // bad image url' : 'NO_SIGNAL'}
        </div>
      )}
      {slot.halftone && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply"
          style={{
            backgroundImage: 'radial-gradient(circle at center, transparent 0 1.1px, var(--bg-void) 1.6px)',
            backgroundSize: '5px 5px',
          }}
        />
      )}
    </div>
  )
}

interface ImageUploaderProps {
  slot: ImageSlot
  onChange: (slot: ImageSlot) => void
  label: string
  className?: string
}

export function ImageUploader({ slot, onChange, label, className }: ImageUploaderProps) {
  const { editMode, showToast } = usePortfolio()
  const fileRef = useRef<HTMLInputElement>(null)
  const latestSlot = useRef(slot)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [urlOpen, setUrlOpen] = useState(false)
  const [url, setUrl] = useState('')

  useEffect(() => {
    latestSlot.current = slot
  }, [slot])

  if (!editMode) return null

  const apply = (patch: Partial<ImageSlot>) => onChange({ ...latestSlot.current, ...patch })

  const handleFile = async (file?: File | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('UPLOAD_REJECTED // images only')
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      showToast('UPLOAD_REJECTED // file over 25MB')
      return
    }
    setBusy(true)
    try {
      const src = await compressFile(file)
      apply({ src })
      showToast(`IMAGE_LOCKED // ${Math.round((src.length * 0.75) / 1024)}KB`)
    } catch {
      showToast('UPLOAD_FAILED // could not decode image')
    } finally {
      setBusy(false)
    }
  }

  const applyUrl = (raw: string) => {
    const src = normalizeImageUrl(raw)
    if (!src) {
      showToast('INVALID_URL // use https:// or data:image/...')
      return false
    }
    apply({ src })
    showToast('IMAGE_LINKED')
    return true
  }

  const stop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const onDrop = (e: DragEvent) => {
    stop(e)
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) return void handleFile(file)
    const text = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
    if (text) applyUrl(text)
  }

  const onPaste = (e: ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'))
    if (!item) return
    e.preventDefault()
    void handleFile(item.getAsFile())
  }

  const toggleBtn = (active: boolean) =>
    cn(
      'flex size-8 items-center justify-center bg-ink/90 text-ash transition-colors hover:text-foreground focus-visible:outline-1 focus-visible:outline-cyan disabled:opacity-50',
      active && 'bg-crimson text-foreground',
    )

  return (
    <div
      className={cn(
        'absolute inset-0 z-30 flex flex-col justify-between p-2',
        dragging && 'bg-cyan/15 outline-2 outline-dashed outline-cyan',
        className,
      )}
      onDragEnter={(e) => {
        stop(e)
        setDragging(true)
      }}
      onDragOver={(e) => {
        stop(e)
        e.dataTransfer.dropEffect = 'copy'
        if (!dragging) setDragging(true)
      }}
      onDragLeave={(e) => {
        stop(e)
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={onDrop}
      onPaste={onPaste}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap gap-px" role="group" aria-label={`${label} image controls`}>
        <button type="button" className={toggleBtn(false)} disabled={busy} onClick={() => fileRef.current?.click()} aria-label={`Upload ${label}`} title="Upload">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
        </button>
        <button type="button" className={toggleBtn(urlOpen)} aria-pressed={urlOpen} onClick={() => setUrlOpen((v) => !v)} aria-label={`Paste URL for ${label}`} title="Paste URL">
          <Link2 className="size-4" />
        </button>
        <button type="button" className={toggleBtn(slot.grayscale)} aria-pressed={slot.grayscale} onClick={() => apply({ grayscale: !slot.grayscale })} aria-label="Toggle grayscale" title="Grayscale">
          <Contrast className="size-4" />
        </button>
        <button type="button" className={toggleBtn(slot.halftone)} aria-pressed={slot.halftone} onClick={() => apply({ halftone: !slot.halftone })} aria-label="Toggle halftone overlay" title="Halftone">
          <Grid3x3 className="size-4" />
        </button>
        <button type="button" className={toggleBtn(slot.invert)} aria-pressed={slot.invert} onClick={() => apply({ invert: !slot.invert })} aria-label="Toggle invert" title="Invert">
          <SunMoon className="size-4" />
        </button>
        <button
          type="button"
          className={toggleBtn(false)}
          onClick={() => {
            apply({ src: slot.seedSrc, grayscale: true, halftone: false, invert: false })
            showToast('IMAGE_RESET')
          }}
          aria-label="Reset image"
          title="Reset"
        >
          <RotateCcw className="size-4" />
        </button>
        <button type="button" className={toggleBtn(false)} onClick={() => apply({ src: '' })} aria-label="Clear image" title="Clear">
          <X className="size-4" />
        </button>
      </div>

      {urlOpen && (
        <form
          className="flex gap-px"
          onSubmit={(e) => {
            e.preventDefault()
            if (applyUrl(url)) {
              setUrl('')
              setUrlOpen(false)
            }
          }}
        >
          <label className="sr-only" htmlFor={`url-${slot.id}`}>
            Image URL or Data URL
          </label>
          <input
            id={`url-${slot.id}`}
            type="text"
            inputMode="url"
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://... or data:image/..."
            className="min-w-0 flex-1 bg-ink/95 px-2 py-1 font-mono text-xs text-foreground outline-none ring-1 ring-cyan/60"
          />
          <button type="submit" className="bg-cyan px-3 font-mono text-xs text-background">
            SET
          </button>
        </form>
      )}

      <p className="pointer-events-none self-start bg-ink/90 px-2 py-1 font-mono text-[10px] tracking-widest text-cyan">
        {dragging ? 'RELEASE TO UPLOAD' : `DROP / PASTE IMAGE // ${label}`}
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void handleFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}
