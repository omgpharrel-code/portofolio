'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { usePortfolio } from './PortfolioProvider'

const STAR_PATH = 'M50 0 C53 38 62 47 100 50 C62 53 53 62 50 100 C47 62 38 53 0 50 C38 47 47 38 50 0 Z'

function rand(i: number, salt: number) {
  const x = Math.sin(i * 91.17 + salt * 13.73) * 10000
  return x - Math.floor(x)
}

function SmokeCanvas() {
  const { data } = usePortfolio()
  const { smokeOpacity, halftoneDensity, crossHatchOpacity, mirrorAxisEnabled } = data.engine
  const { fgBone } = data.tokens
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let raf = 0
    let last = 0
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const blobs = Array.from({ length: 7 }, (_, i) => ({
      bx: rand(i, 1),
      by: rand(i, 2) * 0.5,
      r: 0.14 + rand(i, 3) * 0.2,
      sx: 0.02 + rand(i, 4) * 0.05,
      sy: 0.015 + rand(i, 5) * 0.04,
      phase: rand(i, 6) * Math.PI * 2,
    }))

    const cell = Math.max(4, Math.round(halftoneDensity))

    const draw = (time: number) => {
      const t = time / 1000
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = fgBone
      ctx.globalAlpha = smokeOpacity
      ctx.beginPath()
      const half = h / 2
      for (let y = cell / 2; y < h; y += cell) {
        const ny = mirrorAxisEnabled ? Math.abs(y - half) / h : y / h - 0.25
        for (let x = cell / 2; x < w; x += cell) {
          const nx = x / w
          let v = 0
          for (const b of blobs) {
            const cx = b.bx + Math.sin(t * b.sx + b.phase) * 0.25
            const cy = b.by + Math.cos(t * b.sy + b.phase) * 0.12
            const dx = (nx - cx) * (w / h)
            const dy = ny - cy
            v += Math.exp(-(dx * dx + dy * dy) / (b.r * b.r))
          }
          v = Math.min(1, v * 0.55) - 0.18
          if (v <= 0.02) continue
          const q = Math.round(v * 5) / 5
          const radius = (cell / 2) * q
          if (radius < 0.4) continue
          ctx.moveTo(x + radius, y)
          ctx.arc(x, y, radius, 0, Math.PI * 2)
        }
      }
      ctx.fill()

      if (crossHatchOpacity > 0) {
        ctx.globalAlpha = crossHatchOpacity
        ctx.strokeStyle = fgBone
        ctx.lineWidth = 1
        for (let band = 0; band < 3; band++) {
          const bandY = ((t * 18 + band * h * 0.37) % (h + 200)) - 100
          const bandH = 40 + band * 24
          ctx.save()
          ctx.beginPath()
          ctx.rect(0, bandY, w, bandH)
          ctx.clip()
          ctx.beginPath()
          for (let i = -h; i < w; i += 7) {
            ctx.moveTo(i, bandY)
            ctx.lineTo(i + bandH, bandY + bandH)
            ctx.moveTo(i + bandH, bandY)
            ctx.lineTo(i, bandY + bandH)
          }
          ctx.stroke()
          ctx.restore()
        }
      }
      ctx.globalAlpha = 1
    }

    const loop = (time: number) => {
      if (time - last > 42) {
        last = time
        draw(time)
      }
      raf = requestAnimationFrame(loop)
    }

    if (reduce) draw(0)
    else raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [smokeOpacity, halftoneDensity, crossHatchOpacity, mirrorAxisEnabled, fgBone, reduce])

  return <canvas ref={ref} className="absolute inset-0" />
}

function StarLayer({
  stars,
  depth,
  mx,
  my,
  rotationSpeed,
}: {
  stars: { x: number; y: number; size: number; crimson: boolean; dir: number }[]
  depth: number
  mx: MotionValue<number>
  my: MotionValue<number>
  rotationSpeed: number
}) {
  const x = useTransform(mx, (v) => Math.max(-40, Math.min(40, -v * depth * 40)))
  const y = useTransform(my, (v) => Math.max(-40, Math.min(40, -v * depth * 40)))
  return (
    <motion.div className="absolute inset-0" style={{ x, y }}>
      {stars.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 100 100"
          className="absolute"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            color: s.crimson ? 'var(--accent-crimson)' : 'var(--fg-bone)',
            opacity: s.crimson ? 0.9 : 0.75,
            animationName: rotationSpeed > 0 ? 'star-spin' : undefined,
            animationDuration: `${40 / Math.max(rotationSpeed, 0.01)}s`,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
            animationDirection: s.dir < 0 ? 'reverse' : 'normal',
          }}
        >
          <path d={STAR_PATH} fill="currentColor" />
        </svg>
      ))}
    </motion.div>
  )
}

export function BackgroundEngine() {
  const { data } = usePortfolio()
  const { starSpikeCount, starRotationSpeed, mirrorAxisEnabled, scanlineOpacity, grainOpacity } = data.engine
  const reduce = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 20 })
  const my = useSpring(rawY, { stiffness: 60, damping: 20 })

  useEffect(() => {
    if (reduce) return
    const onMove = (e: PointerEvent) => {
      rawX.set(e.clientX / window.innerWidth - 0.5)
      rawY.set(e.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [rawX, rawY, reduce])

  const layers = useMemo(() => {
    const count = Math.max(0, Math.round(starSpikeCount))
    const all = Array.from({ length: count }, (_, i) => ({
      x: rand(i, 11) * 96,
      y: rand(i, 12) * 94,
      size: 14 + rand(i, 13) * 46,
      crimson: i === 2,
      dir: rand(i, 14) > 0.5 ? 1 : -1,
      layer: i % 3,
    }))
    return [0, 1, 2].map((l) => all.filter((s) => s.layer === l))
  }, [starSpikeCount])

  const ticks = useMemo(() => Array.from({ length: 24 }, (_, i) => i), [])
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <SmokeCanvas />
      {mounted && layers.map((stars, i) => (
        <StarLayer key={i} stars={stars} depth={(i + 1) * 0.35} mx={mx} my={my} rotationSpeed={reduce ? 0 : starRotationSpeed} />
      ))}

      {mirrorAxisEnabled && (
        <div className="absolute inset-x-0 top-1/2">
          <div className="h-px w-full" style={{ backgroundImage: 'repeating-linear-gradient(90deg, var(--fg-ash) 0 6px, transparent 6px 14px)', opacity: 0.35 }} />
          <div className="flex justify-between px-4 pt-1 font-mono text-[9px] tracking-widest text-ash/60" style={{ animation: reduce ? undefined : 'tick-drift 30s linear infinite' }}>
            {ticks.map((t) => (
              <span key={t}>{(t * 15).toString().padStart(3, '0')}</span>
            ))}
          </div>
        </div>
      )}

      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at 50% 40%, transparent 0%, color-mix(in oklab, var(--bg-void) 70%, transparent) 70%, var(--bg-void) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          opacity: scanlineOpacity,
          backgroundImage: 'repeating-linear-gradient(0deg, var(--fg-bone) 0 1px, transparent 1px 3px)',
        }}
      />
      <div
        className="grain absolute -inset-[50%]"
        style={{ opacity: grainOpacity, animation: reduce ? undefined : 'grain-shift 0.6s steps(4) infinite' }}
      />
    </div>
  )
}
