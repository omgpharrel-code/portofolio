'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_PORTFOLIO_SEED } from './seed'
import portfolioSeedJson from '../../data/portfolio.seed.json'

export type FontPairing = 'syne' | 'cinzel' | 'space'
export type DockPosition = 'top' | 'bottom' | 'floating'
export type ContactKind = 'email' | 'url' | 'copy'

export interface ImageSlot {
  id: string
  src: string
  seedSrc: string
  alt: string
  grayscale: boolean
  halftone: boolean
  invert: boolean
}

export interface NavItem {
  id: string
  code: string
  label: string
  href: string
}

export interface TelemetryRow {
  id: string
  key: string
  value: string
}

export interface RoleTag {
  id: string
  label: string
}

export interface SkillCategory {
  id: string
  label: string
}

export interface Skill {
  id: string
  name: string
  categoryId: string
  level: number
  note: string
}

export interface Project {
  id: string
  code: string
  title: string
  categoryId: string
  year: string
  summary: string
  architectureNotes: string
  tags: string[]
  images: ImageSlot[]
  repoUrl: string
  liveUrl: string
  tilt: number
  offsetY: number
  scale: number
}

export interface Contact {
  id: string
  label: string
  value: string
  kind: ContactKind
}

export interface PortfolioSchema {
  version: number
  meta: {
    monogram: string
    hudStatus: string
    footnote: string
    editLabel: string
    inspectorLabel: string
    undoLabel: string
    redoLabel: string
    cursorLabel: string
  }
  tokens: {
    bgVoid: string
    surfaceInk: string
    fgBone: string
    fgAsh: string
    accentCrimson: string
    glitchCyan: string
  }
  fontPairing: FontPairing
  engine: {
    smokeOpacity: number
    halftoneDensity: number
    crossHatchOpacity: number
    scanlineOpacity: number
    grainOpacity: number
    starSpikeCount: number
    starRotationSpeed: number
    mirrorAxisEnabled: boolean
    cursorReticleEnabled: boolean
  }
  glitch: {
    glitchIntervalSec: number
    glitchIntensity: number
    rgbSplitPx: number
    sliceTearCount: number
    hoverGlitchBurst: boolean
  }
  geometry: {
    portraitTilt: number
    portraitAspect: number
    dock: DockPosition
  }
  navItems: NavItem[]
  bio: {
    kicker: string
    name: string
    handle: string
    roles: RoleTag[]
    manifestoLabel: string
    manifesto: string
    watermark: string
    portraitCaption: string
    portrait: ImageSlot
    telemetryTitle: string
    telemetryRows: TelemetryRow[]
  }
  skillsPage: {
    kicker: string
    title: string
    intro: string
    allLabel: string
    levelLabel: string
    emptyLabel: string
  }
  skillCategories: SkillCategory[]
  skills: Skill[]
  projectsPage: {
    kicker: string
    title: string
    intro: string
    openLabel: string
    notesLabel: string
    stackLabel: string
    liveLabel: string
    repoLabel: string
    closeLabel: string
  }
  projects: Project[]
  closing: {
    kicker: string
    headline: string
    note: string
    contactsTitle: string
    copiedToast: string
    returnLabel: string
    signature: string
  }
  contacts: Contact[]
}

const STORAGE_KEY = 'xgoth-portfolio:v1'
const HISTORY_LIMIT = 80

