// connect-roadnet.mjs
// 读 Inkscape 描的道路 SVG -> 自动修整连通性 -> 输出可用的 roadnet.json
//
// 修整内容:
//   1. 闭合路径(环线) 拆成 2~4 段, 消除 from==to 自环
//   2. 端点 3m 内自动合并
//   3. 每块孤立路网接到最近主路上: 近的直接吸附, 稍远的补一小段连接路
//   4. 在"被别的路从中间接上"的顶点处切开, 保证图上真正连通
//   5. 清理自环/重复边/孤立节点, 节点 id 重排为 0..n-1
//
// 用法: node connect-roadnet.mjs <in.svg> <out.json> [--max-connect 60] [--soft-snap 6]

import { readFileSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const inSvg   = args[0]
const outJson = args[1] ?? 'roadnet.json'
const getOpt  = (k, dflt) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i+1]) : dflt }

const WORLD_M     = 1600
const STEP_M      = 2
const SNAP_M      = 3
const SOFT_SNAP   = getOpt('--soft-snap', 6)
const MAX_CONNECT = getOpt('--max-connect', 60)
const VERTEX_TOL  = 0.8
const ROAD_WIDTH  = 8
const SPEED       = 1.2
const MIN_LEN     = 3

// ---------------- read svg ----------------
const svg = readFileSync(inSvg, 'utf8')
if (/<path\b[^>]*\btransform=/.test(svg)) { console.error('检测到 <path transform>, 请先在 Inkscape 应用变换'); process.exit(1) }
const vb = /viewBox="([^"]+)"/.exec(svg)[1].trim().split(/[\s,]+/).map(Number)
const M = WORLD_M / vb[2]
const OX = vb[2] / 2, OY = vb[3] / 2

// ---------------- path parsing ----------------
function tokenize(d) {
  const out = []
  const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?\d*\.?\d+(?:[eE][-+]?\d+)?)/g
  let m
  while ((m = re.exec(d))) out.push(m[1] ? m[1] : parseFloat(m[2]))
  return out
}
function pathToPolyline(d, stepUnits) {
  const t = tokenize(d)
  const pts = []
  let i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0, lcx = 0, lcy = 0, prev = '', closed = false
  const num = () => t[i++]
  const push = (x, y) => {
    const l = pts[pts.length - 1]
    if (!l || Math.hypot(x - l[0], y - l[1]) > 1e-9) pts.push([x, y])
  }
  const cub = (x1, y1, x2, y2, x3, y3) => {
    const approx = Math.hypot(x1-cx, y1-cy) + Math.hypot(x2-x1, y2-y1) + Math.hypot(x3-x2, y3-y2)
    const n = Math.max(4, Math.min(96, Math.ceil(approx / stepUnits)))
    for (let k = 1; k <= n; k++) {
      const u = k / n, v = 1 - u
      push(v*v*v*cx + 3*v*v*u*x1 + 3*v*u*u*x2 + u*u*u*x3,
           v*v*v*cy + 3*v*v*u*y1 + 3*v*u*u*y2 + u*u*u*y3)
    }
  }
  const quad = (x1, y1, x2, y2) => {
    const approx = Math.hypot(x1-cx, y1-cy) + Math.hypot(x2-x1, y2-y1)
    const n = Math.max(4, Math.min(96, Math.ceil(approx / stepUnits)))
    for (let k = 1; k <= n; k++) {
      const u = k / n, v = 1 - u
      push(v*v*cx + 2*v*u*x1 + u*u*x2, v*v*cy + 2*v*u*y1 + u*u*y2)
    }
  }
  while (i < t.length) {
    if (typeof t[i] === 'string') cmd = t[i++]
    else if (cmd === null) throw new Error('bad path data')
    const rel = cmd === cmd.toLowerCase()
    const C = cmd.toUpperCase()
    if (C === 'Z') { push(sx, sy); cx = sx; cy = sy; closed = true; prev = 'Z'; continue }
    if (C === 'M') { const x = num(), y = num(); cx = rel ? cx+x : x; cy = rel ? cy+y : y; sx = cx; sy = cy; push(cx, cy); cmd = rel ? 'l' : 'L'; prev = 'M'; continue }
    if (C === 'L') { const x = num(), y = num(); cx = rel ? cx+x : x; cy = rel ? cy+y : y; push(cx, cy); prev = 'L'; continue }
    if (C === 'H') { const x = num(); cx = rel ? cx+x : x; push(cx, cy); prev = 'H'; continue }
    if (C === 'V') { const y = num(); cy = rel ? cy+y : y; push(cx, cy); prev = 'V'; continue }
    if (C === 'C') {
      let x1 = num(), y1 = num(), x2 = num(), y2 = num(), x3 = num(), y3 = num()
      if (rel) { x1 += cx; y1 += cy; x2 += cx; y2 += cy; x3 += cx; y3 += cy }
      cub(x1, y1, x2, y2, x3, y3); lcx = x2; lcy = y2; cx = x3; cy = y3; prev = 'C'; continue
    }
    if (C === 'S') {
      let x2 = num(), y2 = num(), x3 = num(), y3 = num()
      if (rel) { x2 += cx; y2 += cy; x3 += cx; y3 += cy }
      const x1 = (prev === 'C' || prev === 'S') ? 2*cx - lcx : cx
      const y1 = (prev === 'C' || prev === 'S') ? 2*cy - lcy : cy
      cub(x1, y1, x2, y2, x3, y3); lcx = x2; lcy = y2; cx = x3; cy = y3; prev = 'S'; continue
    }
    if (C === 'Q') {
      let x1 = num(), y1 = num(), x2 = num(), y2 = num()
      if (rel) { x1 += cx; y1 += cy; x2 += cx; y2 += cy }
      quad(x1, y1, x2, y2); lcx = x1; lcy = y1; cx = x2; cy = y2; prev = 'Q'; continue
    }
    if (C === 'T') {
      let x2 = num(), y2 = num()
      if (rel) { x2 += cx; y2 += cy }
      const x1 = (prev === 'Q' || prev === 'T') ? 2*cx - lcx : cx
      const y1 = (prev === 'Q' || prev === 'T') ? 2*cy - lcy : cy
      quad(x1, y1, x2, y2); lcx = x1; lcy = y1; cx = x2; cy = y2; prev = 'T'; continue
    }
    if (C === 'A') {
      num(); num(); num(); num(); num()
      const x = num(), y = num()
      cx = rel ? cx+x : x; cy = rel ? cy+y : y; push(cx, cy); prev = 'A'; continue
    }
    throw new Error('unknown command ' + cmd)
  }
  return { pts, closed }
}

