import type { Rect } from './protocol';

export interface DetectHolesOptions {
  alphaMax?: number;
  minArea?: number;
  maxHoles?: number;
}

export interface ImageDataLike {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export function detectHoles(img: ImageDataLike, opts: DetectHolesOptions = {}): Rect[] {
  const { width, height, data } = img;
  if (width <= 0 || height <= 0) return [];

  const alphaMax = opts.alphaMax ?? 64;
  const minArea = opts.minArea ?? width * height * 0.02;
  const maxHoles = opts.maxHoles ?? 8;

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const stack = new Int32Array(totalPixels);
  const rawBoxes: Rect[] = [];

  for (let start = 0; start < totalPixels; start++) {
    if (visited[start]) continue;
    if (data[start * 4 + 3] >= alphaMax) continue;

    let top = 0;
    stack[top++] = start;
    visited[start] = 1;

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    while (top > 0) {
      const idx = stack[--top];
      const x = idx % width;
      const y = (idx - x) / width;

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0) {
        const left = idx - 1;
        if (!visited[left] && data[left * 4 + 3] < alphaMax) {
          visited[left] = 1;
          stack[top++] = left;
        }
      }
      if (x + 1 < width) {
        const right = idx + 1;
        if (!visited[right] && data[right * 4 + 3] < alphaMax) {
          visited[right] = 1;
          stack[top++] = right;
        }
      }
      if (y > 0) {
        const up = idx - width;
        if (!visited[up] && data[up * 4 + 3] < alphaMax) {
          visited[up] = 1;
          stack[top++] = up;
        }
      }
      if (y + 1 < height) {
        const down = idx + width;
        if (!visited[down] && data[down * 4 + 3] < alphaMax) {
          visited[down] = 1;
          stack[top++] = down;
        }
      }
    }

    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const touchesBorder =
      minX === 0 || minY === 0 || maxX === width - 1 || maxY === height - 1;
    if (!touchesBorder && w * h >= minArea) {
      rawBoxes.push({ x: minX, y: minY, w, h });
    }
  }

  if (rawBoxes.length === 0) return [];

  const minHoleHeight = rawBoxes.reduce((acc, r) => Math.min(acc, r.h), rawBoxes[0].h);
  const rowTolerance = minHoleHeight * 0.5;

  const byY = [...rawBoxes].sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  const rows: Rect[][] = [];

  for (const box of byY) {
    const centerY = box.y + box.h / 2;
    const currentRow = rows[rows.length - 1];
    if (!currentRow) {
      rows.push([box]);
      continue;
    }
    const anchorY = currentRow[0].y + currentRow[0].h / 2;
    if (centerY - anchorY <= rowTolerance) {
      currentRow.push(box);
    } else {
      rows.push([box]);
    }
  }

  const ordered = rows.flatMap((row) => [...row].sort((a, b) => a.x - b.x));
  return ordered.slice(0, maxHoles);
}
