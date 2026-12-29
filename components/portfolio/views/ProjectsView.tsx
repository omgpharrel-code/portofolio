'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ImagePlus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AddButton, Editable, ItemControls } from '../Editable'
import { GlitchFrame, GlitchText } from '../GlitchPrimitives'
import { ImageDisplay, ImageUploader } from '../ImageUploader'
import { moveInArray, uid, usePortfolio, type Project } from '../PortfolioProvider'

const WIDTHS = ['md:w-[52%]', 'md:w-[40%]', 'md:w-[44%]', 'md:w-[48%]']

function ProjectDrawer({ project, onClose }: { project: Project; onClose: () => void }) {
  const { data, update, editMode } = usePortfolio()
  const { projectsPage, skillCategories } = data
  const idx = data.projects.findIndex((p) => p.id === project.id)
  const set = (fn: (p: Project) => void) => update((d) => fn(d.projects[idx]))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const category = skillCategories.find((c) => c.id === project.categoryId)

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[55] bg-background/70 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={`drawer-${project.id}`}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 34 }}
        className="fixed inset-y-0 right-0 z-[56] flex w-full max-w-xl flex-col overflow-y-auto bg-ink text-foreground"
      >
        <div className="flex items-center justify-between px-6 pt-6">
          <span className="font-mono text-xs tracking-[0.3em] text-crimson">
            <Editable value={project.code} label="project code" onCommit={(v) => set((p) => void (p.code = v))} /> // {category?.label}
          </span>
          <button type="button" onClick={onClose} className="flex items-center gap-2 font-mono text-xs tracking-widest text-ash hover:text-foreground" autoFocus>
            {projectsPage.closeLabel}
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-6 p-6">
          <h2 id={`drawer-${project.id}`} className="font-display text-4xl font-extrabold uppercase leading-none md:text-5xl">
            <Editable value={project.title} label="project title" onCommit={(v) => set((p) => void (p.title = v))} />
          </h2>

          <div className="flex flex-col gap-3">
            {project.images.map((img, i) => (
              <div key={img.id} className="relative aspect-[16/10] w-full" style={{ transform: `rotate(${i % 2 ? 1 : -1}deg)` }}>
                <ImageDisplay slot={img} />
                <ImageUploader slot={img} label={`image ${i + 1}`} onChange={(s) => set((p) => void (p.images[i] = s))} />
                {editMode && project.images.length > 1 && (
                  <ItemControls
                    label={`image ${i + 1}`}
                    className="absolute bottom-2 right-2"
                    onUp={() => set((p) => moveInArray(p.images, i, -1))}
                    onDown={() => set((p) => moveInArray(p.images, i, 1))}
                    onDelete={() => set((p) => void p.images.splice(i, 1))}
                  />
                )}
              </div>
            ))}
            {editMode && (
              <button
                type="button"
                onClick={() =>
                  set((p) => void p.images.push({ id: uid('img'), src: '', seedSrc: '', alt: `${p.title} image`, grayscale: true, halftone: false, invert: false }))
                }
                className="flex items-center justify-center gap-2 border border-dashed border-cyan/60 py-4 font-mono text-xs tracking-widest text-cyan hover:bg-cyan/10"
              >
                <ImagePlus className="size-4" aria-hidden="true" /> ADD IMAGE SLOT
              </button>
            )}
          </div>

          <Editable as="p" multiline value={project.summary} label="project summary" className="text-pretty leading-relaxed text-foreground/90" onCommit={(v) => set((p) => void (p.summary = v))} />

          <section className="flex flex-col gap-2">
            <h3 className="font-mono text-[11px] tracking-[0.3em] text-crimson">{projectsPage.notesLabel}</h3>
            <Editable
              as="p"
              multiline
              value={project.architectureNotes}
              label="architecture notes"
              className="text-pretty text-sm leading-relaxed text-ash"
              onCommit={(v) => set((p) => void (p.architectureNotes = v))}
            />
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="font-mono text-[11px] tracking-[0.3em] text-crimson">{projectsPage.stackLabel}</h3>
            {editMode ? (
              <Editable
                value={project.tags.join(', ')}
                label="tags (comma separated)"
                className="font-mono text-xs text-foreground"
                onCommit={(v) => set((p) => void (p.tags = v.split(',').map((t) => t.trim()).filter(Boolean)))}
              />
            ) : (
              <ul className="flex flex-wrap gap-2">
                {project.tags.map((t) => (
                  <li key={t} className="bg-foreground px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-background">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {editMode && (
            <div className="flex flex-col gap-2 font-mono text-[11px] text-ash">
              <label className="flex items-center gap-2">
                BAND
                <select value={project.categoryId} onChange={(e) => set((p) => void (p.categoryId = e.target.value))} className="flex-1 bg-background px-2 py-1 text-foreground ring-1 ring-ash/40">
                  {skillCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2">
                YEAR
                <Editable value={project.year} label="year" className="text-foreground" onCommit={(v) => set((p) => void (p.year = v))} />
              </label>
              <label className="flex items-center gap-2">
                {projectsPage.liveLabel}
                <Editable value={project.liveUrl} label="live url" className="flex-1 text-foreground" onCommit={(v) => set((p) => void (p.liveUrl = v))} />
              </label>
              <label className="flex items-center gap-2">
                {projectsPage.repoLabel}
                <Editable value={project.repoUrl} label="repo url" className="flex-1 text-foreground" onCommit={(v) => set((p) => void (p.repoUrl = v))} />
              </label>
            </div>
          )}

        </div>
      </motion.aside>
    </>
  )
}

export function ProjectsView() {
  const { data, update } = usePortfolio()
  const reduce = useReducedMotion()
  const [openId, setOpenId] = useState<string | null>(null)
  const { projectsPage, projects, skillCategories } = data
  const open = projects.find((p) => p.id === openId)

  return (
    <div className="relative mx-auto flex max-w-7xl flex-col gap-12">
      <header className="flex flex-col gap-3">
        <p className="font-mono text-xs tracking-[0.3em] text-crimson">
          <Editable value={projectsPage.kicker} label="projects kicker" onCommit={(v) => update((d) => void (d.projectsPage.kicker = v))} />
        </p>
        <h1 className="font-display text-bleed font-extrabold uppercase">
          <Editable value={projectsPage.title} label="projects title" onCommit={(v) => update((d) => void (d.projectsPage.title = v))} display={<GlitchText text={projectsPage.title} />} />
        </h1>
        <Editable as="p" value={projectsPage.intro} label="projects intro" className="max-w-md text-sm leading-relaxed text-ash" onCommit={(v) => update((d) => void (d.projectsPage.intro = v))} />
      </header>

      <ul className="flex flex-col gap-16 md:flex-row md:flex-wrap md:justify-between md:gap-y-24">
        {projects.map((project, i) => {
          const category = skillCategories.find((c) => c.id === project.categoryId)
          const cover = project.images[0]
          return (
            <motion.li
              key={project.id}
              initial={reduce ? false : { opacity: 0, y: project.offsetY + 40 }}
              whileInView={{ opacity: 1, y: project.offsetY }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: (i % 3) * 0.08 }}
              className={cn('relative w-full', WIDTHS[i % WIDTHS.length])}
              style={{ rotate: project.tilt, scale: project.scale }}
            >
              <button
                type="button"
                onClick={() => setOpenId(project.id)}
                className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan"
                aria-label={`${projectsPage.openLabel}: ${project.title}`}
              >
                <GlitchFrame className="aspect-[4/3] w-full" >
                  {cover ? <ImageDisplay slot={cover} className="transition-transform duration-500 group-hover:scale-105" /> : <div className="size-full bg-ink" />}
                </GlitchFrame>
              </button>
              <span
                className="absolute -top-4 left-4 z-10 bg-foreground px-2 py-1 font-mono text-[10px] font-bold tracking-widest text-background"
                style={{ transform: `rotate(${i % 2 ? 4 : -5}deg)` }}
              >
                {project.code} // {category?.label ?? '—'}
              </span>
              <span className="absolute -right-2 top-1/3 z-10 bg-crimson px-2 py-1 font-mono text-[10px] tracking-widest text-foreground" style={{ transform: 'rotate(90deg)', transformOrigin: 'right top' }}>
                {project.year}
              </span>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-2xl font-bold uppercase leading-tight md:text-3xl">{project.title}</h2>
                  <p className="max-w-md text-pretty text-sm leading-relaxed text-ash">{project.summary}</p>
                </div>
                <ItemControls
                  label={project.title}
                  onUp={() => update((d) => moveInArray(d.projects, i, -1))}
                  onDown={() => update((d) => moveInArray(d.projects, i, 1))}
                  onDuplicate={() =>
                    update((d) => void d.projects.splice(i + 1, 0, { ...structuredClone(project), id: uid('pr'), code: `${project.code}-B`, images: project.images.map((im) => ({ ...im, id: uid('img') })) }))
                  }
                  onDelete={() => update((d) => void d.projects.splice(i, 1))}
                />
              </div>
            </motion.li>
          )
        })}
      </ul>

      <AddButton
        className="self-start"
        label="PROJECT"
        onClick={() =>
          update((d) =>
            void d.projects.push({
              id: uid('pr'),
              code: `PRJ-${String(d.projects.length + 1).padStart(3, '0')}`,
              title: 'Untitled Transmission',
              categoryId: d.skillCategories[0]?.id ?? '',
              year: String(new Date().getFullYear()),
              summary: 'One-line summary of the project.',
              architectureNotes: 'Describe the architecture.',
              tags: ['Tag'],
              images: [{ id: uid('img'), src: '', seedSrc: '', alt: 'Project image', grayscale: true, halftone: false, invert: false }],
              repoUrl: '',
              liveUrl: '',
              tilt: 0,
              offsetY: 0,
              scale: 1,
            }),
          )
        }
      />

      <AnimatePresence>{open && <ProjectDrawer key={open.id} project={open} onClose={() => setOpenId(null)} />}</AnimatePresence>
    </div>
  )
}