// ---------------- read all paths ----------------
const stepUnits = STEP_M / M
let lines = []
let closedCount = 0
{
  const re = /<path\b([^>]*)>/g
  let m
  while ((m = re.exec(svg))) {
    const attrs = m[1]
    const d = /\bd="([^"]*)"/.exec(attrs)?.[1]
    if (!d) continue
    const id = /\bid="([^"]*)"/.exec(attrs)?.[1] ?? 'path'
    const { pts, closed } = pathToPolyline(d, stepUnits)
    if (pts.length < 2) continue
    if (closed) closedCount++
    lines.push({ id, pts: pts.map(([x, y]) => [(x - OX) * M, (y - OY) * M]), closed })
  }
}

// ---------------- geometry helpers ----------------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const lengthOf = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i], pts[i-1]); return s }
function projOnSeg(p, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1]
  const L2 = vx*vx + vy*vy
  let t = L2 === 0 ? 0 : ((p[0]-a[0])*vx + (p[1]-a[1])*vy) / L2
  t = Math.max(0, Math.min(1, t))
  const q = [a[0] + vx*t, a[1] + vy*t]
  return { q, t, d: dist(p, q) }
}

function buildHash(lines) {
  const cell = 2
  const map = new Map()
  lines.forEach((l, li) => l.pts.forEach((p, pi) => {
    const k = Math.floor(p[0]/cell) + ',' + Math.floor(p[1]/cell)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push({ li, pi, p })
  }))
  return { map, cell }
}
function nearLines(hash, p, r, excludeLi = -1) {
  const found = new Set()
  const c = hash.cell
  const x0 = Math.floor((p[0]-r)/c), x1 = Math.floor((p[0]+r)/c)
  const y0 = Math.floor((p[1]-r)/c), y1 = Math.floor((p[1]+r)/c)
  for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
    const arr = hash.map.get(gx + ',' + gy)
    if (!arr) continue
    for (const v of arr) {
      if (v.li === excludeLi) continue
      if (dist(v.p, p) <= r) found.add(v.li)
    }
  }
  return found
}

