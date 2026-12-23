import { lazy, Suspense } from "react"
import { LazyMotion, domAnimation } from "framer-motion"
import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom"
import Home from "./pages/Home"
import Navbar from "./components/layout/Navbar"
import { TOOLS } from "./modules/registry"
import { Analytics } from "@vercel/analytics/react"

// Home stays in the main bundle; the other pages load when visited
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
              <Route path="/docs" element={<Docs />} />
              {TOOLS.flatMap((tool) => tool.pages).map(({ path, Page }) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
              {TOOLS.flatMap((tool) => Object.entries(tool.redirects ?? {})).map(([from, to]) => (
                <Route key={from} path={from} element={<Navigate to={to} replace />} />
              ))}
            </Routes>
          </Suspense>
        </div>
      </Router>
    </LazyMotion>
  )
}

export default App
