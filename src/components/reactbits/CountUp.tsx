import { useEffect, useRef, useState } from 'react'

/**
 * CountUp — animates a number from zero once it scrolls into view.
 * Same idea as the React Bits <CountUp /> component, no animation library.
 */
export interface CountUpProps {
  value: number
  duration?: number
  decimals?: number
  prefix?: string
  suffix?: string
  className?: string
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export function CountUp({
  value,
  duration = 1100,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value)
      return
    }

    let raf = 0
    let start = 0
    let running = false

    const tick = (now: number) => {
      if (!start) start = now
      const progress = Math.min((now - start) / duration, 1)
      setDisplay(value * easeOut(progress))
      if (progress < 1) raf = window.requestAnimationFrame(tick)
    }

    const run = () => {
      if (running) return
      running = true
      raf = window.requestAnimationFrame(tick)
    }

    if (typeof IntersectionObserver === 'undefined') {
      run()
      return () => window.cancelAnimationFrame(raf)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          run()
          observer.disconnect()
        }
      },
      { threshold: 0.4 },
    )
    observer.observe(node)

    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(raf)
    }
  }, [value, duration])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  )
}