function components(lines) {
  const hash = buildHash(lines)
  const parent = lines.map((_, i) => i)
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]))
  const uni = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb }
  lines.forEach((l, li) => {
    for (const p of l.pts) for (const lj of nearLines(hash, p, VERTEX_TOL, li)) uni(li, lj)
  })
  const map = new Map()
  lines.forEach((l, li) => {
    const r = find(li)
    if (!map.has(r)) map.set(r, { root: r, members: [], len: 0 })
    const g = map.get(r)
    g.members.push(li)
    g.len += lengthOf(l.pts)
  })
  return [...map.values()].sort((a, b) => b.len - a.len)
}

function snapEndpoints(lines, r) {
  const ends = []
  lines.forEach((l, li) => {
    ends.push({ li, e: 'A', p: l.pts[0] })
    ends.push({ li, e: 'B', p: l.pts[l.pts.length-1] })
  })
  const parent = ends.map((_, i) => i)
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]))
  for (let i = 0; i < ends.length; i++) for (let j = i+1; j < ends.length; j++) {
    if (ends[i].li === ends[j].li) continue
    if (dist(ends[i].p, ends[j].p) <= r) {
      const a = find(i), b = find(j)
      if (a !== b) parent[a] = b
    }
  }
  const groups = new Map()
  ends.forEach((e, i) => {
    const r0 = find(i)
    if (!groups.has(r0)) groups.set(r0, [])
    groups.get(r0).push(e)
  })
  for (const g of groups.values()) {
    if (g.length < 2) continue
    const cx = g.reduce((s, e) => s + e.p[0], 0) / g.length
    const cy = g.reduce((s, e) => s + e.p[1], 0) / g.length
    for (const e of g) {
      if (e.e === 'A') lines[e.li].pts[0] = [cx, cy]
      else lines[e.li].pts[lines[e.li].pts.length-1] = [cx, cy]
    }
  }
}

function splitClosed(line) {
  if (!line.closed) return [line]
  const pts = line.pts.slice()
  while (pts.length > 2 && dist(pts[0], pts[pts.length-1]) < 0.5) pts.pop()
  const total = lengthOf(pts) + dist(pts[pts.length-1], pts[0])
  const k = Math.max(2, Math.min(4, Math.round(total / 150)))
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i-1] + dist(pts[i], pts[i-1]))
  const at = s => {
    if (s <= 0) return pts[0].slice()
    if (s >= cum[cum.length-1]) return pts[pts.length-1].slice()
    for (let i = 1; i < cum.length; i++) if (cum[i] >= s) {
      const t = (s - cum[i-1]) / (cum[i] - cum[i-1] || 1)
      return [pts[i-1][0] + (pts[i][0]-pts[i-1][0])*t, pts[i-1][1] + (pts[i][1]-pts[i-1][1])*t]
    }
    return pts[pts.length-1].slice()
  }
  const out = []
  for (let s = 0; s < k; s++) {
    const a = total*s/k, b = total*(s+1)/k
    const seg = [at(a)]
    for (let i = 1; i < pts.length; i++) if (cum[i] > a && cum[i] < b) seg.push(pts[i])
    seg.push(at(b))
    const clean = seg.filter((p, i, arr) => i === 0 || dist(p, arr[i-1]) > 1e-6)
    if (clean.length >= 2) out.push({ id: line.id + '-loop' + (s+1), pts: clean, closed: false })
  }
  return out
}

// ---------------- 1. split closed loops ----------------
let loopSegs = 0
{
  const next = []
  for (const l of lines) {
    const parts = splitClosed(l)
    if (l.closed) loopSegs += parts.length
    next.push(...parts)
  }
  lines = next
}

// ---------------- 2. snap endpoints ----------------
snapEndpoints(lines, SNAP_M)

