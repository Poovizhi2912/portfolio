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
  /** Set to an external URL to make "VIEW ALL PROJECTS" leave the page; otherwise it scrolls to #showcase. */
  allProjectsUrl: undefined as string | undefined,
} as const

export const projects: Project[] = [
  { id: 'pinky-ponky', title: 'Pinky-Ponky', description: 'Real time chat application', art: 'house',url:"https://pinky-ponky.vercel.app/" },
  { id: 'aqua-scaping', title: 'Aqua Scaping App', description: 'Interactive Web App', art: 'aqua' },
  { id: 'fire-safety', title: 'Fire Safety Simulator', description: '3D Simulation Tool', art: 'fire' },
  { id: 'rack-configurator', title: 'Rack Configurator', description: 'Product Configurator', art: 'rack' },
  { id: 'bim-components', title: 'BIM Components', description: 'Component Library', art: 'arch' },
]

export const credits = [
  { label: 'Character: "Rena flower bouquet dress" by Sam Naot / Wandering Note Project (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/rena-flower-bouquet-dress-515f059ab68340b0b43c44c49403b152' },
  { label: 'Bouquet: "Flower Bouquet" on Sketchfab (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/flower-bouquet-48e92013548247a9ad486dc13110c9b4' },
]
