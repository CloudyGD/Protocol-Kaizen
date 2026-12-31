import '@kaizen/ui/theme.css'
import { createKaizen, type Platform } from '@kaizen/state'
import { createRoot } from 'react-dom/client'
import { version } from '../package.json'
import { App } from './App.tsx'
import type { DesktopBridge } from './linux.ts'

declare global { interface Window { kaizenDesktop?: DesktopBridge; Capacitor?: { isNativePlatform?(): boolean } } }

async function platform(): Promise<Platform> {
  if (window.kaizenDesktop) return (await import('./linux.ts')).linux(version, window.kaizenDesktop)
  if (window.Capacitor?.isNativePlatform?.()) return (await import('./android.ts')).android(version)
  return (await import('./web.ts')).web(version)
}

const kaizen = createKaizen(await platform())
createRoot(document.getElementById('root')!).render(<App kaizen={kaizen} />)
await kaizen.getState().start()