// ---------------- 3. attach isolated components to the main net ----------------
const report = { snap: [], extend: [], skipped: [] }
let guard = 0
while (guard++ < 400) {
  const comps = components(lines)
  if (comps.length <= 1) break
  const main = comps[0]
  const mainSet = new Set(main.members)

  let best = null
  for (const c of comps.slice(1)) {
    for (const li of c.members) {
      for (const end of ['A', 'B']) {
        const p = end === 'A' ? lines[li].pts[0] : lines[li].pts[lines[li].pts.length-1]
        for (const mi of mainSet) {
          const tp = lines[mi].pts
          for (let si = 0; si < tp.length - 1; si++) {
            const pr = projOnSeg(p, tp[si], tp[si+1])
            if (!best || pr.d < best.d) best = { d: pr.d, li, end, q: pr.q, target: mi, si }
          }
        }
      }
    }
  }
  if (!best) break

  if (best.d > MAX_CONNECT) {
    report.skipped.push({ id: lines[best.li].id, gap: +best.d.toFixed(1) })
    lines.splice(best.li, 1)
    continue
  }

  const tp = lines[best.target].pts
  if (!tp.some(v => dist(v, best.q) < 0.3)) tp.splice(best.si + 1, 0, [best.q[0], best.q[1]])

  const pts = lines[best.li].pts
  if (best.d <= SOFT_SNAP) {
    if (best.end === 'A') pts[0] = [best.q[0], best.q[1]]
    else pts[pts.length-1] = [best.q[0], best.q[1]]
    report.snap.push({ id: lines[best.li].id, gap: +best.d.toFixed(1) })
  } else {
    if (best.end === 'A') pts.unshift([best.q[0], best.q[1]])
    else pts.push([best.q[0], best.q[1]])
    report.extend.push({ id: lines[best.li].id, gap: +best.d.toFixed(1) })
  }
}

// ---------------- 3.5 close near-touching dead ends (T junctions) ----------------
// 支路末梢离主路中心线只差几米时, 视觉上"贴上了"但图里仍是断头 -> 自动接到路上并切开
const T_TOL = getOpt('--t-tol', 3.5)
let tClosed = 0
{
  for (let pass = 0; pass < 4; pass++) {
    // 重建顶点哈希(每轮都可能插入新点)
    const cell = 2
    const vmap = new Map()
    lines.forEach((l, li) => l.pts.forEach(p => {
      const k = Math.floor(p[0]/cell) + ',' + Math.floor(p[1]/cell)
      if (!vmap.has(k)) vmap.set(k, [])
      vmap.get(k).push({ li, p })
    }))
    const hasNeighborVertex = (p, li) => {
      const bx = Math.floor(p[0]/cell), by = Math.floor(p[1]/cell)
      for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) {
        const arr = vmap.get((bx + gx) + ',' + (by + gy))
        if (!arr) continue
        for (const v of arr) if (v.li !== li && dist(v.p, p) <= VERTEX_TOL) return true
      }
      return false
    }

    let changed = 0
    for (let li = 0; li < lines.length; li++) {
      for (const end of ['A', 'B']) {
        const pts = lines[li].pts
        const p = end === 'A' ? pts[0] : pts[pts.length - 1]
        if (hasNeighborVertex(p, li)) continue

        let best = null
        for (let lj = 0; lj < lines.length; lj++) {
          if (lj === li) continue
          const tp = lines[lj].pts
          for (let si = 0; si < tp.length - 1; si++) {
            const pr = projOnSeg(p, tp[si], tp[si + 1])
            if (!best || pr.d < best.d) best = { d: pr.d, q: pr.q, lj, si }
          }
        }
        if (!best || best.d > T_TOL) continue

        const tp = lines[best.lj].pts
        if (!tp.some(v => dist(v, best.q) < 0.3)) tp.splice(best.si + 1, 0, [best.q[0], best.q[1]])
        const lp = lines[li].pts
        if (end === 'A') lp[0] = [best.q[0], best.q[1]]
        else lp[lp.length - 1] = [best.q[0], best.q[1]]
        changed++
        tClosed++
      }
    }
    if (!changed) break
  }
}

