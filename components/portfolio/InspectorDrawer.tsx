'use client'

import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Download, RotateCcw, Upload, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AddButton, ItemControls } from './Editable'
import { moveInArray, uid, usePortfolio, type DockPosition, type FontPairing, type PortfolioSchema } from './PortfolioProvider'

type EngineKey = keyof PortfolioSchema['engine']
type GlitchKey = keyof PortfolioSchema['glitch']
type TokenKey = keyof PortfolioSchema['tokens']

function Section({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="border-b border-dashed border-ash/30">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-3 text-left font-mono text-xs tracking-widest text-foreground hover:text-cyan"
      >
        {title}
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && <div className="flex flex-col gap-3 pb-4">{children}</div>}
    </section>
  )
}

function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  return (
    <label className="flex flex-col gap-1 font-mono text-[11px] tracking-wider text-ash">
      <span className="flex justify-between">
        {label}
        <span className="tabular-nums text-foreground">{Number.isInteger(step) ? value : value.toFixed(2)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-crimson" />
    </label>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between font-mono text-[11px] tracking-wider text-ash">
      {label}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-crimson" />
    </label>
  )
}

const selectClass = 'bg-background px-2 py-1.5 font-mono text-xs text-foreground ring-1 ring-ash/40 outline-none focus:ring-cyan'
const inputClass = 'min-w-0 flex-1 bg-background px-2 py-1 font-mono text-xs text-foreground ring-1 ring-ash/30 outline-none focus:ring-cyan'

