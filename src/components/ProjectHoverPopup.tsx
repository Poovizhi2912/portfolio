import { useState, type ReactNode } from 'react'
import { projects } from '../config/site'
import { ShowcaseCard } from './ShowcaseCard'

export type ProjectHoverApi = {
  activeId: string | null
  onEnter: (id: string) => void
  isActive: (id: string) => boolean
}

export function ProjectHoverPopup({
  className,
  onBack,
  children,
}: {
  className?: string
  onBack?: () => void
  children: (api: ProjectHoverApi) => ReactNode
}) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const activeIndex = activeId ? Math.max(0, projects.findIndex((p) => p.id === activeId)) : -1
  const active = activeIndex >= 0 ? projects[activeIndex] : undefined

  return (
    <div className={className} onMouseLeave={() => setActiveId(null)}>
      {children({
        activeId,
        onEnter: setActiveId,
        isActive: (id) => id === activeId,
      })}
      {active && (
        <ShowcaseCard
          project={active}
          index={activeIndex}
          total={projects.length}
          onBack={onBack}
        />
      )}
    </div>
  )
}