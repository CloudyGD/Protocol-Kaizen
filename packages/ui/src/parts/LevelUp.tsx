import { useEffect, useRef } from 'react'
import { levelUpLine } from '../voice/lines.ts'

export function LevelUp({ level, onClose }: { level: number; onClose(): void }) {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    button.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'Tab') e.preventDefault() }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); before?.focus({ preventScroll: true }) }
  }, [onClose])
  return (
    <div className="levelup" onClick={onClose}>
      <div className="window" role="dialog" aria-modal="true" aria-label={`Level ${level} reached`} onClick={(e) => e.stopPropagation()}>
        <div className="rule" aria-hidden />
        <h2>Level reached</h2>
        <div className="rule" aria-hidden />
        <p className="num">{level}</p>
        <p className="says">{levelUpLine(level).text}</p>
        <button ref={button} type="button" className="btn" onClick={onClose}>Continue</button>
      </div>
    </div>
  )
}