// ---------------- 3.8 insert a vertex wherever two roads cross ----------------
// 两条路十字交叉但都没有顶点落在交点时, 图里就无法在此转弯 -> 在交点插入顶点
function segIntersect(p1, p2, p3, p4) {
  const d1x = p2[0] - p1[0], d1y = p2[1] - p1[1]
  const d2x = p4[0] - p3[0], d2y = p4[1] - p3[1]
  const den = d1x * d2y - d1y * d2x
  if (Math.abs(den) < 1e-12) return null
  const t = ((p3[0] - p1[0]) * d2y - (p3[1] - p1[1]) * d2x) / den
  const u = ((p3[0] - p1[0]) * d1y - (p3[1] - p1[1]) * d1x) / den
  const EPS = 1e-4
  if (t <= EPS || t >= 1 - EPS || u <= EPS || u >= 1 - EPS) return null
  return { t, u, p: [p1[0] + d1x * t, p1[1] + d1y * t] }
}
let crossingsFixed = 0
{
  for (let pass = 0; pass < 4; pass++) {
    const inserts = lines.map(() => [])
    let found = 0
    for (let i = 0; i < lines.length; i++) {
      const A = lines[i].pts
      for (let j = i + 1; j < lines.length; j++) {
        const B = lines[j].pts
        for (let a = 0; a < A.length - 1; a++) {
          const ax0 = Math.min(A[a][0], A[a + 1][0]), ax1 = Math.max(A[a][0], A[a + 1][0])
          const ay0 = Math.min(A[a][1], A[a + 1][1]), ay1 = Math.max(A[a][1], A[a + 1][1])
          for (let b = 0; b < B.length - 1; b++) {
            if (Math.max(B[b][0], B[b + 1][0]) < ax0 || Math.min(B[b][0], B[b + 1][0]) > ax1) continue
            if (Math.max(B[b][1], B[b + 1][1]) < ay0 || Math.min(B[b][1], B[b + 1][1]) > ay1) continue
            const r = segIntersect(A[a], A[a + 1], B[b], B[b + 1])
            if (!r) continue
            found++
            inserts[i].push({ seg: a, t: r.t, p: r.p })
            inserts[j].push({ seg: b, t: r.u, p: r.p })
          }
        }
      }
    }
    if (!found) break
    crossingsFixed += found
    for (let li = 0; li < lines.length; li++) {
      const list = inserts[li]
      if (!list.length) continue
      list.sort((x, y) => y.seg - x.seg || y.t - x.t)
      for (const it of list) {
        const pts = lines[li].pts
        if (dist(pts[it.seg], it.p) < 0.2 || dist(pts[it.seg + 1], it.p) < 0.2) continue
        pts.splice(it.seg + 1, 0, [it.p[0], it.p[1]])
      }
    }
  }
}

// ---------------- 4. split at shared vertices, then emit ----------------
const vhash = new Map()
for (let li = 0; li < lines.length; li++) {
  for (const p of lines[li].pts) {
    const k = Math.round(p[0]*2) + ',' + Math.round(p[1]*2)
    if (!vhash.has(k)) vhash.set(k, new Set())
    vhash.get(k).add(li)
  }
}
function sharedWithOthers(p, li) {
  const bx = Math.round(p[0]*2), by = Math.round(p[1]*2)
  for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) {
    const set = vhash.get((bx + gx) + ',' + (by + gy))
    if (!set) continue
    for (const lj of set) if (lj !== li) return true
  }
  return false
}

const nodes = [], edges = []
function nodeId(p) {
  for (const n of nodes) if (dist([n.x, n.y], p) < VERTEX_TOL) return n.id
  nodes.push({ id: nodes.length, x: +p[0].toFixed(1), y: +p[1].toFixed(1) })
  return nodes.length - 1
}
function dedupe(pts) {
  const out = []
  for (const p of pts) if (!out.length || dist(p, out[out.length-1]) > 0.4) out.push(p)
  if (out.length < 2) out.push(pts[pts.length-1])
  return out
}

let splitCount = 0
for (let li = 0; li < lines.length; li++) {
  const line = lines[li]
  const pts = line.pts
  const cutIdx = []
  for (let i = 1; i < pts.length - 1; i++) if (sharedWithOthers(pts[i], li)) cutIdx.push(i)

  const pieces = []
  let start = 0
  for (const ci of cutIdx) { pieces.push(pts.slice(start, ci + 1)); start = ci }
  pieces.push(pts.slice(start))
  if (pieces.length > 1) splitCount += pieces.length - 1

  for (let k = 0; k < pieces.length; k++) {
    const seg = dedupe(pieces[k])
    const len = lengthOf(seg)
    if (len < MIN_LEN) continue
    edges.push({
      id: line.id + (pieces.length > 1 ? '#' + (k + 1) : ''),
      from: nodeId(seg[0]),
      to: nodeId(seg[seg.length-1]),
      dist: Math.round(len),
      time: Math.round(len / SPEED),
      width: ROAD_WIDTH,
      geometry: seg.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]),
    })
  }
}

