import assert from 'node:assert/strict';
import test from 'node:test';
import { detectHoles, type ImageDataLike } from '../lib/detectHoles.ts';

function createOpaqueImage(width: number, height: number): ImageDataLike {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 255;
    data[i * 4 + 1] = 255;
    data[i * 4 + 2] = 255;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

function carveHole(img: ImageDataLike, x: number, y: number, w: number, h: number) {
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) {
      const idx = (row * img.width + col) * 4;
      img.data[idx + 3] = 0;
    }
  }
}

test('detectHoles: frame 1 lubang', () => {
  const img = createOpaqueImage(100, 100);
  carveHole(img, 10, 15, 80, 60);

  const holes = detectHoles(img);
  assert.deepEqual(holes, [{ x: 10, y: 15, w: 80, h: 60 }]);
});

test('detectHoles: frame 4 lubang vertikal', () => {
  const img = createOpaqueImage(100, 200);
  const expected = [
    { x: 10, y: 10, w: 80, h: 35 },
    { x: 10, y: 55, w: 80, h: 35 },
    { x: 10, y: 100, w: 80, h: 35 },
    { x: 10, y: 145, w: 80, h: 35 },
  ];
  for (const r of expected) {
    carveHole(img, r.x, r.y, r.w, r.h);
  }

  const holes = detectHoles(img);
  assert.deepEqual(holes, expected);
});

test('detectHoles: frame 2x2 terurut baris lalu kiri ke kanan', () => {
  const img = createOpaqueImage(100, 100);
  carveHole(img, 55, 10, 35, 35); // top-right (carved first)
  carveHole(img, 10, 12, 35, 35); // top-left (slightly offset y)
  carveHole(img, 55, 55, 35, 35); // bottom-right
  carveHole(img, 10, 54, 35, 35); // bottom-left

  const holes = detectHoles(img);
  assert.deepEqual(holes, [
    { x: 10, y: 12, w: 35, h: 35 },
    { x: 55, y: 10, w: 35, h: 35 },
    { x: 10, y: 54, w: 35, h: 35 },
    { x: 55, y: 55, w: 35, h: 35 },
  ]);
});

test('detectHoles: frame tanpa lubang mengembalikan array kosong', () => {
  const img = createOpaqueImage(100, 100);
  const holes = detectHoles(img);
  assert.deepEqual(holes, []);
});

test('detectHoles: mengabaikan area transparan di bawah 2% luas frame', () => {
  const img = createOpaqueImage(100, 100);
  carveHole(img, 5, 5, 10, 10); // 100 px = 1% < 2%
  const holes = detectHoles(img);
  assert.deepEqual(holes, []);
});

test('detectHoles: pengurutan baris tetap konsisten saat 3 lubang bergeser bertahap', () => {
  const img = createOpaqueImage(150, 120);
  // Three holes on the same visual row with slight y offsets, plus one below
  carveHole(img, 100, 18, 30, 30);
  carveHole(img, 55, 14, 30, 30);
  carveHole(img, 10, 10, 30, 30);
  carveHole(img, 10, 70, 30, 30);

  const holes = detectHoles(img);
  assert.deepEqual(holes, [
    { x: 10, y: 10, w: 30, h: 30 },
    { x: 55, y: 14, w: 30, h: 30 },
    { x: 100, y: 18, w: 30, h: 30 },
    { x: 10, y: 70, w: 30, h: 30 },
  ]);
});

test('detectHoles: mengabaikan margin transparan luar yang menyentuh tepi gambar dan mendukung alpha < 64', () => {
  const img = createOpaqueImage(120, 120);
  // Carve outer transparent border (touches image edges)
  carveHole(img, 0, 0, 120, 10);
  carveHole(img, 0, 0, 10, 120);
  carveHole(img, 110, 0, 10, 120);
  carveHole(img, 0, 110, 120, 10);

  // Carve 2 interior holes, one with semi-transparent alpha = 47
  carveHole(img, 25, 25, 70, 30);
  for (let row = 65; row < 95; row++) {
    for (let col = 25; col < 95; col++) {
      img.data[(row * img.width + col) * 4 + 3] = 47;
    }
  }

  const holes = detectHoles(img);
  assert.deepEqual(holes, [
    { x: 25, y: 25, w: 70, h: 30 },
    { x: 25, y: 65, w: 70, h: 30 },
  ]);
});
