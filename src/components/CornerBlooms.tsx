/** Soft out-of-focus flowers in the bottom corners. Pure CSS/SVG: static and essentially free. */
function Bloom({ className }: { className: string }) {
  return (
    <svg className={`bloom ${className}`} viewBox="-100 -100 200 200" aria-hidden focusable={false}>
      <g>
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse key={i} rx="34" ry="68" cy="-54" transform={`rotate(${i * 40})`} fill="var(--bloom-petal)" opacity={i % 2 ? 0.92 : 1} />
        ))}
        <circle r="20" fill="var(--bloom-core)" />
      </g>
    </svg>
  )
}

export function CornerBlooms() {
  return (
    <div className="blooms" aria-hidden>
      <Bloom className="b1" />
      <Bloom className="b2" />
      <Bloom className="b3" />
      <Bloom className="b4" />
      <Bloom className="b5" />
    </div>
  )
}
