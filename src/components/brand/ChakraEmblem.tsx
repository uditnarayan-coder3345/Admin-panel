import { cn } from '../../lib/utils'

const SPOKES = 24
const PETALS = 8

export function ChakraEmblem({
  className,
  spinning = false,
  glow = true,
}: {
  className?: string
  spinning?: boolean
  glow?: boolean
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn('select-none', className)}
      role="img"
      aria-label="Sudershan chakra emblem"
    >
      <defs>
        <linearGradient id="chakra-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F7DF9E" />
          <stop offset="55%" stopColor="#F5C351" />
          <stop offset="100%" stopColor="#C98F14" />
        </linearGradient>
        <radialGradient id="chakra-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5C351" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#F5C351" stopOpacity="0" />
        </radialGradient>
      </defs>

      {glow && <circle cx="50" cy="50" r="50" fill="url(#chakra-glow)" />}

      <g stroke="url(#chakra-gold)" fill="none">
        <circle cx="50" cy="50" r="46" strokeWidth="0.6" opacity="0.35" />
        <circle cx="50" cy="50" r="38" strokeWidth="1.4" opacity="0.9" />
        <circle cx="50" cy="50" r="30" strokeWidth="0.6" opacity="0.4" />

        <g className={spinning ? 'origin-center animate-chakra-spin' : undefined}>
          {Array.from({ length: SPOKES }).map((_, i) => {
            const angle = (i / SPOKES) * 360
            return (
              <line
                key={`spoke-${i}`}
                x1="50"
                y1="14"
                x2="50"
                y2="22"
                strokeWidth="1.3"
                strokeLinecap="round"
                opacity={i % 2 === 0 ? 0.95 : 0.45}
                transform={`rotate(${angle} 50 50)`}
              />
            )
          })}
          {Array.from({ length: SPOKES }).map((_, i) => {
            const angle = ((i + 0.5) / SPOKES) * 360
            return (
              <line
                key={`tick-${i}`}
                x1="50"
                y1="37"
                x2="50"
                y2="41"
                strokeWidth="0.9"
                opacity="0.35"
                transform={`rotate(${angle} 50 50)`}
              />
            )
          })}
        </g>

        {Array.from({ length: PETALS }).map((_, i) => {
          const angle = (i / PETALS) * 360
          return (
            <path
              key={`petal-${i}`}
              d="M50 27 C56 33, 56 41, 50 47 C44 41, 44 33, 50 27 Z"
              strokeWidth="1.1"
              opacity="0.75"
              transform={`rotate(${angle} 50 50)`}
            />
          )
        })}
      </g>

      <circle cx="50" cy="50" r="7" fill="url(#chakra-gold)" />
      <circle cx="50" cy="50" r="2.4" fill="#060508" />
    </svg>
  )
}