// ---------------- 4.5 merge nodes that are within a few meters ----------------
// 4 条路的端头挤在 1 米内时, 逐个比较可能只并掉一部分, 这里统一收口
const NODE_MERGE = getOpt('--node-merge', 3)
let mergedNodes = 0
{
  const clusters = []
  const clusterOf = new Map()
  for (const n of nodes) {
    let hit = null
    for (const c of clusters) if (dist([c.x, c.y], [n.x, n.y]) <= NODE_MERGE) { hit = c; break }
    if (!hit) { hit = { x: n.x, y: n.y, ids: [] }; clusters.push(hit) }
    hit.ids.push(n.id)
    clusterOf.set(n.id, hit)
  }
  if (clusters.length < nodes.length) {
    mergedNodes = nodes.length - clusters.length
    const newNodes = []
    const idMap = new Map()
    clusters.forEach((c, i) => {
      const cx = c.ids.reduce((s, id) => s + nodes[id].x, 0) / c.ids.length
      const cy = c.ids.reduce((s, id) => s + nodes[id].y, 0) / c.ids.length
      newNodes.push({ id: i, x: +cx.toFixed(1), y: +cy.toFixed(1) })
      for (const id of c.ids) idMap.set(id, i)
    })
    for (const e of edges) { e.from = idMap.get(e.from); e.to = idMap.get(e.to) }
    nodes.length = 0
    nodes.push(...newNodes)
  }
}

// ---------------- 5. cleanup ----------------
let droppedSelf = 0, droppedDup = 0
{
  const byPair = new Map()
  for (const e of edges) {
    if (e.from === e.to) { droppedSelf++; continue }
    const key = Math.min(e.from, e.to) + '-' + Math.max(e.from, e.to)
    const prev = byPair.get(key)
    if (!prev) { byPair.set(key, e); continue }
    droppedDup++
    if (e.dist > prev.dist) byPair.set(key, e)
  }
  edges.length = 0
  edges.push(...byPair.values())

  const used = new Set()
  for (const e of edges) { used.add(e.from); used.add(e.to) }
  const remap = new Map()
  const nn = []
  for (const n of nodes) {
    if (!used.has(n.id)) continue
    remap.set(n.id, nn.length)
    nn.push({ id: nn.length, x: n.x, y: n.y })
  }
  for (const e of edges) { e.from = remap.get(e.from); e.to = remap.get(e.to) }
  nodes.length = 0
  nodes.push(...nn)
}

// 让每条边的几何端点精确落在节点坐标上, 渲染时看不出缝
for (const e of edges) {
  const a = nodes[e.from], b = nodes[e.to]
  if (a) e.geometry[0] = [a.x, a.y]
  if (b) e.geometry[e.geometry.length - 1] = [b.x, b.y]
}

// ---------------- 5.5 对齐 docs/JSON.md 的坐标约定 ----------------
// 约定: x 向右 / y 向上 / 坐标是整数(后端 model/Node.java 里 x/y 是 int)
// 描图拿到的是 SVG 页面坐标(y 向下), 所以这里翻一次 + 取整
// 想把 y 翻回去的话, 把 SY 改成 1
const SY = -1
// 节点: 后端 model/Node.java 里 x/y 是 int, 所以取整; 顺便把 y 取反对齐"y 向上"
for (const n of nodes) {
  n.x = Math.round(n.x)
  n.y = Math.round(SY * n.y)
}
// 几何: 保留 1 位小数(画弯道要精度, 后端不读 geometry), 只跟着把 y 取反
for (const e of edges) {
  const g = e.geometry.map(([x, y]) => [+x.toFixed(1), +(SY * y).toFixed(1)])
  const a = nodes[e.from], b = nodes[e.to]
  if (a) g[0] = [a.x, a.y]
  if (b) g[g.length - 1] = [b.x, b.y]
  e.geometry = g
  // dist 必须等于折线长度: 端点被吸到整数节点后长度会变一点点, 这里重算一次
  e.dist = Math.round(lengthOf(g))
  e.time = Math.round(e.dist / SPEED)
}

