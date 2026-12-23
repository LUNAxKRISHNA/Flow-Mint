import { lazy, Suspense } from "react"
import { LazyMotion, domAnimation } from "framer-motion"
import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom"
import Home from "./pages/Home"
import Navbar from "./components/layout/Navbar"
import { Analytics } from "@vercel/analytics/react"

// Home stays in the main bundle; the other pages load when visited
const Editor = lazy(() => import("./pages/Editor"))
const Projects = lazy(() => import("./pages/Projects"))
const Onboarding = lazy(() => import("./pages/Onboarding"))
const Docs = lazy(() => import("./pages/Docs"))

function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <Router>
        <div className="min-h-screen bg-background text-foreground font-sans">
          <Analytics />
          <Navbar />
          <Suspense fallback={<div className="min-h-screen" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/setup" element={<Onboarding />} />
              <Route path="/flowgen" element={<Projects />} />
              <Route path="/flowgen/:id" element={<Editor />} />
              <Route path="/editor" element={<Navigate to="/flowgen" replace />} />
              <Route path="/docs" element={<Docs />} />
            </Routes>
          </Suspense>
        </div>
      </Router>
    </LazyMotion>
  )
}

export default App
