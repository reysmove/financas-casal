import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import './index.css'

try { registerSW({ immediate: true }) } catch { /* sem service worker (ex.: prévia) */ }

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
