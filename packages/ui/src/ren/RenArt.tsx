/**
 * Ren, drawn as layered vector art. This is the "shell" in ukagaka terms: it takes an expression and
 * a pose and knows nothing about what she says, so it can be replaced by other artwork.
 */
import { type CSSProperties, useId } from 'react'
import { type Expression, type Pose, type Surface, SURFACES } from './surfaces.ts'

interface Props {
  expression: Expression
  pose?: Pose
  /** Her accents turn violet at a level-up and stay mint otherwise. */
  light?: 'signal' | 'ascend'
  /** Turns off idle motion. */
  still?: boolean
  crop?: 'full' | 'bust'
  className?: string
}

const INK = '#0b0f11'

/** The upper lash line. It flattens and drops as the lid lowers. */
function lash(lid: number) {
  const top = -27 + lid * 1.05
  const side = -4 + lid * 0.55
  return `M-24 ${side}C-19 ${top - 2} 9 ${top - 6} 21 ${side - 5} 9 ${top + 6}-9 ${top + 8}-17 ${side - 1}L-20 ${side + 4}Z`
}

function Eye({ s, clip, flip }: { s: Surface; clip: string; flip?: boolean }) {
  const mirror = flip ? 'scale(-1 1)' : undefined
  if (s.eye === 'arc') {
    return (
      <g transform={mirror} fill="none" stroke={INK} strokeLinecap="round">
        <path d="M-20 7C-15-9 10-13 18 5" strokeWidth="5.5" />
        <path d="M-19 5-27 1M-15-3-22-8" strokeWidth="3" />
      </g>
    )
  }
  return (
    <g>
      <clipPath id={clip}>
        <path d="M-19-3C-15-21 11-24 18-8 20 9 13 21 0 22-13 22-19 12-19-3Z" transform={mirror} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x="-30" y="-30" width="60" height="60" fill="#f7faf9" />
        <g className="ren-iris">
          <g transform={`scale(${s.iris})`}>
            <ellipse cx="0" cy="1" rx="13.5" ry="18.5" fill="#123a36" />
            <ellipse cx="0" cy="4" rx="11.5" ry="14.5" fill="var(--ren-light)" />
            <path d="M-13.5 1a13.5 18.5 0 0 1 27 0q-13.5 7-27 0Z" fill="#123a36" opacity=".78" />
            <ellipse cx="0" cy="2" rx="5.2" ry="8" fill="#06110f" />
            <path d="M-7 13q7 5 14 0" stroke="#fff" strokeWidth="2.2" fill="none" opacity=".75" strokeLinecap="round" />
          </g>
          <ellipse cx="-5" cy="-7" rx="4.6" ry="5.4" fill="#fff" />
          <circle cx="6" cy="7" r="2.4" fill="#fff" />
        </g>
        <path d={`M-30-52H30V${-14 + s.lid}Q0 ${-26 + s.lid}-30 ${-10 + s.lid}Z`} fill="#8fa5a3" opacity=".4" />
        <path d={`M-30-52H30V${-20 + s.lid}Q0 ${-32 + s.lid}-30 ${-16 + s.lid}Z`} fill="#f1d9d0" />
      </g>
      <g transform={mirror}>
        <path d={lash(s.lid)} fill={INK} />
        <path d={`M-20 ${-6 + s.lid * 0.5}-30 ${-9 + s.lid * 0.55}-22 ${s.lid * 0.5}Z`} fill={INK} />
        <path d="M-12 20.5Q0 25 11 19.5" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {s.lid < 14 && <path d={`M-15 ${-25 + s.lid}Q0 ${-34 + s.lid} 14 ${-25 + s.lid}`} stroke="#a87f74" strokeWidth="1.3" fill="none" strokeLinecap="round" />}
      </g>
    </g>
  )
}

