// A sprite is { w, h, px } where px is a flat array of palette indexes. Every operation returns a new sprite.
export const create = (w, h, fill = 0) => ({ w, h, px: Array(w * h).fill(fill) });
export const get = (s, x, y) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? -1 : s.px[y * s.w + x]);
export function set(s, x, y, c) {
  if (get(s, x, y) < 0) return s;
  const px = s.px.slice(); px[y * s.w + x] = c; return { ...s, px };
}

export function line(x0, y0, x1, y1) {
  const pts = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    pts.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
  return pts;
}

export function rectPoints(x0, y0, x1, y1, filled) {
  const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)], [c, d] = [Math.min(y0, y1), Math.max(y0, y1)], pts = [];
  for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) if (filled || x === a || x === b || y === c || y === d) pts.push([x, y]);
  return pts;
}

export function ellipsePoints(x0, y0, x1, y1) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2 + 0.5, ry = Math.abs(y1 - y0) / 2 + 0.5, pts = [];
  const inside = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
    if (inside(x, y) && !(inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1))) pts.push([x, y]);
  return pts;
}

export function paint(s, pts, c) {
  const px = s.px.slice();
  for (const [x, y] of pts) if (get(s, x, y) >= 0) px[y * s.w + x] = c;
  return { ...s, px };
}

export function fill(s, x, y, c) {
  const target = get(s, x, y);
  if (target < 0 || target === c) return s;
  const px = s.px.slice(), stack = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop();
    if (get({ ...s, px }, cx, cy) !== target) continue;
    px[cy * s.w + cx] = c;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return { ...s, px };
}

export function mirror(s, axis) {
  const px = s.px.slice();
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) px[y * s.w + x] = axis === 'h' ? s.px[y * s.w + (s.w - 1 - x)] : s.px[(s.h - 1 - y) * s.w + x];
  return { ...s, px };
}

export function rotate(s) {
  const px = Array(s.w * s.h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) px[x * s.h + (s.h - 1 - y)] = s.px[y * s.w + x];
  return { w: s.h, h: s.w, px };
}

export function history() {
  let past = [], future = [];
  return {
    push(s) { past.push(s); future = []; if (past.length > 100) past.shift(); },
    undo(cur) { if (!past.length) return cur; future.push(cur); return past.pop(); },
    redo(cur) { if (!future.length) return cur; past.push(cur); return future.pop(); },
    get canUndo() { return past.length > 0; }, get canRedo() { return future.length > 0; },
  };
}

// Run length encoding keeps the share code short for flat art: "3a2b" means a a a b b.
export function encode(s, palette) {
  let out = `${s.w}x${s.h}:`, i = 0;
  while (i < s.px.length) { let j = i; while (j < s.px.length && s.px[j] === s.px[i] && j - i < 99) j++; out += `${j - i}${palette[s.px[i]]}`; i = j; }
  return out;
}
export function decode(str, palette) {
  const m = /^(\d+)x(\d+):((?:\d+[a-z])*)$/.exec(str);
  if (!m) throw new Error('bad code');
  const [w, h] = [+m[1], +m[2]], px = [];
  for (const [, n, ch] of m[3].matchAll(/(\d+)([a-z])/g)) { const idx = palette.indexOf(ch); if (idx < 0) throw new Error('unknown colour'); for (let k = 0; k < +n; k++) px.push(idx); }
  if (px.length !== w * h) throw new Error('size mismatch');
  return { w, h, px };
}
