import '@kaizen/ui/theme.css'
import { createRoot } from 'react-dom/client'
import { RenArt } from '../../../packages/ui/src/ren/RenArt.tsx'
import { EXPRESSIONS } from '../../../packages/ui/src/ren/surfaces.ts'
createRoot(document.getElementById('root')!).render(
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 280px)', gap: 8, padding: 10 }}>
    {EXPRESSIONS.map((e) => <div key={e} style={{ height: 290, overflow: 'hidden' }}><RenArt expression={e} crop="bust" still />{e}</div>)}
    <div style={{ width: 280, height: 600 }}><RenArt expression="pleased" pose="present" still /></div>
  </div>)
