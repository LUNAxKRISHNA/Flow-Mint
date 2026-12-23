import flowgen from "./flowgen"

/**
 * Every tool in the hub. `App.jsx` creates the routes from this list.
 *
 * Each tool has `pages` ({ path, Page }), and may have `redirects` (old path → new path).
 */
export const TOOLS = [flowgen]
