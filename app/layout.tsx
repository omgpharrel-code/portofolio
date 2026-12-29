import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Cinzel, JetBrains_Mono, Space_Grotesk, Syne } from 'next/font/google'
import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import './globals.css'

const syne = Syne({ subsets: ['latin'], variable: '--font-syne', weight: ['500', '700', '800'] })
const cinzel = Cinzel({ subsets: ['latin'], variable: '--font-cinzel', weight: ['500', '700', '900'] })
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-space', weight: ['500', '700'] })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-active' })

export const metadata: Metadata = {
  title: 'NOX ARDIAN — Experimental Portfolio',
  description:
    'Experimental goth × tech portfolio of a UI/UX designer, web/app developer, and network engineer. Biodata, skills, projects, and contact.',
  generator: 'v0.app',
  openGraph: {
    title: 'NOX ARDIAN — Experimental Portfolio',
    description: 'UI/UX design, web/app development, and network engineering — transmitted from the void.',
    type: 'website',
    images: ['/images/portrait.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NOX ARDIAN — Experimental Portfolio',
    description: 'UI/UX design, web/app development, and network engineering — transmitted from the void.',
    images: ['/images/portrait.png'],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#050506',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" data-font="syne" className={`${syne.variable} ${cinzel.variable} ${space.variable} ${mono.variable} bg-background`}>
      <body className="font-mono antialiased">
        <PortfolioShell>{children}</PortfolioShell>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
