/**
 * Everything personal / editable lives here. Override links with .env.local (see .env.example).
 * Placeholders below are generic on purpose — replace them with your real profile URLs.
 */
const env = import.meta.env

export interface Project {
  id: string
  title: string
  description: string
  /** External destination. When omitted the card scrolls to its entry in the showcase section. */
  url?: string
  /** Optional thumbnail image (path under /public or absolute URL). A generated illustration is used otherwise. */
  image?: string
  /** Key of the generated illustration used when no image is set. */
  art: 'house' | 'aqua' | 'fire' | 'rack' | 'arch'
  subtitle?: string
  tags?: string[]
  features?: string[]
  repoUrl?: string
}

export const site = {
  name: 'Poovizhi',
  brand: 'Poovizhi',
  tagline: "Let's build something beautiful",
  intro:
    "I'm Poovizhi, a React developer who loves turning ideas into elegant, interactive and meaningful digital experiences. I enjoy working on creative interfaces, 3D on the web and tools that solve real problems.",
  skills: [
    { icon: 'code', title: 'Frontend Development', detail: 'React, TypeScript, Tailwind' },
    { icon: 'cube', title: '3D & Interactive Web', detail: 'Three.js, React Three Fiber' },
    { icon: 'palette', title: 'Product Thinking', detail: 'Design, Build, Iterate' },
  ] as const,
  contact: {
    email: (env.VITE_CONTACT_EMAIL as string | undefined) || 'poovizhirajakumaran99@gmail.com',
    subject: 'Hello Poovizhi',
  },
  socials: {
    github: (env.VITE_GITHUB_URL as string | undefined) || 'https://github.com/Poovizhi2912',
    linkedin: (env.VITE_LINKEDIN_URL as string | undefined) || 'https://www.linkedin.com/feed/',
    profile: (env.VITE_PROFILE_URL as string | undefined) || 'https://dribbble.com/',
  },
  /** Set to an external URL to make "VIEW ALL PROJECTS" leave the page; otherwise it opens the in-page showcase. */
  allProjectsUrl: undefined as string | undefined,
} as const

export const projects: Project[] = [
  {
    id: 'pinky-ponky',
    title: 'Pinky-Ponky',
    subtitle: 'Real-time chat experience',
    description: 'Real time chat application',
    art: 'house',
    url: 'https://pinky-ponky.vercel.app/',
    image: './Chat Application.jpg',
    tags: ['React', 'Firebase', 'Tailwind'],
    features: [
      'Live messaging with presence indicators',
      'Responsive layout for mobile and desktop',
      'Smooth transitions between chat rooms',
    ],
    repoUrl: 'https://github.com/Poovizhi2912',
  },
  {
    id: 'greenshop',
    title: 'GreenShop',
    subtitle: 'Online plant marketplace',
    description: 'Online plant store',
    art: 'house',
    url: 'https://pinky-ponky.vercel.app/',
    image: './Plants application.jpg',
    tags: ['React', 'TypeScript', 'CSS'],
    features: [
      'Browse and filter plant catalog',
      'Cart and checkout flow',
      'Accessible product detail pages',
    ],
  },
  {
    id: 'bim-components',
    title: 'BIM Components',
    subtitle: 'Reusable UI component library',
    description: 'Component Library',
    art: 'arch',
    tags: ['React', 'Storybook', 'Three.js'],
    features: [
      'Documented building-blocks for BIM apps',
      'Themeable tokens and layout primitives',
      'Ready for 3D viewport integrations',
    ],
  },
]

export const credits = [
  { label: 'Character: "Rena flower bouquet dress" by Sam Naot / Wandering Note Project (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/rena-flower-bouquet-dress-515f059ab68340b0b43c44c49403b152' },
  { label: 'Bouquet: "Flower Bouquet" on Sketchfab (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/flower-bouquet-48e92013548247a9ad486dc13110c9b4' },
]
