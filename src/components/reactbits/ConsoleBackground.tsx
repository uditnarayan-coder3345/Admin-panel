import { Aurora } from './Aurora'
import { Particles } from './Particles'

/**
 * ConsoleBackground — the single decorative layer behind the whole console:
 * a drifting aurora, slow gold motes and a static grid. Purely presentational
 * (aria-hidden), sits below every screen at z-0.
 */
export function ConsoleBackground({ intensity = 1 }: { intensity?: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.028) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(120% 90% at 50% 0%, #000 20%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(120% 90% at 50% 0%, #000 20%, transparent 75%)',
        }}
      />
      <div className="absolute -inset-x-1/4 -top-1/3 h-[85vh]" style={{ opacity: 0.85 * intensity }}>
        <Aurora speed={0.7} amplitude={0.3} opacity={0.6} />
      </div>
      <div className="absolute inset-0" style={{ opacity: 0.65 * intensity }}>
        <Particles density={4} color="#F5C351" speed={0.7} opacity={0.55} />
      </div>
    </div>
  )
}
