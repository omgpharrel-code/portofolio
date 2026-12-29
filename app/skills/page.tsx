import type { Metadata } from 'next'
import { SkillsView } from '@/components/portfolio/views/SkillsView'

export const metadata: Metadata = { title: 'Keahlian — NOX ARDIAN' }

export default function Page() {
  return <SkillsView />
}
