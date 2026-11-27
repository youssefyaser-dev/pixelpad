import { test } from 'node:test';
import assert from 'node:assert/strict';
import { create, get, set, line, rectPoints, ellipsePoints, paint, fill, mirror, rotate, history, encode, decode } from '../src/canvas.js';

const pal = 'abcdefghijklmnop'.split('');
const show = (s) => Array.from({ length: s.h }, (_, y) => s.px.slice(y * s.w, y * s.w + s.w).join('')).join('/');

test('set is immutable and ignores out of bounds', () => {
  const s = create(3, 3), t = set(s, 1, 1, 5);
  assert.equal(get(s, 1, 1), 0); assert.equal(get(t, 1, 1), 5);
  assert.equal(set(s, 9, 9, 1), s);
  assert.equal(get(s, -1, 0), -1);
});

test('bresenham lines', () => {
  assert.deepEqual(line(0, 0, 3, 0), [[0, 0], [1, 0], [2, 0], [3, 0]]);
  assert.deepEqual(line(0, 0, 3, 3).length, 4);
  assert.deepEqual(line(3, 0, 0, 0)[0], [3, 0]);
  const l = line(0, 0, 5, 2); assert.equal(l.length, 6);
  assert.deepEqual(l[l.length - 1], [5, 2]);
  assert.deepEqual(line(2, 2, 2, 2), [[2, 2]]);
});

test('rectangles outline and filled', () => {
  assert.equal(rectPoints(0, 0, 3, 3, false).length, 12);
  assert.equal(rectPoints(3, 3, 0, 0, true).length, 16);
});

test('ellipse stays inside its box and is symmetric', () => {
  const pts = ellipsePoints(0, 0, 8, 8);
  assert.ok(pts.every(([x, y]) => x >= 0 && x <= 8 && y >= 0 && y <= 8));
  const key = new Set(pts.map((p) => p.join(',')));
  assert.ok(pts.every(([x, y]) => key.has(`${8 - x},${y}`) && key.has(`${x},${8 - y}`)));
});

test('paint draws a shape', () => {
  assert.equal(show(paint(create(3, 3), rectPoints(0, 0, 1, 1, true), 1)), '110/110/000');
  assert.equal(show(paint(create(2, 2), [[5, 5], [0, 0]], 2)), '20/00');
});

test('flood fill respects borders', () => {
  let s = paint(create(4, 4), rectPoints(1, 0, 1, 3, true), 1);
  assert.equal(show(fill(s, 0, 0, 2)), '2100/2100/2100/2100');
  assert.equal(show(fill(s, 3, 3, 3)), '0133/0133/0133/0133');
  assert.equal(fill(s, 0, 0, 0), s);
});

test('mirror and rotate', () => {
  const s = { w: 3, h: 2, px: [1, 2, 3, 4, 5, 6] };
  assert.equal(show(mirror(s, 'h')), '321/654');
  assert.equal(show(mirror(s, 'v')), '456/123');
  assert.equal(show(rotate(s)), '41/52/63');
  assert.deepEqual(rotate(rotate(rotate(rotate(s)))), s);
});

test('history undo and redo', () => {
  const h = history(); let s = create(2, 2);
  const a = set(s, 0, 0, 1); h.push(s); s = a;
  const b = set(s, 1, 1, 2); h.push(s); s = b;
  assert.ok(h.canUndo);
  s = h.undo(s); assert.deepEqual(s, a);
  s = h.undo(s); assert.deepEqual(s, create(2, 2));
  assert.equal(h.undo(s), s);
  s = h.redo(s); assert.deepEqual(s, a);
  h.push(s); assert.equal(h.canRedo, false);
});

test('run length code round trips', () => {
  const s = paint(create(8, 8), rectPoints(2, 2, 5, 5, true), 3);
  assert.deepEqual(decode(encode(s, pal), pal), s);
  assert.ok(encode(create(16, 16), pal).length < 20);
});

test('decode rejects bad codes', () => {
  assert.throws(() => decode('nope', pal));
  assert.throws(() => decode('2x2:3a', pal));
  assert.throws(() => decode('1x1:1z', ['a', 'b']));
});
