import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Modo wireframe para prototipos (?wireframe=1). Vite lo excluye del build de producción.
if (import.meta.env.DEV) void import('./wireframe/wireframe')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
