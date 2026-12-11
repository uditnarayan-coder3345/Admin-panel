import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'

/**
 * BlurText — reveals a heading word by word, each one settling out of a blur.
 * Mirrors the React Bits <BlurText /> behaviour without a motion dependency.
 */
export interface BlurTextProps {
  text: string
  className?: string
  /** Milliseconds between words. */
  delay?: number
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
}

export function BlurText({ text, className, delay = 70, as: Tag = 'span' }: BlurTextProps) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return
    }
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const words = text.split(' ')

  return (
    <Tag ref={ref as React.Ref<never>} className={cn('inline-block', className)}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="inline-block">
          <span
            className={cn(
              'inline-block will-change-[transform,opacity,filter]',
              visible ? 'animate-blur-in' : 'opacity-0',
            )}
            style={{ animationDelay: `${index * delay}ms` }}
          >
            {word}
          </span>
          {index < words.length - 1 && <span aria-hidden="true">&nbsp;</span>}
        </span>
      ))}
    </Tag>
  )
}
