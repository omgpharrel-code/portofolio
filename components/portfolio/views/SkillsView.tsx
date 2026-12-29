'use client'

import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { AddButton, Editable, ItemControls } from '../Editable'
import { GlitchText } from '../GlitchPrimitives'
import { moveInArray, uid, usePortfolio, type Skill } from '../PortfolioProvider'

function SteppedMeter({ level, label }: { level: number; label: string }) {
  const steps = 12
  const filled = Math.round((level / 100) * steps)
  return (
    <div className="flex items-center gap-3" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level} aria-label={label}>
      <div className="flex items-end gap-0.5" aria-hidden="true">
        {Array.from({ length: steps }, (_, i) => (
          <span
            key={i}
            className={cn('w-1.5', i < filled ? (i === filled - 1 ? 'bg-crimson' : 'bg-foreground') : 'bg-ash/25')}
            style={{ height: `${6 + i * 1.2}px` }}
          />
        ))}
      </div>
      <svg viewBox="0 0 80 16" className="h-4 w-20 text-ash" aria-hidden="true">
        <path
          d={`M0 8 ${Array.from({ length: 16 }, (_, i) => `L${i * 5 + 5} ${8 + Math.sin(i * 1.3 + level) * (level / 100) * 7}`).join(' ')}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 2"
          style={{ animation: 'meter-wave 3s linear infinite' }}
        />
      </svg>
      <span className="font-mono text-xs tabular-nums text-foreground">{String(level).padStart(3, '0')}</span>
    </div>
  )
}

export function SkillsView() {
  const { data, update, editMode } = usePortfolio()
  const reduce = useReducedMotion()
  const [filter, setFilter] = useState<string>('ALL')
  const { skillsPage, skillCategories, skills } = data

  const visibleCats = filter === 'ALL' ? skillCategories : skillCategories.filter((c) => c.id === filter)
  const updateSkill = (id: string, fn: (s: Skill) => void, key?: string) =>
    update((d) => {
      const s = d.skills.find((x) => x.id === id)
      if (s) fn(s)
    }, key)
  const skillIndex = (id: string) => skills.findIndex((s) => s.id === id)

  return (
    <div className="relative mx-auto flex max-w-7xl flex-col gap-10">
      <header className="flex flex-col gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="font-mono text-xs tracking-[0.3em] text-crimson">
            <Editable value={skillsPage.kicker} label="skills kicker" onCommit={(v) => update((d) => void (d.skillsPage.kicker = v))} />
          </p>
          <h1 className="font-display text-bleed font-extrabold uppercase">
            <Editable value={skillsPage.title} label="skills title" onCommit={(v) => update((d) => void (d.skillsPage.title = v))} display={<GlitchText text={skillsPage.title} />} />
          </h1>
        </div>
        <Editable
          as="p"
          multiline
          value={skillsPage.intro}
          label="skills intro"
          className="max-w-md text-pretty text-sm leading-relaxed text-ash md:self-end md:text-right"
          onCommit={(v) => update((d) => void (d.skillsPage.intro = v))}
        />
      </header>

      <div role="toolbar" aria-label="Filter skills by category" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={filter === 'ALL'}
          onClick={() => setFilter('ALL')}
          className={cn('px-3 py-1.5 font-mono text-[11px] tracking-widest', filter === 'ALL' ? 'bg-crimson text-foreground' : 'bg-ink/80 text-ash hover:text-foreground')}
        >
          {editMode ? (
            <Editable value={skillsPage.allLabel} label="all filter label" onCommit={(v) => update((d) => void (d.skillsPage.allLabel = v))} />
          ) : (
            skillsPage.allLabel
          )}
        </button>
        {skillCategories.map((cat, i) => (
          <div key={cat.id} className="flex items-center" style={{ transform: `rotate(${(i % 2 ? 1 : -1) * 1.5}deg)` }}>
            <button
              type="button"
              aria-pressed={filter === cat.id}
              onClick={() => setFilter(cat.id)}
              className={cn('px-3 py-1.5 font-mono text-[11px] tracking-widest', filter === cat.id ? 'bg-crimson text-foreground' : 'bg-ink/80 text-ash hover:text-foreground')}
            >
              {editMode ? (
                <Editable value={cat.label} label="category label" onCommit={(v) => update((d) => void (d.skillCategories[i].label = v))} />
              ) : (
                cat.label
              )}
            </button>
            <ItemControls
              label={cat.label}
              onUp={() => update((d) => moveInArray(d.skillCategories, i, -1))}
              onDown={() => update((d) => moveInArray(d.skillCategories, i, 1))}
              onDelete={() =>
                update((d) => {
                  d.skillCategories.splice(i, 1)
                  d.skills = d.skills.filter((s) => s.categoryId !== cat.id)
                })
              }
            />
          </div>
        ))}
        <AddButton label="CATEGORY" onClick={() => update((d) => void d.skillCategories.push({ id: uid('cat'), label: 'NEW BAND' }))} />
      </div>

      <div className="flex flex-col gap-14">
        <AnimatePresence mode="popLayout">
          {visibleCats.map((cat, ci) => {
            const catSkills = skills.filter((s) => s.categoryId === cat.id)
            return (
              <motion.section
                key={cat.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, x: ci % 2 ? 40 : -40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: ci % 2 ? -40 : 40 }}
                transition={{ duration: 0.45, delay: ci * 0.06 }}
                aria-labelledby={`cat-${cat.id}`}
                className={cn('relative flex flex-col gap-4', ci % 2 ? 'md:ml-[22%]' : 'md:mr-[18%]')}
              >
                <h2 id={`cat-${cat.id}`} className="flex items-center gap-3 font-display text-2xl font-bold uppercase md:text-4xl">
                  <span className="font-mono text-xs text-crimson">{String(ci + 1).padStart(2, '0')}</span>
                  {cat.label}
                  <span aria-hidden="true" className="h-px flex-1" style={{ backgroundImage: 'repeating-linear-gradient(90deg, var(--fg-ash) 0 2px, transparent 2px 8px)' }} />
                </h2>
                {catSkills.length === 0 && <p className="font-mono text-xs tracking-widest text-ash">{skillsPage.emptyLabel}</p>}
                <ul className="flex flex-wrap gap-x-10 gap-y-6">
                  {catSkills.map((skill, si) => {
                    const idx = skillIndex(skill.id)
                    return (
                      <li
                        key={skill.id}
                        className="flex min-w-60 flex-col gap-2 bg-ink/60 p-4 backdrop-blur-sm"
                        style={{ transform: `translateY(${(si % 3) * 10}px) rotate(${si % 2 ? 0.6 : -0.6}deg)` }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <Editable
                            as="h3"
                            value={skill.name}
                            label="skill name"
                            className="font-display text-lg font-bold leading-tight text-foreground"
                            onCommit={(v) => updateSkill(skill.id, (s) => void (s.name = v))}
                          />
                          <ItemControls
                            label={skill.name}
                            onUp={() => update((d) => moveInArray(d.skills, idx, -1))}
                            onDown={() => update((d) => moveInArray(d.skills, idx, 1))}
                            onDuplicate={() => update((d) => void d.skills.splice(idx + 1, 0, { ...skill, id: uid('sk') }))}
                            onDelete={() => update((d) => void d.skills.splice(idx, 1))}
                          />
                        </div>
                        <Editable
                          value={skill.note}
                          label="skill note"
                          className="font-mono text-[11px] tracking-wider text-ash"
                          onCommit={(v) => updateSkill(skill.id, (s) => void (s.note = v))}
                        />
                        <SteppedMeter level={skill.level} label={`${skillsPage.levelLabel} ${skill.name}`} />
                        {editMode && (
                          <div className="flex flex-col gap-2 pt-1">
                            <label className="flex items-center gap-2 font-mono text-[10px] text-ash">
                              {skillsPage.levelLabel}
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={skill.level}
                                onChange={(e) => updateSkill(skill.id, (s) => void (s.level = Number(e.target.value)), `skill.${skill.id}`)}
                                className="flex-1 accent-crimson"
                              />
                            </label>
                            <label className="flex items-center gap-2 font-mono text-[10px] text-ash">
                              BAND
                              <select
                                value={skill.categoryId}
                                onChange={(e) => updateSkill(skill.id, (s) => void (s.categoryId = e.target.value))}
                                className="flex-1 bg-background px-1 py-0.5 text-foreground ring-1 ring-ash/40"
                              >
                                {skillCategories.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
                <AddButton
                  className="self-start"
                  label="SKILL"
                  onClick={() => update((d) => void d.skills.push({ id: uid('sk'), name: 'New Skill', categoryId: cat.id, level: 50, note: 'describe it' }))}
                />
              </motion.section>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
