import { closeShowcase } from '../lib/viewMode'
import type { ComponentProps } from 'react'
import { ShowcaseCard } from './ShowcaseCard'

type Props = Omit<ComponentProps<typeof ShowcaseCard>, 'onBack'>

/** @deprecated Use ShowcaseCard */
export function ProjectDetailCard(props: Props) {
  return <ShowcaseCard {...props} onBack={closeShowcase} />
}