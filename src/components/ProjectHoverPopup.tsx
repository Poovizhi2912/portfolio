import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { hoverCardPosition } from '../lib/hoverCardPosition'
import { projects } from '../config/site'
import { ShowcaseCard } from './ShowcaseCard'

export type ProjectHoverApi = {
  activeId: string | null
  onEnter: (id: string, anchor: HTMLElement) => void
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
  const anchorRef = useRef<HTMLElement | null>(null)
  const cardRef = useRef<HTMLElement | null>(null)
  const [cardPos, setCardPos] = useState<CSSProperties>({})
  const activeIndex = activeId ? Math.max(0, projects.findIndex((p) => p.id === activeId)) : -1
  const active = activeIndex >= 0 ? projects[activeIndex] : undefined

  const measure = useCallback(() => {
    const anchor = anchorRef.current
    const card = cardRef.current
    if (!anchor || !card) return
    const { left, top } = hoverCardPosition(
      anchor.getBoundingClientRect(),
      card.offsetWidth,
      card.offsetHeight,
    )
    setCardPos({ left, top })
  }, [])

  const onEnter = useCallback((id: string, anchor: HTMLElement) => {
    anchorRef.current = anchor
    setActiveId(id)
  }, [])

  const clear = useCallback(() => {
    anchorRef.current = null
    setActiveId(null)
    setCardPos({})
  }, [])

  useLayoutEffect(() => {
    if (!active) return
    measure()
    requestAnimationFrame(measure)
    const onScrollOrResize = () => measure()
    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    return () => {
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
    }
  }, [active, activeId, measure])

  const onWrapLeave = (e: MouseEvent<HTMLDivElement>) => {
    const next = e.relatedTarget
    if (next instanceof Node && e.currentTarget.contains(next)) return
    clear()
  }

  return (
    <div className={className} onMouseLeave={onWrapLeave}>
      {children({
        activeId,
        onEnter,
        isActive: (id) => id === activeId,
      })}
      {active && (
        <ShowcaseCard
          ref={cardRef}
          className="detailCard--anchored"
          style={cardPos}
          project={active}
          index={activeIndex}
          total={projects.length}
          onBack={onBack}
          onMouseEnter={measure}
        />
      )}
    </div>
  )
}