export function InspectorDrawer() {
  const { data, update, inspectorOpen, setInspectorOpen, editMode, undo, redo, canUndo, canRedo, resetToSeed, importData, showToast } = usePortfolio()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge')

  const setEngine = (key: EngineKey, value: number | boolean) =>
    update((d) => {
      ;(d.engine as Record<EngineKey, number | boolean>)[key] = value
    }, `engine.${key}`)
  const setGlitch = (key: GlitchKey, value: number | boolean) =>
    update((d) => {
      ;(d.glitch as Record<GlitchKey, number | boolean>)[key] = value
    }, `glitch.${key}`)
  const setToken = (key: TokenKey, value: string) => update((d) => void (d.tokens[key] = value), `token.${key}`)

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'portfolio-schema.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const onImport = async (file?: File) => {
    if (!file) return
    try {
      const ok = importData(JSON.parse(await file.text()), importMode)
      showToast(ok ? `IMPORT_OK // ${importMode.toUpperCase()}` : 'IMPORT_REJECTED // invalid schema')
    } catch {
      showToast('IMPORT_REJECTED // malformed JSON')
    }
  }

  const tokenLabels: Record<TokenKey, string> = {
    bgVoid: 'bgVoid',
    surfaceInk: 'surfaceInk',
    fgBone: 'fgBone',
    fgAsh: 'fgAsh',
    accentCrimson: 'accentCrimson',
    glitchCyan: 'glitchCyan',
  }

  const actionBtn =
    'inline-flex items-center justify-center gap-2 bg-background px-3 py-2 font-mono text-[11px] tracking-widest text-foreground ring-1 ring-ash/40 hover:ring-cyan disabled:opacity-30'

  return (
    <AnimatePresence>
      {editMode && inspectorOpen && (
        <motion.aside
          id="inspector-drawer"
          aria-label={data.meta.inspectorLabel}
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          className="fixed inset-y-0 right-0 z-[65] flex w-full max-w-sm flex-col bg-ink/95 text-foreground backdrop-blur-md"
          style={{ clipPath: 'polygon(6% 0, 100% 0, 100% 100%, 0 100%, 0 3%)' }}
        >
          <div className="flex items-center justify-between px-6 pb-2 pt-5">
            <h2 className="font-mono text-sm tracking-[0.3em] text-cyan">{data.meta.inspectorLabel}</h2>
            <button type="button" onClick={() => setInspectorOpen(false)} aria-label="Close inspector" className="text-ash hover:text-foreground">
              <X className="size-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-10">
            <Section title="TOKENS" defaultOpen>
              {(Object.keys(tokenLabels) as TokenKey[]).map((key) => (
                <label key={key} className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-wider text-ash">
                  {tokenLabels[key]}
                  <span className="flex items-center gap-2">
                    <span className="tabular-nums text-foreground">{data.tokens[key]}</span>
                    <input type="color" value={data.tokens[key]} onChange={(e) => setToken(key, e.target.value)} className="h-6 w-8 cursor-pointer bg-transparent" />
                  </span>
                </label>
              ))}
            </Section>

            <Section title="TYPE">
              <label className="flex flex-col gap-1 font-mono text-[11px] tracking-wider text-ash">
                FONT PAIRING
                <select className={selectClass} value={data.fontPairing} onChange={(e) => update((d) => void (d.fontPairing = e.target.value as FontPairing))}>
                  <option value="syne">Syne / Mono</option>
                  <option value="cinzel">Cinzel / Mono</option>
                  <option value="space">Space / Mono</option>
                </select>
              </label>
            </Section>

            <Section title="PROCEDURAL ENGINE">
              <Range label="smokeOpacity" value={data.engine.smokeOpacity} min={0} max={1} step={0.01} onChange={(v) => setEngine('smokeOpacity', v)} />
              <Range label="halftoneDensity" value={data.engine.halftoneDensity} min={4} max={24} step={1} onChange={(v) => setEngine('halftoneDensity', v)} />
              <Range label="crossHatchOpacity" value={data.engine.crossHatchOpacity} min={0} max={0.6} step={0.01} onChange={(v) => setEngine('crossHatchOpacity', v)} />
              <Range label="scanlineOpacity" value={data.engine.scanlineOpacity} min={0} max={0.4} step={0.01} onChange={(v) => setEngine('scanlineOpacity', v)} />
              <Range label="grainOpacity" value={data.engine.grainOpacity} min={0} max={0.4} step={0.01} onChange={(v) => setEngine('grainOpacity', v)} />
              <Range label="starSpikeCount" value={data.engine.starSpikeCount} min={0} max={40} step={1} onChange={(v) => setEngine('starSpikeCount', v)} />
              <Range label="starRotationSpeed" value={data.engine.starRotationSpeed} min={0} max={3} step={0.05} onChange={(v) => setEngine('starRotationSpeed', v)} />
              <Toggle label="mirrorAxisEnabled" checked={data.engine.mirrorAxisEnabled} onChange={(v) => setEngine('mirrorAxisEnabled', v)} />
              <Toggle label="cursorReticleEnabled" checked={data.engine.cursorReticleEnabled} onChange={(v) => setEngine('cursorReticleEnabled', v)} />
            </Section>

            <Section title="GLITCH PHYSICS">
              <Range label="glitchIntervalSec" value={data.glitch.glitchIntervalSec} min={0} max={20} step={0.5} onChange={(v) => setGlitch('glitchIntervalSec', v)} />
              <Range label="glitchIntensity" value={data.glitch.glitchIntensity} min={0} max={1} step={0.01} onChange={(v) => setGlitch('glitchIntensity', v)} />
              <Range label="rgbSplitPx" value={data.glitch.rgbSplitPx} min={0} max={12} step={1} onChange={(v) => setGlitch('rgbSplitPx', v)} />
              <Range label="sliceTearCount" value={data.glitch.sliceTearCount} min={0} max={14} step={1} onChange={(v) => setGlitch('sliceTearCount', v)} />
              <Toggle label="hoverGlitchBurst" checked={data.glitch.hoverGlitchBurst} onChange={(v) => setGlitch('hoverGlitchBurst', v)} />
            </Section>

            <Section title="GEOMETRY">
              <Range label="portraitTilt (deg)" value={data.geometry.portraitTilt} min={-12} max={12} step={0.5} onChange={(v) => update((d) => void (d.geometry.portraitTilt = v), 'geo.tilt')} />
              <Range label="portraitAspect (w/h)" value={data.geometry.portraitAspect} min={0.5} max={1.4} step={0.01} onChange={(v) => update((d) => void (d.geometry.portraitAspect = v), 'geo.aspect')} />
              <label className="flex flex-col gap-1 font-mono text-[11px] tracking-wider text-ash">
                ROUTE DOCK
                <select className={selectClass} value={data.geometry.dock} onChange={(e) => update((d) => void (d.geometry.dock = e.target.value as DockPosition))}>
                  <option value="top">top</option>
                  <option value="bottom">bottom</option>
                  <option value="floating">floating</option>
                </select>
              </label>
              {data.projects.map((p, i) => (
                <div key={p.id} className="flex flex-col gap-2 pt-2">
                  <p className="font-mono text-[11px] tracking-widest text-foreground">{p.code} // {p.title}</p>
                  <Range label="tilt" value={p.tilt} min={-12} max={12} step={0.5} onChange={(v) => update((d) => void (d.projects[i].tilt = v), `p.${p.id}.tilt`)} />
                  <Range label="offsetY" value={p.offsetY} min={-160} max={160} step={4} onChange={(v) => update((d) => void (d.projects[i].offsetY = v), `p.${p.id}.off`)} />
                  <Range label="scale" value={p.scale} min={0.6} max={1.3} step={0.01} onChange={(v) => update((d) => void (d.projects[i].scale = v), `p.${p.id}.scale`)} />
                </div>
              ))}
            </Section>

            <Section title="NAV ITEMS">
              {data.navItems.map((item, i) => (
                <div key={item.id} className="flex flex-col gap-1">
                  <div className="flex gap-1">
                    <input aria-label="Nav code" className={cn(inputClass, 'max-w-12 flex-none')} value={item.code} onChange={(e) => update((d) => void (d.navItems[i].code = e.target.value), `nav.${item.id}.code`)} />
                    <input aria-label="Nav label" className={inputClass} value={item.label} onChange={(e) => update((d) => void (d.navItems[i].label = e.target.value), `nav.${item.id}.label`)} />
                  </div>
                  <div className="flex items-center gap-1">
                    <input aria-label="Nav href" className={inputClass} value={item.href} onChange={(e) => update((d) => void (d.navItems[i].href = e.target.value), `nav.${item.id}.href`)} />
                    <ItemControls
                      label={item.label}
                      onUp={() => update((d) => moveInArray(d.navItems, i, -1))}
                      onDown={() => update((d) => moveInArray(d.navItems, i, 1))}
                      onDuplicate={() => update((d) => void d.navItems.splice(i + 1, 0, { ...item, id: uid('nav') }))}
                      onDelete={() => update((d) => void d.navItems.splice(i, 1))}
                    />
                  </div>
                </div>
              ))}
              <AddButton
                label="ADD ROUTE"
                onClick={() => update((d) => void d.navItems.push({ id: uid('nav'), code: String(d.navItems.length + 1).padStart(2, '0'), label: 'NEW', href: '/' }))}
              />
            </Section>

            <Section title="DATA & PORTABILITY" defaultOpen>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={actionBtn} onClick={undo} disabled={!canUndo}>
                  {data.meta.undoLabel}
                </button>
                <button type="button" className={actionBtn} onClick={redo} disabled={!canRedo}>
                  {data.meta.redoLabel}
                </button>
                <button type="button" className={actionBtn} onClick={exportJson}>
                  <Download className="size-3.5" aria-hidden="true" /> EXPORT
                </button>
                <button type="button" className={actionBtn} onClick={() => fileRef.current?.click()}>
                  <Upload className="size-3.5" aria-hidden="true" /> IMPORT
                </button>
              </div>
              <fieldset className="flex gap-4 font-mono text-[11px] tracking-wider text-ash">
                <legend className="sr-only">Import mode</legend>
                {(['merge', 'replace'] as const).map((m) => (
                  <label key={m} className="flex items-center gap-2">
                    <input type="radio" name="import-mode" checked={importMode === m} onChange={() => setImportMode(m)} className="accent-crimson" />
                    {m.toUpperCase()}
                  </label>
                ))}
              </fieldset>
              <button
                type="button"
                className={cn(actionBtn, 'text-crimson ring-crimson/60')}
                onClick={() => {
                  if (window.confirm('Reset every field to the seed data?')) resetToSeed()
                }}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" /> RESET TO SEED
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  void onImport(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </Section>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
