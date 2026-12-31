import { useEffect, useRef } from 'react'
import { levelUpLine } from '../ren/lines.ts'
import { RenArt } from '../ren/RenArt.tsx'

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
        <RenArt expression="surprised" light="ascend" />
        <div className="says">
          <h2>Level reached</h2>
          <p className="num">{level}</p>
          <blockquote>{levelUpLine(level).text}</blockquote>
          <button ref={button} type="button" className="btn" onClick={onClose}>Continue</button>
        </div>
      </div>
    </div>
  )
}
