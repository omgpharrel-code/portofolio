'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { BackgroundEngine } from './BackgroundEngine'
import { CursorReticle, RouteShutter } from './GlitchPrimitives'
import { GlitchToast, RouteDock, TopHud } from './Hud'
import { InspectorDrawer } from './InspectorDrawer'
import { Editable } from './Editable'
import { PortfolioProvider, usePortfolio } from './PortfolioProvider'

function ShellFrame({ children }: { children: ReactNode }) {
  const { data, update } = usePortfolio()
  const dock = data.geometry.dock
  return (
    <>
      <BackgroundEngine />
      <TopHud />
      <RouteDock />
      <main className={cn('relative min-h-dvh px-4 pb-28 md:px-10', dock === 'top' ? 'pt-28' : 'pt-20')}>
        <RouteShutter>{children}</RouteShutter>
      </main>
      <footer className="pointer-events-auto relative px-4 pb-20 font-mono text-[10px] tracking-widest text-ash md:px-10">
        <Editable value={data.meta.footnote} label="footnote" onCommit={(v) => update((d) => void (d.meta.footnote = v))} />
      </footer>
      <InspectorDrawer />
      <GlitchToast />
      <CursorReticle />
    </>
  )
}

export function PortfolioShell({ children }: { children: ReactNode }) {
  return (
    <PortfolioProvider>
      <ShellFrame>{children}</ShellFrame>
    </PortfolioProvider>
  )
}
