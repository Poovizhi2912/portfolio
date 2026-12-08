import type { CSSProperties } from 'react'
import { ReactIcon } from './Icons'

/** Floating glass badges around the 3D stage. */
export function StageOrbits() {
  return (
    <div className="stageOrbits" aria-hidden>
      <div className="orbitPill orbitPill--status" style={{ '--orbit-d': '0ms' } as CSSProperties}>
        <span className="statusDot" />
        Available for work
      </div>
      <div className="orbitTile orbitTile--react" style={{ '--orbit-d': '200ms' } as CSSProperties}>
        <ReactIcon width={26} height={26} />
      </div>
    </div>
  )
}