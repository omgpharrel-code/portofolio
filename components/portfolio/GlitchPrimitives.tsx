'use client'

import { useCallback, useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { usePortfolio } from './PortfolioProvider'

const GLYPHS = '!<>-_\\/[]{}=+*^?#$%&01'

function useGlitchPulse(intervalSec: number, duration = 260) {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(false)
  const trigger = useCallback(() => {
    if (reduce) return
    setActive(true)
    window.setTimeout(() => setActive(false), duration)
  }, [reduce, duration])

  useEffect(() => {
    if (reduce || intervalSec <= 0) return
    const jitter = Math.random() * 1500
    const id = window.setInterval(trigger, intervalSec * 1000 + jitter)
    return () => window.clearInterval(id)
  }, [intervalSec, trigger, reduce])

  return { active, trigger, reduce }
}

interface GlitchTextProps {
  text: string
  as?: ElementType
  className?: string
  scrambleOnMount?: boolean
}

export function GlitchText({ text, as: Tag = 'span', className, scrambleOnMount = true }: GlitchTextProps) {
  const { data } = usePortfolio()
  const { glitchIntervalSec, rgbSplitPx, glitchIntensity, hoverGlitchBurst } = data.glitch
  const { active, trigger, reduce } = useGlitchPulse(glitchIntervalSec)
  const [shown, setShown] = useState(text)
  const frame = useRef<number | null>(null)

  const scramble = useCallback(() => {
    if (reduce) return
    if (frame.current) cancelAnimationFrame(frame.current)
    const start = performance.now()
    const total = 520
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / total)
      const reveal = Math.floor(progress * text.length)
      setShown(
        text
          .split('')
          .map((ch, i) => (i < reveal || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      )
      if (progress < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }, [text, reduce])

  useEffect(() => {
    setShown(text)
    if (scrambleOnMount) scramble()
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current)
    }
  }, [text, scrambleOnMount, scramble])

  const split = active ? rgbSplitPx * (0.5 + glitchIntensity) : 0
  const onEnter = () => {
    if (!hoverGlitchBurst) return
    trigger()
    scramble()
  }

  return (
    <Tag className={cn('relative inline-block', className)} onMouseEnter={onEnter}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="relative">
        {shown}
      </span>
      {!reduce && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 text-crimson mix-blend-screen transition-transform duration-75"
            style={{ transform: `translate3d(${-split}px,0,0)`, opacity: active ? 0.85 : 0 }}
          >
            {shown}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 text-cyan mix-blend-screen transition-transform duration-75"
            style={{ transform: `translate3d(${split}px,0,0)`, opacity: active ? 0.7 : 0 }}
          >
            {shown}
          </span>
        </>
      )}
    </Tag>
  )
}

function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

export function GlitchFrame({ children, className }: { children: ReactNode; className?: string }) {
  const { data } = usePortfolio()
  const { glitchIntervalSec, sliceTearCount, glitchIntensity, hoverGlitchBurst } = data.glitch
  const { active, trigger, reduce } = useGlitchPulse(glitchIntervalSec * 1.4, 340)
  const [salt, setSalt] = useState(1)

  const burst = () => {
    if (!hoverGlitchBurst) return
    setSalt((s) => s + 1)
    trigger()
  }

  useEffect(() => {
    if (active) setSalt((s) => s + 1)
  }, [active])

  const slices = Array.from({ length: Math.max(0, Math.round(sliceTearCount)) }, (_, i) => {
    const top = seeded(i, salt) * 90
    const height = 2 + seeded(i + 7, salt) * 10
    const shift = (seeded(i + 3, salt) - 0.5) * 40 * glitchIntensity
    return { top, height, shift }
  })

  return (
    <div className={cn('relative isolate overflow-hidden', className)} onMouseEnter={burst}>
      {children}
      {!reduce && active && (
        <>
          {slices.map((s, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                clipPath: `inset(${s.top}% 0 ${Math.max(0, 100 - s.top - s.height)}% 0)`,
                transform: `translate3d(${s.shift}px,0,0)`,
              }}
            >
              {children}
            </div>
          ))}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-foreground mix-blend-difference"
            style={{ opacity: 0.6 * glitchIntensity }}
          />
        </>
      )}
    </div>
  )
}

export function RouteShutter({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const reduce = useReducedMotion()
  const bars = 6

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        className="relative"
        initial={reduce ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)', opacity: 0.4 }}
        animate={reduce ? { opacity: 1 } : { clipPath: 'inset(0 0 0% 0)', opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
      >
        {!reduce && (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 flex flex-col">
            {Array.from({ length: bars }, (_, i) => (
              <motion.div
                key={i}
                className="flex-1 origin-right bg-ink"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 0.45, delay: i * 0.04, ease: [0.76, 0, 0.24, 1] }}
                style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 2px, rgba(255,255,255,0.05) 2px 3px)' }}
              />
            ))}
          </div>
        )}
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

export function CursorReticle() {
  const { data } = usePortfolio()
  const reduce = useReducedMotion()
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const rx = useSpring(x, { stiffness: 600, damping: 40 })
  const ry = useSpring(y, { stiffness: 600, damping: 40 })
  const gx = useSpring(x, { stiffness: 90, damping: 18 })
  const gy = useSpring(y, { stiffness: 90, damping: 18 })
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const [fine, setFine] = useState(false)

  useEffect(() => {
    setFine(window.matchMedia('(pointer: fine)').matches)
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setCoords({ x: e.clientX, y: e.clientY })
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [x, y])

  if (!data.engine.cursorReticleEnabled || !fine || reduce) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60]">
      <motion.div className="absolute left-0 top-0" style={{ x: rx, y: ry }}>
        <div className="-translate-x-1/2 -translate-y-1/2 relative size-8">
          <span className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 bg-foreground" />
          <span className="absolute bottom-0 left-1/2 h-2 w-px -translate-x-1/2 bg-foreground" />
          <span className="absolute left-0 top-1/2 h-px w-2 -translate-y-1/2 bg-foreground" />
          <span className="absolute right-0 top-1/2 h-px w-2 -translate-y-1/2 bg-foreground" />
          <span className="absolute left-1/2 top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 bg-crimson" />
        </div>
        <span className="absolute left-5 top-3 whitespace-nowrap font-mono text-[10px] tracking-widest text-ash">
          {data.meta.cursorLabel} {String(Math.round(coords.x)).padStart(4, '0')}.{String(Math.round(coords.y)).padStart(4, '0')}
        </span>
      </motion.div>
      <motion.div className="absolute left-0 top-0" style={{ x: gx, y: gy }}>
        <span className="block size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/80" />
      </motion.div>
    </div>
  )
}
