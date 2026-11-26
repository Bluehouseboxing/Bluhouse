import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import App from './App'
import gymConfig from './config/gym.config'
import './styles/index.css'

// Color de marca dinamico: se setea en runtime desde gym.config.ts (que en el
// futuro multi-tenant vendra de la API) sin necesidad de recompilar el CSS.
document.documentElement.style.setProperty('--brand-primary', gymConfig.brandPrimaryColor)
document.documentElement.style.setProperty('--brand-navy', gymConfig.brandNavyColor)
document.documentElement.style.setProperty('--bg-light-workspace', gymConfig.workspaceBackgroundColor)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // registro de PWA es best-effort, no debe romper el arranque de la app
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
