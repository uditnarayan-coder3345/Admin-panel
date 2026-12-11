import { useEffect, useRef } from 'react'
import { cn } from '../../lib/utils'

/**
 * Aurora — a soft, drifting light field. A lightweight canvas 2D take on the
 * React Bits <Aurora /> component so the console ships no WebGL dependency.
 */
export interface AuroraProps {
  className?: string
  colors?: string[]
  /** Relative drift speed. 1 is the reference pace. */
  speed?: number
  /** How far the blobs wander from the centre, 0 to 1. */
  amplitude?: number
  opacity?: number
}

const DEFAULT_COLORS = ['#F5C351', '#9F6BFF', '#2BD4A8']

function toRgba(hex: string, alpha: number) {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value
  const int = Number.parseInt(full, 16)
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function Aurora({
  className,
  colors = DEFAULT_COLORS,
  speed = 1,
  amplitude = 0.35,
  opacity = 0.55,
}: AuroraProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const blobs = colors.map((color, index) => ({
      color,
      phase: (index / Math.max(colors.length, 1)) * Math.PI * 2,
      radius: 0.5 + (index % 3) * 0.13,
      drift: 0.1 + index * 0.035,
    }))

    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let raf = 0

    const paint = (elapsed: number) => {
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'
      const t = (elapsed / 1000) * speed
      const min = Math.min(width, height)

      for (const blob of blobs) {
        const x = width * (0.5 + Math.sin(t * blob.drift + blob.phase) * amplitude * 0.9)
        const y = height * (0.5 + Math.cos(t * blob.drift * 0.72 + blob.phase * 1.3) * amplitude * 0.7)
        const radius = min * blob.radius
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
        gradient.addColorStop(0, toRgba(blob.color, 0.5))
        gradient.addColorStop(0.45, toRgba(blob.color, 0.16))
        gradient.addColorStop(1, toRgba(blob.color, 0))
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    const loop = (now: number) => {
      const delta = last ? now - last : 16
      last = now
      frame += Math.min(delta, 48)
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
      if (reduceMotion.matches) paint(0)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const onVisibility = () => {
      document.hidden ? stop() : start()
    }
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
  }, [colors, speed, amplitude])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none h-full w-full blur-3xl', className)}
      style={{ opacity }}
    />
  )
}
