import { levelFromXp } from '@kaizen/core'

export function XpBar({ xp }: { xp: number }) {
  const { level, into, needed } = levelFromXp(xp)
  return (
    <div
      className="xp" role="progressbar" aria-label={`XP towards level ${level + 1}`}
      aria-valuemin={0} aria-valuemax={needed} aria-valuenow={into}
    >
      <i style={{ width: `${(into / needed) * 100}%` }} />
    </div>
  )
}