// 按 docs/JSON.md 的层级输出: nodes/edges 装在 network 里面, stations 在顶层
// 排版: 一个节点一行, 一条边两行(属性行 + geometry 行), 不是"一个字段一行"
function formatRoadNet(net, stations) {
  const out = []
  out.push('{')
  out.push('  "network": {')

  out.push('    "nodes": [')
  net.nodes.forEach((n, i) => {
    const tail = i < net.nodes.length - 1 ? ',' : ''
    out.push(`      { "id": ${n.id}, "x": ${n.x}, "y": ${n.y} }${tail}`)
  })
  out.push('    ],')

  out.push('    "edges": [')
  net.edges.forEach((e, i) => {
    const tail = i < net.edges.length - 1 ? ',' : ''
    out.push(
      `      { "id": ${JSON.stringify(e.id)}, "from": ${e.from}, "to": ${e.to}, ` +
        `"dist": ${e.dist}, "time": ${e.time}, "width": ${e.width},`,
    )
    out.push(`        "geometry": ${JSON.stringify(e.geometry)} }${tail}`)
  })
  out.push('    ]')

  out.push('  },')
  out.push(
    stations.length === 0
      ? '  "stations": []'
      : '  "stations": [\n' + stations.map(s => '    ' + JSON.stringify(s)).join(',\n') + '\n  ]',
  )
  out.push('}')
  return out.join('\n') + '\n'
}

writeFileSync(outJson, formatRoadNet({ nodes, edges }, []), 'utf8')
const deg = {}
for (const e of edges) { deg[e.from] = (deg[e.from]||0)+1; deg[e.to] = (deg[e.to]||0)+1 }
const adj = new Map(nodes.map(n => [n.id, []]))
for (const e of edges) { adj.get(e.from).push(e.to); adj.get(e.to).push(e.from) }
const seen = new Set(); let comps = 0
for (const n of nodes) {
  if (seen.has(n.id)) continue
  comps++
  const st = [n.id]
  while (st.length) {
    const v = st.pop()
    if (seen.has(v)) continue
    seen.add(v)
    for (const w of adj.get(v)) if (!seen.has(w)) st.push(w)
  }
}
const deadEnds = nodes.filter(n => (deg[n.id]||0) === 1).length
const isolated = nodes.filter(n => !deg[n.id]).length
const selfLoops = edges.filter(e => e.from === e.to).length
const totalLen = edges.reduce((s, e) => s + e.dist, 0)
const gaps = [...report.snap, ...report.extend].map(r => r.gap).sort((a, b) => b - a)

console.log('=== 修整报告 ===')
console.log(`闭合路径拆成     : ${loopSegs} 段`)
console.log(`孤立块接回主网   : ${report.snap.length + report.extend.length} 处`)
console.log(`  · 直接吸附     : ${report.snap.length}`)
console.log(`  · 补连接段     : ${report.extend.length}`)
console.log(`  · 太远丢弃     : ${report.skipped.length}` + (report.skipped.length ? ' ' + JSON.stringify(report.skipped.slice(0, 8)) : ''))
console.log(`路口切分新增边   : ${splitCount}`)
console.log(`清理             : 自环 ${droppedSelf}, 重复边 ${droppedDup}`)
console.log('')
console.log(`节点 / 边        : ${nodes.length} / ${edges.length}`)
console.log(`连通块数         : ${comps}  ${comps === 1 ? '<-- 全连通 OK' : '<-- 仍有孤立'}`)
console.log(`自环             : ${selfLoops}  ${selfLoops ? '<-- 有问题' : 'OK'}`)
console.log(`孤立节点         : ${isolated}`)
console.log(`断头节点(度1)    : ${deadEnds}`)
console.log(`路宽             : 统一 ${ROAD_WIDTH} m`)
console.log(`总里程           : ${totalLen} m`)
if (gaps.length) console.log(`连接跨度 最大/中位: ${gaps[0]} / ${gaps[Math.floor(gaps.length/2)]} m`)
