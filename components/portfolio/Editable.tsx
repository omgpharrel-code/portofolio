'use client'

import { useState, type ElementType, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePortfolio } from './PortfolioProvider'

interface EditableProps {
  value: string
  onCommit: (value: string) => void
  as?: ElementType
  multiline?: boolean
  className?: string
  inputClassName?: string
  label: string
  display?: ReactNode
}

export function Editable({
  value,
  onCommit,
  as: Tag = 'span',
  multiline = false,
  className,
  inputClassName,
  label,
  display,
}: EditableProps) {
  const { editMode } = usePortfolio()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  if (!editMode) return <Tag className={className}>{display ?? value}</Tag>

  const start = () => {
    setDraft(value)
    setEditing(true)
  }
  const commit = () => {
    setEditing(false)
    if (draft !== value) onCommit(draft)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      setEditing(false)
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return
      e.preventDefault()
      commit()
    }
  }

  if (editing) {
    const shared = {
      'aria-label': label,
      autoFocus: true,
      value: draft,
      onBlur: commit,
      onKeyDown,
      className: cn(
        'w-full bg-ink/90 text-foreground outline-none ring-1 ring-cyan/70 px-1 font-[inherit] tracking-[inherit] leading-[inherit]',
        inputClassName,
      ),
    }
    return (
      <Tag className={cn(className, 'block')}>
        {multiline ? (
          <textarea {...shared} rows={Math.max(3, Math.ceil(draft.length / 48))} onChange={(e) => setDraft(e.target.value)} />
        ) : (
          <input {...shared} onChange={(e) => setDraft(e.target.value)} />
        )}
      </Tag>
    )
  }

  return (
    <Tag
      role="button"
      tabIndex={0}
      aria-label={`Edit ${label}`}
      onClick={(e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        start()
      }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          start()
        }
      }}
      className={cn(
        className,
        'cursor-text outline-1 outline-dashed outline-cyan/50 outline-offset-2 hover:outline-cyan focus-visible:outline-cyan',
      )}
    >
      {value || <span className="opacity-40">[{label}]</span>}
    </Tag>
  )
}

interface ItemControlsProps {
  label: string
  onUp?: () => void
  onDown?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  className?: string
}

export function ItemControls({ label, onUp, onDown, onDuplicate, onDelete, className }: ItemControlsProps) {
  const { editMode } = usePortfolio()
  if (!editMode) return null
  const btn =
    'flex size-6 items-center justify-center bg-ink text-ash hover:text-foreground hover:bg-crimson focus-visible:outline-1 focus-visible:outline-cyan'
  const stop = (fn?: () => void) => (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    fn?.()
  }
  return (
    <div className={cn('relative z-20 flex gap-px', className)} role="group" aria-label={`${label} controls`}>
      {onUp && (
        <button type="button" className={btn} onClick={stop(onUp)} aria-label={`Move ${label} up`}>
          <ArrowUp className="size-3.5" />
        </button>
      )}
      {onDown && (
        <button type="button" className={btn} onClick={stop(onDown)} aria-label={`Move ${label} down`}>
          <ArrowDown className="size-3.5" />
        </button>
      )}
      {onDuplicate && (
        <button type="button" className={btn} onClick={stop(onDuplicate)} aria-label={`Duplicate ${label}`}>
          <Copy className="size-3.5" />
        </button>
      )}
      {onDelete && (
        <button type="button" className={btn} onClick={stop(onDelete)} aria-label={`Delete ${label}`}>
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  )
}

export function AddButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  const { editMode } = usePortfolio()
  if (!editMode) return null
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 border border-dashed border-cyan/60 px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-cyan hover:bg-cyan hover:text-background',
        className,
      )}
    >
      <Plus className="size-3.5" aria-hidden="true" />
      {label}
    </button>
  )
}
