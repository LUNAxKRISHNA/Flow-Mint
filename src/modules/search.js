/** Tools that match every word of the search, in any order, and the category if there is one. */
export function findTools(tools, query, category = null) {
  const terms = query.toLowerCase().split(/[\s,.-]+/).filter(Boolean)
  return tools.filter((tool) => {
    if (category && tool.category !== category) return false
    const text = [tool.name, tool.description, tool.category, tool.words].join(" ").toLowerCase()
    return terms.every((term) => text.includes(term))
  })
}
