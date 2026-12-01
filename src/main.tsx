import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LazyMotion } from 'framer-motion'
import './fonts.css'
import './index.css'
import App from './App.tsx'
import { seedDetailedEditionHistory } from './utils/persistentStorage'

const loadMotionFeatures = () => import('./motionFeatures').then((module) => module.default)

seedDetailedEditionHistory()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={loadMotionFeatures} strict>
      <App />
    </LazyMotion>
  </StrictMode>,
)
