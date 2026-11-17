import { cycleMotion, useMotion, type MotionLevel } from '../lib/motion'
import { WindIcon } from './Icons'

const LABEL: Record<MotionLevel, string> = { full: 'Full', calm: 'Calm', still: 'Still' }
const NEXT: Record<MotionLevel, MotionLevel> = { full: 'calm', calm: 'still', still: 'full' }
const HELP: Record<MotionLevel, string> = {
  full: 'all effects including the petal-tornado theme change',
  calm: 'gentle ambient motion and interactions, no tornado',
  still: 'nothing moves on its own',
}

/** Lets the visitor choose how much moves. The OS "reduce motion" setting only picks the default. */
export function MotionControl() {
  const level = useMotion()
  return (
    <button
      type="button"
      className="motionToggle"
      data-level={level}
      aria-label={`Motion: ${LABEL[level]} (${HELP[level]}). Switch to ${LABEL[NEXT[level]]}`}
      title={`Motion: ${LABEL[level]} — ${HELP[level]}`}
      onClick={cycleMotion}
    >
      <WindIcon width={18} height={18} />
      <span>{LABEL[level]}</span>
    </button>
  )
}
