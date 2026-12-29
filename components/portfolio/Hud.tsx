'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Redo2, SlidersHorizontal, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Editable } from './Editable'
import { usePortfolio } from './PortfolioProvider'

export function TopHud() {
  const { data, update, editMode, setEditMode, inspectorOpen, setInspectorOpen, undo, redo, canUndo, canRedo } = usePortfolio()
  const iconBtn =
    'flex size-8 items-center justify-center text-ash hover:text-foreground disabled:opacity-30 focus-visible:outline-1 focus-visible:outline-cyan'

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 px-4 py-3 font-mono text-[11px] tracking-widest md:px-8">
      <div className="flex items-center gap-3">
        <Link href="/" className="font-display text-xl font-extrabold leading-none text-foreground" aria-label="Home">
          <Editable value={data.meta.monogram} label="monogram" onCommit={(v) => update((d) => void (d.meta.monogram = v))} />
        </Link>
        <span className="hidden items-center gap-2 text-ash sm:flex">
          <span className="size-1.5 animate-pulse rounded-full bg-crimson" aria-hidden="true" />
          <Editable value={data.meta.hudStatus} label="HUD status" onCommit={(v) => update((d) => void (d.meta.hudStatus = v))} />
        </span>
      </div>

      <div className="flex items-center gap-1 bg-ink/80 px-1 backdrop-blur-sm">
        {editMode && (
          <>
            <button type="button" className={iconBtn} onClick={undo} disabled={!canUndo} aria-label={data.meta.undoLabel} title={`${data.meta.undoLabel} (Ctrl+Z)`}>
              <Undo2 className="size-4" />
            </button>
            <button type="button" className={iconBtn} onClick={redo} disabled={!canRedo} aria-label={data.meta.redoLabel} title={`${data.meta.redoLabel} (Ctrl+Y)`}>
              <Redo2 className="size-4" />
            </button>
            <button
              type="button"
              className={cn(iconBtn, inspectorOpen && 'text-cyan')}
              onClick={() => setInspectorOpen(!inspectorOpen)}
              aria-expanded={inspectorOpen}
              aria-controls="inspector-drawer"
              aria-label={data.meta.inspectorLabel}
            >
              <SlidersHorizontal className="size-4" />
            </button>
          </>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={editMode}
          onClick={() => {
            setEditMode(!editMode)
            if (editMode) setInspectorOpen(false)
          }}
          className={cn(
            'px-3 py-2 uppercase transition-colors focus-visible:outline-1 focus-visible:outline-cyan',
            editMode ? 'bg-cyan text-background' : 'text-foreground hover:text-cyan',
          )}
        >
          {data.meta.editLabel}: {editMode ? 'ON' : 'OFF'}
        </button>
      </div>
    </header>
  )
}

export function RouteDock() {
  const { data } = usePortfolio()
  const pathname = usePathname()
  const dock = data.geometry.dock

  const position = {
    top: 'top-14 left-1/2 -translate-x-1/2 flex-row',
    bottom: 'bottom-4 left-1/2 -translate-x-1/2 flex-row',
    floating: 'bottom-6 right-4 flex-col md:right-8',
  }[dock]

  return (
    <nav aria-label="Primary" className={cn('fixed z-50 flex max-w-[calc(100vw-2rem)] gap-px overflow-x-auto', position)}>
      {data.navItems.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group flex shrink-0 items-baseline gap-2 px-3 py-2 font-mono text-[11px] tracking-widest backdrop-blur-sm transition-colors focus-visible:outline-1 focus-visible:outline-cyan md:px-4',
              active ? 'bg-crimson text-foreground' : 'bg-ink/80 text-ash hover:bg-foreground hover:text-background',
            )}
          >
            <span className={cn('text-[9px]', active ? 'text-foreground/70' : 'text-ash/70 group-hover:text-background/60')}>{item.code}</span>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function GlitchToast() {
  const { toast } = usePortfolio()
  if (!toast) return null
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="toast-glitch fixed left-1/2 top-16 z-[70] -translate-x-1/2 bg-foreground px-4 py-2 font-mono text-xs tracking-widest text-background"
    >
      <span className="relative">{toast.message}</span>
    </div>
  )
}
