import type { Metadata } from 'next'
import { ProjectsView } from '@/components/portfolio/views/ProjectsView'

export const metadata: Metadata = { title: 'Projects — NOX ARDIAN' }

export default function Page() {
  return <ProjectsView />
}
