import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Some pages arrive with their content, see scripts/prerender.js. A host may also send one for another address.
if (root.dataset.page === location.pathname) hydrateRoot(root, app)
else createRoot(root).render(app)
