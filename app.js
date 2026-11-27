import { create, get, line, rectPoints, ellipsePoints, paint, fill, mirror, rotate, history, encode } from './src/canvas.js';

const $ = (id) => document.getElementById(id);
const SIZE = 16, KEYS = 'abcdefghijklmnop'.split('');
const PAL = ['#00000000', '#1d1640', '#5d275d', '#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#257179', '#29366f', '#3b5dc9', '#41a6f6', '#73eff7', '#f4f4f4', '#94b0c2', '#566c86'];
const TOOLS = ['pen', 'line', 'rect', 'box', 'oval', 'fill'];
let s = create(SIZE, SIZE), color = 3, tool = 'pen', start = null, down = false, preview = null;
const hist = history(), cv = $('cv'), ctx = cv.getContext('2d'); cv.width = cv.height = SIZE;

$('tools').innerHTML = TOOLS.map((t) => `<button data-t="${t}">${t}</button>`).join('');
$('pal').innerHTML = PAL.map((c, i) => `<button class="sw" data-c="${i}" style="background:${c === PAL[0] ? 'transparent' : c}" aria-label="colour ${i}"></button>`).join('');
function shape(a, b) { return { line: () => line(a[0], a[1], b[0], b[1]), rect: () => rectPoints(a[0], a[1], b[0], b[1], false), box: () => rectPoints(a[0], a[1], b[0], b[1], true), oval: () => ellipsePoints(a[0], a[1], b[0], b[1]) }[tool](); }
function draw() {
  const view = preview ?? s;
  ctx.clearRect(0, 0, SIZE, SIZE);
  view.px.forEach((c, i) => { if (c) { ctx.fillStyle = PAL[c]; ctx.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1); } });
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('on', b.dataset.t === tool));
  document.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', +b.dataset.c === color));
  $('code').textContent = encode(s, KEYS);
}
const cell = (e) => { const r = cv.getBoundingClientRect(); return [Math.floor(((e.clientX - r.left) / r.width) * SIZE), Math.floor(((e.clientY - r.top) / r.height) * SIZE)]; };
function commit(next) { hist.push(s); s = next; preview = null; draw(); }
cv.onpointerdown = (e) => {
  const p = cell(e); down = true; start = p; cv.setPointerCapture(e.pointerId);
  if (tool === 'fill') { commit(fill(s, p[0], p[1], color)); down = false; } else if (tool === 'pen') { hist.push(s); s = paint(s, [p], color); draw(); }
};
cv.onpointermove = (e) => {
  if (!down) return; const p = cell(e);
  if (tool === 'pen') { s = paint(s, line(start[0], start[1], p[0], p[1]), color); start = p; } else preview = paint(s, shape(start, p), color);
  draw();
};
cv.onpointerup = (e) => { if (!down) return; down = false; if (tool !== 'pen' && tool !== 'fill') commit(paint(s, shape(start, cell(e)), color)); };
$('tools').onclick = (e) => { if (e.target.dataset.t) { tool = e.target.dataset.t; draw(); } };
$('pal').onclick = (e) => { if (e.target.dataset.c) { color = +e.target.dataset.c; draw(); } };
$('undo').onclick = () => { s = hist.undo(s); draw(); }; $('redo').onclick = () => { s = hist.redo(s); draw(); };
$('flip').onclick = () => commit(mirror(s, 'h')); $('rot').onclick = () => commit(rotate(s)); $('clr').onclick = () => commit(create(SIZE, SIZE));
$('png').onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'sprite.png'; a.click(); };
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark'; };
window.__art = () => {
  let t = create(SIZE, SIZE);
  t = paint(t, ellipsePoints(3, 4, 12, 13), 3); t = paint(t, rectPoints(4, 5, 11, 12, true).filter(([x, y]) => (x - 7.5) ** 2 + (y - 8.5) ** 2 < 14), 4);
  t = paint(t, [[6, 7], [9, 7], [6, 8], [9, 8]], 13); t = paint(t, [[6, 8], [9, 8]], 1); t = paint(t, line(6, 11, 9, 11), 1); t = paint(t, line(8, 4, 10, 1), 7); t = paint(t, line(10, 1, 12, 2), 6);
  s = t; draw();
};
draw(); window.__ready = true;