export const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 9)}`

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function deepMerge<T>(base: T, incoming: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(incoming)) {
    if (Array.isArray(base)) return (Array.isArray(incoming) ? incoming : base) as T
    if (incoming === undefined || incoming === null) return base
    return (typeof incoming === typeof base ? incoming : base) as T
  }
  const out: Record<string, unknown> = { ...base }
  for (const key of Object.keys(base)) {
    out[key] = deepMerge((base as Record<string, unknown>)[key], incoming[key])
  }
  return out as T
}

export function validateSchema(input: unknown): input is Partial<PortfolioSchema> {
  if (!isPlainObject(input)) return false
  const arrays = ['navItems', 'skills', 'projects', 'contacts', 'skillCategories'] as const
  for (const key of arrays) {
    if (key in input && !Array.isArray(input[key])) return false
  }
  if ('tokens' in input && !isPlainObject(input.tokens)) return false
  if ('bio' in input && !isPlainObject(input.bio)) return false
  return true
}

export function moveInArray<T>(arr: T[], index: number, dir: -1 | 1) {
  const target = index + dir
  if (target < 0 || target >= arr.length) return
  const [item] = arr.splice(index, 1)
  arr.splice(target, 0, item)
}

type Updater = (draft: PortfolioSchema) => void

interface HistoryState {
  past: PortfolioSchema[]
  present: PortfolioSchema
  future: PortfolioSchema[]
}

interface PortfolioContextValue {
  data: PortfolioSchema
  editMode: boolean
  setEditMode: (value: boolean) => void
  inspectorOpen: boolean
  setInspectorOpen: (value: boolean) => void
  update: (fn: Updater, coalesceKey?: string) => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  resetToSeed: () => void
  importData: (incoming: unknown, mode: 'merge' | 'replace') => boolean
  toast: { id: number; message: string } | null
  showToast: (message: string) => void
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null)
const INITIAL_SEED: PortfolioSchema = deepMerge(
  DEFAULT_PORTFOLIO_SEED,
  portfolioSeedJson as unknown as Partial<PortfolioSchema>
)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    present: INITIAL_SEED,
    future: [],
  })
  const [editMode, setEditMode] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const lastCoalesce = useRef<{ key?: string; time: number }>({ time: 0 })
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message })
    toastTimer.current = setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (validateSchema(parsed)) {
          setHistory({ past: [], present: deepMerge(DEFAULT_PORTFOLIO_SEED, parsed), future: [] })
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const handle = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history.present))
      } catch (error) {
        const quota =
          error instanceof DOMException &&
          (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
        showToast(
          quota
            ? 'STORAGE_FULL // change shown but not saved — export JSON'
            : 'STORAGE_UNAVAILABLE // change shown but not saved',
        )
      }
    }, 500)
    return () => clearTimeout(handle)
  }, [history.present, hydrated, showToast])

  const update = useCallback((fn: Updater, coalesceKey?: string) => {
    const now = Date.now()
    const coalesce =
      coalesceKey !== undefined &&
      lastCoalesce.current.key === coalesceKey &&
      now - lastCoalesce.current.time < 800
    lastCoalesce.current = { key: coalesceKey, time: now }
    setHistory((h) => {
      const next = structuredClone(h.present)
      fn(next)
      return {
        past: coalesce ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
      }
    })
  }, [])

  const undo = useCallback(() => {
    lastCoalesce.current = { time: 0 }
    setHistory((h) => {
      if (!h.past.length) return h
      const previous = h.past[h.past.length - 1]
      return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] }
    })
  }, [])

  const redo = useCallback(() => {
    lastCoalesce.current = { time: 0 }
    setHistory((h) => {
      if (!h.future.length) return h
      const [next, ...rest] = h.future
      return { past: [...h.past, h.present], present: next, future: rest }
    })
  }, [])

  const resetToSeed = useCallback(() => {
    setHistory((h) => ({
      past: [...h.past, h.present].slice(-HISTORY_LIMIT),
      present: INITIAL_SEED,
      future: [],
    }))
  }, [])

  const importData = useCallback((incoming: unknown, mode: 'merge' | 'replace') => {
    if (!validateSchema(incoming)) return false
    setHistory((h) => ({
      past: [...h.past, h.present].slice(-HISTORY_LIMIT),
      present: deepMerge(mode === 'merge' ? h.present : INITIAL_SEED, incoming),
      future: [],
    }))
    return true
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  const { tokens, fontPairing } = history.present
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--bg-void', tokens.bgVoid)
    root.style.setProperty('--surface-ink', tokens.surfaceInk)
    root.style.setProperty('--fg-bone', tokens.fgBone)
    root.style.setProperty('--fg-ash', tokens.fgAsh)
    root.style.setProperty('--accent-crimson', tokens.accentCrimson)
    root.style.setProperty('--glitch-cyan', tokens.glitchCyan)
    root.dataset.font = fontPairing
  }, [tokens, fontPairing])

  const value = useMemo<PortfolioContextValue>(
    () => ({
      data: history.present,
      editMode,
      setEditMode,
      inspectorOpen,
      setInspectorOpen,
      update,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      resetToSeed,
      importData,
      toast,
      showToast,
    }),
    [history, editMode, inspectorOpen, update, undo, redo, resetToSeed, importData, toast, showToast],
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext)
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider')
  return ctx
}