function Brow({ s, flip }: { s: Surface; flip?: boolean }) {
  return (
    <g transform={`${flip ? 'scale(-1 1) ' : ''}translate(0 ${-36 + s.brow.y}) rotate(${s.brow.tilt})`}>
      <path d="M-17 3C-8-5 8-5 16 0" stroke="#8b9ca2" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M-17 3C-8-5 8-5 16 0" stroke={INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Face({ s, uid }: { s: Surface; uid: string }) {
  return (
    <g>
      <g fill="#e58f83" opacity={s.blush * 0.55}>
        <ellipse cx="139" cy="202" rx="11" ry="5" />
        <ellipse cx="221" cy="202" rx="11" ry="5" />
      </g>
      {s.mark === 'shadow' && (
        <path d="M142 199q10 5 20 0M198 199q10 5 20 0" stroke="#a4877f" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
      <g transform="translate(152 174)"><g className="ren-blink"><Eye s={s} clip={`${uid}l`} /></g></g>
      <g transform="translate(208 174)"><g className="ren-blink"><Eye s={s} clip={`${uid}r`} flip /></g></g>
      <path d="M180 196l-1.5 2.5" stroke="#a87f74" strokeWidth="2" strokeLinecap="round" />
      <path d={s.mouth} fill={s.mouthFilled ? '#7a2f35' : 'none'} stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

function BackHair() {
  return (
    <path d="M180 56C112 54 76 104 78 164 79 198 82 222 92 246 104 250 122 246 134 238L226 238C238 246 256 250 268 246 278 222 281 198 282 164 284 104 248 54 180 56Z" fill="#1a2125" />
  )
}

function FrontHair() {
  return (
    <g>
      <path className="ren-line" d="M86 172C80 104 118 60 180 60 242 60 280 104 274 172 275 200 270 226 258 246 249 232 244 214 243 196 242 172 238 154 229 136 228 147 224 155 215 162 215 148 211 137 202 126 199 142 192 153 180 162 180 148 176 136 169 125 163 141 154 153 141 160 143 149 141 141 137 134 126 148 119 166 117 192 115 212 111 230 102 246 90 226 85 200 86 172Z" fill="#2b353a" />
      {/* the mint streak */}
      <path className="ren-line" d="M229 136C238 154 242 172 243 196 244 214 249 232 258 246 260 232 260 214 257 194 253 168 243 148 229 136Z" fill="var(--ren-light)" />
      <path d="M247 190C246 176 243 164 238 153" stroke="#fff" strokeWidth="2" opacity=".7" fill="none" strokeLinecap="round" />
      {/* shine */}
      <path d="M108 124C122 98 150 88 172 88L170 97C150 98 128 108 116 130ZM184 88C206 88 230 98 246 118L238 124C224 108 204 98 184 97Z" fill="#6b7c83" />
      <path d="M169 125C172 112 176 104 181 98M137 134C140 120 146 110 154 104M202 126C201 114 198 106 194 100" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity=".7" />
      <path d="M182 61C178 44 188 32 204 30 196 38 194 48 197 62Z" fill="#2b353a" />
    </g>
  )
}

/** Hair clips shaped like the corner brackets of a viewfinder. */
function Clips() {
  return (
    <g fill="none" stroke="var(--ren-light)" strokeWidth="4.5" strokeLinejoin="miter">
      <path d="M103 158V147H114" />
      <path d="M121 156V167H110" />
    </g>
  )
}

function Fin({ flip }: { flip?: boolean }) {
  return (
    <g transform={flip ? 'translate(360 0) scale(-1 1)' : undefined}>
      <g className="ren-fin">
        <path d="M92 112 74 26 138 74Z" fill="#12181b" />
        <path d="M97 98 86 48 121 74Z" fill="var(--ren-light)" opacity=".9" />
        <path d="M97 98 86 48 121 74Z" fill="#12181b" transform="translate(5 2) scale(.965)" opacity=".85" />
      </g>
      <path d="M72 158q-2-18 12-22l8 3v50l-8 3q-12-4-12-22Z" fill="#dfe6e5" />
      <path d="M72 158q-2-18 12-22l3 1v53l-3 2q-12-4-12-22Z" fill="#aebab8" />
      <circle cx="82" cy="164" r="4.5" fill="var(--ren-light)" />
    </g>
  )
}

function Sleeve({ flip, pose }: { flip?: boolean; pose: Pose }) {
  return (
    <g transform={flip ? 'translate(360 0) scale(-1 1)' : undefined}>
      <g className="ren-arm" data-pose={pose}>
        <path className="ren-line" d="M62 458c-2 10 2 20 10 22 3 6 10 6 12 1 6 2 10-2 10-8l2-16Z" fill="#f3ddd5" />
        <path d="M74 478v-10M85 479v-11" stroke="#a87f74" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path className="ren-line" d="M124 250C96 254 82 284 74 332 68 374 54 420 46 452 62 470 100 474 114 460 122 424 136 380 142 330Z" fill="#dfe6e5" />
        <path d="M142 330C136 380 122 424 114 460 108 465 100 467 92 468 104 424 120 380 122 318Z" fill="#aebab8" />
        <path d="M50 436C66 452 100 456 119 440L114 462C98 476 60 472 44 456Z" fill="#161d20" />
        <path d="M52 444C68 458 98 461 117 448" stroke="var(--ren-light)" strokeWidth="2.5" fill="none" />
        <path d="M76 356C92 368 116 370 134 364M70 384C80 392 92 396 102 396" stroke="#7d8b8a" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M78 318 112 330 108 350 74 340Z" fill="#161d20" />
        <path d="M84 326l20 7" stroke="var(--ren-light)" strokeWidth="2.5" />
      </g>
    </g>
  )
}

function Legs() {
  return (
    <g>
      <path className="ren-line" d="M112 440 100 566C98 604 102 632 108 650L166 650C174 604 178 556 180 512 182 556 186 604 194 650L252 650C258 632 262 604 260 566L248 440Z" fill="#1d262a" />
      <path d="M150 470C146 530 142 590 146 648M210 470C214 530 218 590 214 648M108 560q14 10 32 8M104 602q12 12 30 10M252 560q-14 10-32 8M256 602q-12 12-30 10" stroke="#3b484e" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M104 520l64 10-2 16-64-9Z" fill="#0d1214" />
      <rect x="116" y="520" width="18" height="16" rx="2" fill="none" stroke="var(--ren-light)" strokeWidth="3" transform="rotate(9 125 528)" />
      <path d="M154 548c4 22 0 48-8 66" stroke="#0d1214" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M216 508h36l2 46h-36Z" fill="none" stroke="#3b484e" strokeWidth="2" />
      <path d="M216 520h37" stroke="#3b484e" strokeWidth="2" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(360 0) scale(-1 1)' : undefined}>
          <path className="ren-line" d="M104 636h64l4 40c1 10-4 18-14 18H96c-12 0-16-12-8-20l14-14Z" fill="#dfe6e5" />
          <path d="M140 636h28l4 40c1 10-4 18-14 18h-14Z" fill="#aebab8" />
          <path d="M86 684h87q0 18-15 18H100q-14 0-14-18Z" fill="#12181b" />
          <path d="M92 690h74" stroke="var(--ren-light)" strokeWidth="2.5" />
          <path d="M104 652h62M102 664h66" stroke="#12181b" strokeWidth="4" />
        </g>
      ))}
    </g>
  )
}

function Jacket() {
  return (
    <g>
      <path className="ren-line" d="M138 240C120 246 112 262 110 286L98 458C124 474 236 474 262 458L250 286C248 262 240 246 222 240Z" fill="#dfe6e5" />
      <path d="M212 300C216 350 222 410 218 468 236 467 252 464 262 458L250 286C248 262 240 246 222 240Z" fill="#aebab8" />
      {/* yoke */}
      <path d="M138 240C120 246 112 262 111 284 134 300 160 306 180 306 200 306 226 300 249 284 248 262 240 246 222 240Z" fill="#161d20" />
      <path d="M118 288C140 300 160 304 180 304 200 304 220 300 242 288" stroke="var(--ren-light)" strokeWidth="2.5" fill="none" />
      <path d="M180 306V469" stroke="#161d20" strokeWidth="5" />
      <path d="M180 322v18" stroke="var(--ren-light)" strokeWidth="5" />
      <path d="M98 446C126 462 234 462 262 446L262 460C236 476 124 476 98 460Z" fill="#161d20" />
      <path d="M118 384h44v42h-44ZM198 384h44v42h-44Z" fill="none" stroke="#7d8b8a" strokeWidth="2" />
      <path d="M118 396h44M198 396h44" stroke="#7d8b8a" strokeWidth="2" />
      <path d="M126 340C134 352 148 358 164 358M236 336C228 350 214 356 198 356" stroke="#7d8b8a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <text x="140" y="418" fontSize="20" textAnchor="middle" fill="#161d20" fontFamily="DotGothic16">練</text>
      {/* funnel collar */}
      <path className="ren-line" d="M134 226C148 246 212 246 226 226L236 256C212 280 148 280 124 256Z" fill="#dfe6e5" />
      <path d="M200 241C212 238 221 233 226 226L236 256C226 266 213 272 199 274Z" fill="#aebab8" />
      <path d="M180 242v33" stroke="#161d20" strokeWidth="4" />
      <path d="M130 240C148 258 212 258 230 240" stroke="#7d8b8a" strokeWidth="2" fill="none" />
    </g>
  )
}

function Figure({ s, uid, pose, detail }: { s: Surface; uid: string; pose: Pose; detail: boolean }) {
  return (
    <>
      <Legs />
      <g className="ren-breathe">
        <g className="ren-head">
          <Fin /><Fin flip />
          <BackHair />
        </g>
        <path d="M164 222h32v28h-32Z" fill="#dcb8ad" />
        <Sleeve pose="rest" />
        <Sleeve pose={pose} flip />
        <Jacket />
        <g className="ren-head">
          <path className="ren-line" d="M122 140C120 180 128 202 146 216 160 227 172 233 180 233 188 233 200 227 214 216 232 202 240 180 238 140 236 98 124 98 122 140Z" fill="#f7e6df" />
          <path d="M122 140C124 156 128 162 137 168 150 160 160 152 169 132 176 150 180 160 181 168 192 160 199 150 203 134 210 146 214 156 215 168 226 160 230 152 232 144L238 150C238 98 124 96 122 140Z" fill="#e3c3b8" />
          {detail && <Face s={s} uid={uid} />}
          <FrontHair />
          {detail && <><g transform="translate(152 174)"><Brow s={s} /></g><g transform="translate(208 174)"><Brow s={s} flip /></g></>}
          <Clips />
        </g>
      </g>
    </>
  )
}

export function RenArt({ expression, pose = 'rest', light = 'signal', still, crop = 'full', className = '' }: Props) {
  const uid = useId()
  const s = SURFACES[expression]
  return (
    <svg
      className={`ren ${className}`}
      data-still={still ? '' : undefined}
      viewBox={crop === 'bust' ? '50 14 260 260' : '20 14 320 700'}
      style={{ '--ren-light': `var(--${light})` } as CSSProperties}
      role="img" aria-label={`Ren, ${expression}`}
    >
      {/* A pale outline keeps a dark character readable on a dark screen. */}
      <g className="ren-outline" aria-hidden><Figure s={s} uid={uid} pose={pose} detail={false} /></g>
      <g className="ren-ink"><Figure s={s} uid={uid} pose={pose} detail /></g>
      {s.mark === 'sweat' && <path className="ren-mark" d="M252 96c7 10 9 15 9 19a9 9 0 0 1-18 0c0-4 2-9 9-19Z" fill="#bfeee6" stroke={INK} strokeWidth="2" />}
      {s.mark === 'spark' && <path className="ren-mark" d="M268 84l4 14 14 4-14 4-4 14-4-14-14-4 14-4Z" fill="var(--ren-light)" stroke={INK} strokeWidth="2" />}
    </svg>
  )
}
