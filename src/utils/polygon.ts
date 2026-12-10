/**
 * 凸多角形を内側へ d だけ縮める（辺を平行にずらして隣の辺と交わる点を取る）
 * 頂点は反時計回り・時計回りのどちらでもよい
 */
export const insetPolygon = (poly: readonly [number, number][], d: number): [number, number][] => {
  const n = poly.length
  const area = poly.reduce((s, [x, y], i) => {
    const [nx, ny] = poly[(i + 1) % n]
    return s + x * ny - nx * y
  }, 0)
  const sign = area > 0 ? 1 : -1
  const lines = poly.map(([x0, y0], i) => {
    const [x1, y1] = poly[(i + 1) % n]
    const len = Math.hypot(x1 - x0, y1 - y0)
    // 反時計回りなら左が内側
    const nx = (-(y1 - y0) / len) * sign
    const ny = ((x1 - x0) / len) * sign
    return { p: [x0 + nx * d, y0 + ny * d], dir: [x1 - x0, y1 - y0] }
  })
  return lines.map((l, i) => {
    const prev = lines[(i - 1 + n) % n]
    const [px, py] = prev.p
    const [dx, dy] = prev.dir
    const [qx, qy] = l.p
    const [ex, ey] = l.dir
    const denom = dx * ey - dy * ex
    // 平行な辺が続くときは、ずらした点をそのまま使う
    if (Math.abs(denom) < 1e-9) return [qx, qy]
    const t = ((qx - px) * ey - (qy - py) * ex) / denom
    return [px + dx * t, py + dy * t]
  })
}
