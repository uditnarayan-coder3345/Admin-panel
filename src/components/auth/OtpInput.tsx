import { useEffect, useRef } from 'react'
import { cn } from '../../lib/utils'

export interface OtpInputProps {
  value: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
  length?: number
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  label?: string
}

/**
 * A six-box one-time-code field: contiguous entry, paste, arrow keys and
 * backspace that walks backwards, plus a single onComplete when it fills.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  invalid = false,
  autoFocus = false,
  label = 'One-time code',
}: OtpInputProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([])
  const filled = useRef('')

  const chars = Array.from({ length }, (_, index) => value[index] ?? '')

  useEffect(() => {
    if (autoFocus) inputs.current[0]?.focus()
  }, [autoFocus])

  useEffect(() => {
    if (value.length === length && value !== filled.current) {
      filled.current = value
      onComplete?.(value)
    }
    if (value.length < length) filled.current = ''
  }, [value, length, onComplete])

  const focusAt = (index: number) => {
    const target = Math.max(0, Math.min(length - 1, index))
    inputs.current[target]?.focus()
  }

  const put = (index: number, digits: string) => {
    const next = chars.slice()
    digits.split('').forEach((digit, offset) => {
      if (index + offset < length) next[index + offset] = digit
    })
    onChange(next.join('').replace(/\s/g, ''))
  }

  const handleChange = (index: number) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const digits = event.target.value.replace(/\D/g, '')
    if (!digits) {
      put(index, '')
      return
    }
    put(index, digits.slice(0, length - index))
    focusAt(index + digits.length)
  }

  const handleKeyDown = (index: number) => (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      if (chars[index]) {
        put(index, '')
        return
      }
      focusAt(index - 1)
      put(Math.max(0, index - 1), '')
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusAt(index - 1)
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusAt(index + 1)
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const digits = event.clipboardData.getData('text').replace(/\D/g, '')
    if (!digits) return
    event.preventDefault()
    onChange(digits.slice(0, length))
    focusAt(digits.length - 1)
  }

  return (
    <div
      role="group"
      aria-label={label}
      onPaste={handlePaste}
      className={cn('flex items-center gap-2 sm:gap-3', invalid && 'animate-code-shake')}
    >
      <span className="sr-only">{label}</span>
      {chars.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            inputs.current[index] = node
          }}
          value={digit}
          onChange={handleChange(index)}
          onKeyDown={handleKeyDown(index)}
          onFocus={(event) => event.target.select()}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          className={cn(
            'h-14 w-full min-w-0 rounded-xl border bg-black/30 text-center font-mono text-xl text-white',
            'transition-colors duration-150 outline-none',
            'focus-visible:border-gold-300/70 focus-visible:ring-2 focus-visible:ring-gold-300/30',
            invalid ? 'border-rose-500/60' : 'border-white/[0.12] hover:border-white/25',
            disabled && 'opacity-60',
          )}
        />
      ))}
    </div>
  )
}
