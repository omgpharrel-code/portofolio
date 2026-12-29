'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { AddButton, Editable, ItemControls } from '../Editable'
import { GlitchFrame, GlitchText } from '../GlitchPrimitives'
import { ImageDisplay, ImageUploader } from '../ImageUploader'
import { moveInArray, uid, usePortfolio } from '../PortfolioProvider'

export function BiodataView() {
  const { data, update, editMode } = usePortfolio()
  const reduce = useReducedMotion()
  const { bio, geometry } = data
  const enter = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } }

  return (
    <div className="relative mx-auto flex max-w-7xl flex-col gap-16 lg:grid lg:grid-cols-12 lg:gap-6">
      <div className="relative z-10 flex flex-col gap-6 lg:col-span-7 lg:pt-10">
        <motion.p {...enter(0.05)} className="font-mono text-xs tracking-[0.3em] text-crimson">
          <Editable value={bio.kicker} label="kicker" onCommit={(v) => update((d) => void (d.bio.kicker = v))} />
        </motion.p>

        <motion.h1 {...enter(0.12)} className="font-display text-bleed font-extrabold uppercase text-foreground lg:-mr-48">
          <Editable value={bio.name} label="name" onCommit={(v) => update((d) => void (d.bio.name = v))} display={<GlitchText text={bio.name} />} />
        </motion.h1>

        <motion.div {...enter(0.2)} className="flex flex-wrap items-center gap-3">
          <Editable
            value={bio.handle}
            label="handle"
            className="font-mono text-sm text-cyan"
            onCommit={(v) => update((d) => void (d.bio.handle = v))}
          />
          {bio.roles.map((role, i) => (
            <span
              key={role.id}
              className="flex items-center gap-1 bg-foreground px-2 py-1 font-mono text-[11px] font-bold tracking-widest text-background"
              style={{ transform: `rotate(${i % 2 === 0 ? -2.5 : 2}deg)` }}
            >
              <Editable value={role.label} label="role" onCommit={(v) => update((d) => void (d.bio.roles[i].label = v))} />
              <ItemControls
                label={role.label}
                onUp={() => update((d) => moveInArray(d.bio.roles, i, -1))}
                onDelete={() => update((d) => void d.bio.roles.splice(i, 1))}
              />
            </span>
          ))}
          <AddButton label="ROLE" onClick={() => update((d) => void d.bio.roles.push({ id: uid('role'), label: 'NEW ROLE' }))} />
        </motion.div>

        <motion.div {...enter(0.28)} className="relative mt-6 max-w-xl bg-ink/70 p-6 backdrop-blur-sm" style={{ clipPath: 'polygon(0 0, 96% 0, 100% 12%, 100% 100%, 4% 100%, 0 88%)' }}>
          <p className="mb-3 font-mono text-[11px] tracking-[0.3em] text-ash">
            <Editable value={bio.manifestoLabel} label="manifesto label" onCommit={(v) => update((d) => void (d.bio.manifestoLabel = v))} />
          </p>
          <Editable
            as="p"
            multiline
            value={bio.manifesto}
            label="manifesto"
            className="text-pretty text-base leading-relaxed text-foreground/90 md:text-lg"
            onCommit={(v) => update((d) => void (d.bio.manifesto = v))}
          />
        </motion.div>

        <motion.section {...enter(0.36)} aria-labelledby="telemetry-title" className="mt-4 max-w-xl">
          <h2 id="telemetry-title" className="mb-3 flex items-center gap-3 font-mono text-[11px] tracking-[0.3em] text-crimson">
            <span aria-hidden="true">{'+-'}</span>
            <Editable value={bio.telemetryTitle} label="telemetry title" onCommit={(v) => update((d) => void (d.bio.telemetryTitle = v))} />
          </h2>
          <dl className="flex flex-col">
            {bio.telemetryRows.map((row, i) => (
              <div
                key={row.id}
                className="group flex items-center justify-between gap-4 py-2 font-mono text-xs"
                style={{
                  backgroundImage: 'linear-gradient(90deg, var(--fg-ash) 0 4px, transparent 4px 10px)',
                  backgroundSize: '10px 1px',
                  backgroundRepeat: 'repeat-x',
                  backgroundPosition: 'bottom',
                  marginLeft: `${(i % 3) * 12}px`,
                }}
              >
                <dt className="tracking-widest text-ash">
                  <Editable value={row.key} label="telemetry key" onCommit={(v) => update((d) => void (d.bio.telemetryRows[i].key = v))} />
                </dt>
                <dd className="flex items-center gap-2 text-right tracking-wider text-foreground">
                  <Editable value={row.value} label="telemetry value" onCommit={(v) => update((d) => void (d.bio.telemetryRows[i].value = v))} />
                  <ItemControls
                    label={row.key}
                    onUp={() => update((d) => moveInArray(d.bio.telemetryRows, i, -1))}
                    onDown={() => update((d) => moveInArray(d.bio.telemetryRows, i, 1))}
                    onDuplicate={() => update((d) => void d.bio.telemetryRows.splice(i + 1, 0, { ...row, id: uid('tel') }))}
                    onDelete={() => update((d) => void d.bio.telemetryRows.splice(i, 1))}
                  />
                </dd>
              </div>
            ))}
          </dl>
          <AddButton className="mt-3" label="TELEMETRY ROW" onClick={() => update((d) => void d.bio.telemetryRows.push({ id: uid('tel'), key: 'KEY', value: 'VALUE' }))} />
        </motion.section>
      </div>

      <div className={editMode ? 'relative z-20 lg:col-span-5' : 'relative lg:col-span-5'}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 right-0 select-none font-display text-[clamp(6rem,22vw,16rem)] font-extrabold leading-none text-transparent"
          style={{ WebkitTextStroke: '1px color-mix(in oklab, var(--fg-ash) 45%, transparent)' }}
        >
          {bio.watermark}
        </span>
        <motion.figure
          initial={reduce ? undefined : { opacity: 0, rotate: geometry.portraitTilt * 2, scale: 0.92 }}
          animate={{ opacity: 1, rotate: geometry.portraitTilt, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-8 w-[min(100%,26rem)] lg:mt-24"
        >
          <div className="relative isolate w-full" style={{ aspectRatio: geometry.portraitAspect }}>
            <GlitchFrame className="relative z-0 size-full">
              <ImageDisplay slot={bio.portrait} />
            </GlitchFrame>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 opacity-20 mix-blend-overlay"
              style={{ backgroundImage: 'repeating-linear-gradient(0deg, var(--bg-void) 0 1px, transparent 1px 3px)' }}
            />
            <ImageUploader
              slot={bio.portrait}
              label="portrait"
              onChange={(s) => update((d) => void (d.bio.portrait = { ...s }))}
            />
            <span className="absolute -bottom-6 -left-6 z-40 bg-crimson px-3 py-2 font-display text-4xl font-extrabold leading-none text-foreground" style={{ transform: 'rotate(-8deg)' }}>
              <Editable value={data.meta.monogram} label="monogram" onCommit={(v) => update((d) => void (d.meta.monogram = v))} />
            </span>
          </div>
          <figcaption className="mt-10 flex items-center justify-between gap-2 font-mono text-[10px] tracking-widest text-ash">
            <Editable value={bio.portraitCaption} label="portrait caption" onCommit={(v) => update((d) => void (d.bio.portraitCaption = v))} />
            <Editable value={bio.watermark} label="watermark" className="text-foreground" onCommit={(v) => update((d) => void (d.bio.watermark = v))} />
          </figcaption>
        </motion.figure>
      </div>
    </div>
  )
}
