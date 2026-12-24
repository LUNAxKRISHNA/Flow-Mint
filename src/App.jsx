import { lazy, Suspense } from "react"
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion"
import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom"
import Home from "./pages/Home"
import Navbar from "./components/layout/Navbar"
import { TOOLS } from "./modules/registry"
import { Analytics } from "@vercel/analytics/react"

// Home stays in the main bundle; the other pages load when visited
const Docs = lazy(() => import("./pages/Docs"))
const NotFound = lazy(() => import("./pages/NotFound"))

function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Router>
          <div className="min-h-screen bg-background text-foreground font-sans">
            <Analytics />
            <Navbar />
            <Suspense fallback={<div className="min-h-screen" />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/docs" element={<Docs />} />
                {TOOLS.flatMap((tool) => tool.pages).map(({ path, Page }) => (
                  <Route key={path} path={path} element={<Page />} />
                ))}
                {TOOLS.flatMap((tool) => Object.entries(tool.redirects ?? {})).map(([from, to]) => (
                  <Route key={from} path={from} element={<Navigate to={to} replace />} />
                ))}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </div>
        </Router>
      </MotionConfig>
    </LazyMotion>
  )
}

export default App
