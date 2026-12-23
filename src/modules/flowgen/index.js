import { lazy } from "react"

export default {
  pages: [
    { path: "/flowgen", Page: lazy(() => import("./pages/Projects")) },
    { path: "/flowgen/new", Page: lazy(() => import("./pages/Onboarding")) },
    { path: "/flowgen/:id", Page: lazy(() => import("./pages/Editor")) },
  ],
  // Addresses used before FlowGen became a module
  redirects: { "/setup": "/flowgen/new", "/editor": "/flowgen" },
}
