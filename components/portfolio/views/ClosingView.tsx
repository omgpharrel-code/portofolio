'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, Copy, Mail } from 'lucide-react'
import { AddButton, Editable, ItemControls } from '../Editable'
import { GlitchText } from '../GlitchPrimitives'
import { moveInArray, uid, usePortfolio, type Contact, type ContactKind } from '../PortfolioProvider'

const STAR = 'M50 0 C52 44 56 48 100 50 C56 52 52 56 50 100 C48 56 44 52 0 50 C44 48 48 44 50 0 Z'

function Spike({ side }: { side: 'left' | 'right' }) {
  const reduce = useReducedMotion()
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute top-1/2 hidden size-[38vw] max-w-[34rem] -translate-y-1/2 text-foreground md:block"
      style={{ [side]: '-14vw' }}
      initial={reduce ? undefined : { scale: 0.4, opacity: 0, rotate: side === 'left' ? -45 : 45 }}
      animate={{ scale: 1, opacity: side === 'left' ? 0.9 : 0.25, rotate: 0 }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <path d={STAR} fill="currentColor" />
    </motion.svg>
  )
}

export function ClosingView() {
  const { data, update, showToast, editMode } = usePortfolio()
  const { closing, contacts } = data

  const act = async (c: Contact) => {
    if (c.kind === 'email') {
      window.location.href = `mailto:${c.value}`
      return
    }
    if (c.kind === 'url') {
      window.open(c.value, '_blank', 'noopener,noreferrer')
      return
    }
    try {
      await navigator.clipboard.writeText(c.value)
      showToast(`${closing.copiedToast} // ${c.label}`)
    } catch {
      showToast('CLIPBOARD_BLOCKED')
    }
  }

  const copy = async (c: Contact) => {
    try {
      await navigator.clipboard.writeText(c.value)
      showToast(`${closing.copiedToast} // ${c.label}`)
    } catch {
      showToast('CLIPBOARD_BLOCKED')
    }
  }

  const iconFor = (kind: ContactKind) => (kind === 'email' ? Mail : kind === 'url' ? ArrowUpRight : Copy)

  return (
    <div className="relative mx-auto flex min-h-[70vh] max-w-5xl flex-col items-center justify-center gap-10 text-center">
      <Spike side="left" />
      <Spike side="right" />

      <p className="relative font-mono text-xs tracking-[0.4em] text-crimson">
        <Editable value={closing.kicker} label="closing kicker" onCommit={(v) => update((d) => void (d.closing.kicker = v))} />
      </p>
      <h1 className="relative text-balance font-display text-[clamp(2.75rem,9vw,8rem)] font-extrabold uppercase leading-[0.88] tracking-tight">
        <Editable value={closing.headline} label="closing headline" onCommit={(v) => update((d) => void (d.closing.headline = v))} display={<GlitchText text={closing.headline} />} />
      </h1>
      <Editable
        as="p"
        multiline
        value={closing.note}
        label="closing note"
        className="relative max-w-xl text-pretty leading-relaxed text-foreground/85"
        onCommit={(v) => update((d) => void (d.closing.note = v))}
      />

      <section aria-labelledby="contacts-title" className="relative flex w-full max-w-xl flex-col gap-1 bg-ink/80 p-4 text-left backdrop-blur-sm" style={{ clipPath: 'polygon(3% 0, 100% 0, 97% 100%, 0 100%)' }}>
        <h2 id="contacts-title" className="px-4 pb-2 font-mono text-[11px] tracking-[0.3em] text-ash">
          <Editable value={closing.contactsTitle} label="contacts title" onCommit={(v) => update((d) => void (d.closing.contactsTitle = v))} />
        </h2>
        <ul className="flex flex-col">
          {contacts.map((c, i) => {
            const Icon = iconFor(c.kind)
            return (
              <li key={c.id} className="group flex flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-foreground/5">
                <span className="w-20 shrink-0 font-mono text-[11px] tracking-widest text-crimson">
                  <Editable value={c.label} label="contact label" onCommit={(v) => update((d) => void (d.contacts[i].label = v))} />
                </span>
                <span className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">
                  <Editable value={c.value} label="contact value" onCommit={(v) => update((d) => void (d.contacts[i].value = v))} />
                </span>
                {editMode && (
                  <select
                    aria-label="Contact type"
                    value={c.kind}
                    onChange={(e) => update((d) => void (d.contacts[i].kind = e.target.value as ContactKind))}
                    className="bg-background px-1 py-0.5 font-mono text-[10px] text-foreground ring-1 ring-ash/40"
                  >
                    <option value="email">email</option>
                    <option value="url">url</option>
                    <option value="copy">copy</option>
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => void act(c)}
                  aria-label={`${c.kind === 'copy' ? 'Copy' : 'Open'} ${c.label}`}
                  className="flex size-8 items-center justify-center text-ash hover:bg-crimson hover:text-foreground focus-visible:outline-1 focus-visible:outline-cyan"
                >
                  <Icon className="size-4" />
                </button>
                {c.kind !== 'copy' && (
                  <button
                    type="button"
                    onClick={() => void copy(c)}
                    aria-label={`Copy ${c.label}`}
                    className="flex size-8 items-center justify-center text-ash hover:bg-foreground hover:text-background focus-visible:outline-1 focus-visible:outline-cyan"
                  >
                    <Copy className="size-4" />
                  </button>
                )}
                <ItemControls
                  label={c.label}
                  onUp={() => update((d) => moveInArray(d.contacts, i, -1))}
                  onDown={() => update((d) => moveInArray(d.contacts, i, 1))}
                  onDuplicate={() => update((d) => void d.contacts.splice(i + 1, 0, { ...c, id: uid('ct') }))}
                  onDelete={() => update((d) => void d.contacts.splice(i, 1))}
                />
              </li>
            )
          })}
        </ul>
        <AddButton className="mx-4 mt-2 self-start" label="CHANNEL" onClick={() => update((d) => void d.contacts.push({ id: uid('ct'), label: 'NEW', value: 'value', kind: 'copy' }))} />
      </section>

      <div className="relative flex flex-col items-center gap-3">
        <Link href="/" className="group inline-flex items-center gap-3 bg-foreground px-5 py-3 font-mono text-xs font-bold tracking-[0.3em] text-background hover:bg-crimson hover:text-foreground">
          <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          <Editable value={closing.returnLabel} label="return label" onCommit={(v) => update((d) => void (d.closing.returnLabel = v))} />
        </Link>
        <Editable value={closing.signature} label="signature" className="font-mono text-[11px] tracking-widest text-ash" onCommit={(v) => update((d) => void (d.closing.signature = v))} />
      </div>
    </div>
  )
}
