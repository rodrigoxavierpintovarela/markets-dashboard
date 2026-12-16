export type Tile<T> = { item: T; x: number; y: number; w: number; h: number }

/** Squarified treemap: areas follow the weights and tiles stay as close to square as they can. */
export function treemap<T extends { weight: number }>(items: T[], width: number, height: number): Tile<T>[] {
  const total = items.reduce((a, i) => a + i.weight, 0)
  if (!total || width <= 0 || height <= 0) return []
  const left = [...items].sort((a, b) => b.weight - a.weight).map((item) => ({ item, area: (item.weight / total) * width * height }))
  const out: Tile<T>[] = []
  let [x, y, w, h] = [0, 0, width, height]
  while (left.length) {
    const side = Math.min(w, h)
    const worst = (row: typeof left) => {
      const sum = row.reduce((a, r) => a + r.area, 0)
      return Math.max(...row.map((r) => Math.max((side * side * r.area) / (sum * sum), (sum * sum) / (side * side * r.area))))
    }
    const row = [left.shift()!]
    while (left.length && worst([...row, left[0]]) <= worst(row)) row.push(left.shift()!)
    const depth = row.reduce((a, r) => a + r.area, 0) / side
    let at = 0
    for (const r of row) {
      const along = r.area / depth
      out.push(w >= h ? { item: r.item, x, y: y + at, w: depth, h: along } : { item: r.item, x: x + at, y, w: along, h: depth })
      at += along
    }
    if (w >= h) [x, w] = [x + depth, w - depth]
    else [y, h] = [y + depth, h - depth]
  }
  return out
}
