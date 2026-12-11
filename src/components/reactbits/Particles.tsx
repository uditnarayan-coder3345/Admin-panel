import { useEffect, useRef } from 'react'
import { cn } from '../../lib/utils'

/**
 * Particles — slow drifting motes, in the spirit of the React Bits background
 * components but drawn with canvas 2D and no extra dependency.
 */
export interface ParticlesProps {
  className?: string
  /** Motes per 100k px² of surface. */
  density?: number
  color?: string
  speed?: number
  opacity?: number
}

interface Mote {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  phase: number
  twinkle: number
}

export function Particles({
  className,
  density = 5,
  color = '#F5C351',
  speed = 1,
  opacity = 0.7,
}: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let motes: Mote[] = []
    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let raf = 0

    const seed = () => {
      const count = Math.min(160, Math.max(18, Math.round(((width * height) / 100_000) * density)))
      motes = Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2
        const drift = 0.08 + Math.random() * 0.22
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * drift,
          vy: Math.sin(angle) * drift - 0.06,
          radius: 0.6 + Math.random() * 1.5,
          phase: Math.random() * Math.PI * 2,
          twinkle: 0.25 + Math.random() * 0.75,
        }
      })
    }

    const paint = (elapsed: number) => {
      ctx.clearRect(0, 0, width, height)
      const t = elapsed / 1000
      for (const mote of motes) {
        const alpha = mote.twinkle * (0.45 + 0.55 * Math.sin(t * 0.9 + mote.phase))
        ctx.beginPath()
        ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const step = (dt: number) => {
      for (const mote of motes) {
        mote.x += mote.vx * dt * 0.06 * speed
        mote.y += mote.vy * dt * 0.06 * speed
        if (mote.x < -6) mote.x = width + 6
        if (mote.x > width + 6) mote.x = -6
        if (mote.y < -6) mote.y = height + 6
        if (mote.y > height + 6) mote.y = -6
      }
    }

    const loop = (now: number) => {
      const dt = last ? Math.min(now - last, 48) : 16
      last = now
      frame += dt
      step(dt)
      paint(frame)
      raf = window.requestAnimationFrame(loop)
    }

    const start = () => {
      if (reduceMotion.matches) {
        paint(0)
        return
      }
      last = 0
      raf = window.requestAnimationFrame(loop)
    }

    const stop = () => {
      window.cancelAnimationFrame(raf)
      raf = 0
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
      if (reduceMotion.matches) paint(0)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const onVisibility = () => (document.hidden ? stop() : start())
    const onMotionChange = () => {
      stop()
      start()
    }

    start()
    document.addEventListener('visibilitychange', onVisibility)
    reduceMotion.addEventListener('change', onMotionChange)

    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      reduceMotion.removeEventListener('change', onMotionChange)
    }
  }, [color, density, speed])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none h-full w-full', className)}
      style={{ opacity }}
    />
  )
}
