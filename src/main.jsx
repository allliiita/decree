import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import CinemaPlayer from './components/CinemaPlayer.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CinemaPlayer />
  </StrictMode>,
)
