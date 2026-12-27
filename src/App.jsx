import { lazy, Suspense } from "react"
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion"
import { Navigate, Routes, Route } from "react-router-dom"
import Home from "./pages/Home"
import Navbar from "./components/layout/Navbar"
import { LIVE_TOOLS } from "./modules/registry"
import { useScrollToTop } from "./shared/page/useScrollToTop"
import { Analytics } from "@vercel/analytics/react"

// Home stays in the main bundle; the other pages load when visited
const Tools = lazy(() => import("./pages/Tools"))
const Docs = lazy(() => import("./pages/Docs"))
const Privacy = lazy(() => import("./pages/Privacy"))
const NotFound = lazy(() => import("./pages/NotFound"))

function ScrollToTop() {
  useScrollToTop()
  return null
}

/** The whole site. The router is around it, because the build uses another one than the browser. */
function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-background text-foreground font-sans">
          <Analytics />
          <ScrollToTop />
          <Navbar />
          <Suspense fallback={<div className="min-h-screen" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/tools" element={<Tools />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="/privacy" element={<Privacy />} />
              {LIVE_TOOLS.flatMap((tool) => tool.pages).map(({ path, Page }) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
              {LIVE_TOOLS.flatMap((tool) => Object.entries(tool.redirects ?? {})).map(([from, to]) => (
                <Route key={from} path={from} element={<Navigate to={to} replace />} />
              ))}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}

export default App
