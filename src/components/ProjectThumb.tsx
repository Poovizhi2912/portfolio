import { useId } from 'react'
import type { Project } from '../config/site'

/** Lightweight generated illustrations, used until a real thumbnail path is set in config/site.ts. */
export function ProjectThumb({ project }: { project: Project }) {
  const uid = useId().replace(/:/g, '')
  if (project.image) return <img src={project.image} alt="" loading="lazy" decoding="async" />
  const g = (n: string) => `${n}${uid}`
  return (
    <svg viewBox="0 0 164 95" preserveAspectRatio="xMidYMid slice" aria-hidden focusable={false}>
      {project.art === 'house' && (
        <>
          <defs>
            <linearGradient id={g('s')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#bfe0f2" />
              <stop offset="1" stopColor="#f4e6d0" />
            </linearGradient>
          </defs>
          <rect width="164" height="95" fill={`url(#${g('s')})`} />
          <circle cx="18" cy="30" r="22" fill="#3f6b45" opacity=".85" />
          <circle cx="150" cy="26" r="26" fill="#355d3d" opacity=".9" />
          <rect x="24" y="44" width="116" height="38" fill="#3a3f46" />
          <rect x="44" y="30" width="78" height="18" fill="#cdd1d6" />
          {[30, 52, 74, 96, 118].map((x) => <rect key={x} x={x} y="52" width="14" height="22" fill="#ffd28a" />)}
          {[52, 72, 92].map((x) => <rect key={x} x={x} y="34" width="14" height="10" fill="#ffe6b0" />)}
          <rect y="82" width="164" height="13" fill="#6d5a45" />
        </>
      )}
      {project.art === 'aqua' && (
        <>
          <defs>
            <linearGradient id={g('w')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5fd3d0" />
              <stop offset=".6" stopColor="#0e7a97" />
              <stop offset="1" stopColor="#0a3f55" />
            </linearGradient>
          </defs>
          <rect width="164" height="95" fill={`url(#${g('w')})`} />
          <path d="M60 0 90 0 130 95 40 95Z" fill="#fff" opacity=".1" />
          <path d="M0 95V70q20-18 45-4t50 4q30 6 69-6v31Z" fill="#2b4a3a" />
          {[22, 38, 118, 136].map((x, i) => (
            <path key={x} d={`M${x} 90 q${i % 2 ? 6 : -6} -22 0 -40`} stroke="#6fcf7f" strokeWidth="3" fill="none" strokeLinecap="round" />
          ))}
          <ellipse cx="86" cy="62" rx="9" ry="4" fill="#ff9a62" />
          <path d="m95 62 7-4v8Z" fill="#ff9a62" />
        </>
      )}
      {project.art === 'fire' && (
        <>
          <defs>
            <radialGradient id={g('f')} cx=".6" cy=".75" r=".7">
              <stop offset="0" stopColor="#ff7a2f" />
              <stop offset=".5" stopColor="#7a2e22" />
              <stop offset="1" stopColor="#2a2227" />
            </radialGradient>
          </defs>
          <rect width="164" height="95" fill={`url(#${g('f')})`} />
          <rect x="12" y="14" width="40" height="30" fill="#8ea0ad" opacity=".35" />
          <rect x="60" y="10" width="40" height="34" fill="#8ea0ad" opacity=".25" />
          <path d="M104 82c-12-6-10-18-2-26 2 6 6 8 8 6 0-8 4-14 8-18 2 14 12 18 8 38Z" fill="#ffb347" />
          <path d="M108 82c-6-4-4-12 1-16 1 4 4 5 5 3 3 4 4 9 2 13Z" fill="#fff2b3" />
          <rect y="84" width="164" height="11" fill="#2a1a17" />
        </>
      )}
      {project.art === 'rack' && (
        <>
          <defs>
            <linearGradient id={g('r')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e9f2f7" />
              <stop offset="1" stopColor="#bcd3e0" />
            </linearGradient>
          </defs>
          <rect width="164" height="95" fill={`url(#${g('r')})`} />
          {[56, 106].map((x) => <rect key={x} x={x} y="10" width="3.5" height="78" fill="#2d2f33" />)}
          {[22, 40, 58, 76].map((y) => <rect key={y} x="54" y={y} width="56" height="6" rx="1" fill="#a45a2c" />)}
          <ellipse cx="82" cy="90" rx="34" ry="3.5" fill="#000" opacity=".12" />
        </>
      )}
      {project.art === 'arch' && (
        <>
          <defs>
            <linearGradient id={g('a')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#cfe1ee" />
              <stop offset="1" stopColor="#e8eef2" />
            </linearGradient>
            <linearGradient id={g('b')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#d9c3a3" />
              <stop offset="1" stopColor="#8a6f52" />
            </linearGradient>
          </defs>
          <rect width="164" height="95" fill={`url(#${g('a')})`} />
          <path d="M0 12C46 6 104 34 164 78V95H0Z" fill={`url(#${g('b')})`} />
          <path d="M0 12C46 6 104 34 164 78" stroke="#fff" strokeOpacity=".5" fill="none" />
        </>
      )}
    </svg>
  )
}
