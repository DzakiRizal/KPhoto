import { StripTemplate } from '../data/templates';
import { Rect, RoomMode } from './protocol';

export interface ComposeStripInput {
  mode: RoomMode;
  peers: string[];
  shotsByRound: Array<Record<string, ArrayBuffer | undefined>>;
  template?: StripTemplate;
  customFrame?: {
    png: ArrayBuffer;
    holes: Rect[];
  };
  includeDate?: boolean;
}

function getSubcells(rect: Rect, mode: RoomMode): Rect[] {
  if (mode === 1) {
    return [rect];
  }
  if (mode === 2) {
    const halfW = rect.w / 2;
    return [
      { x: rect.x, y: rect.y, w: halfW, h: rect.h },
      { x: rect.x + halfW, y: rect.y, w: halfW, h: rect.h },
    ];
  }
  const halfW = rect.w / 2;
  const halfH = rect.h / 2;
  return [
    { x: rect.x, y: rect.y, w: halfW, h: halfH },
    { x: rect.x + halfW, y: rect.y, w: halfW, h: halfH },
    { x: rect.x, y: rect.y + halfH, w: halfW, h: halfH },
    { x: rect.x + halfW, y: rect.y + halfH, w: halfW, h: halfH },
  ];
}

function drawCoverBitmap(
  ctx: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  target: Rect
) {
  const imgRatio = bitmap.width / bitmap.height;
  const boxRatio = target.w / target.h;
  let sx = 0;
  let sy = 0;
  let sw = bitmap.width;
  let sh = bitmap.height;

  if (imgRatio > boxRatio) {
    sw = bitmap.height * boxRatio;
    sx = (bitmap.width - sw) / 2;
  } else {
    sh = bitmap.width / boxRatio;
    sy = (bitmap.height - sh) / 2;
  }

  ctx.drawImage(bitmap, sx, sy, sw, sh, target.x, target.y, target.w, target.h);
}

export function drawPattern(
  ctx: CanvasRenderingContext2D,
  pattern: StripTemplate['pattern'],
  canvasW: number,
  canvasH: number
) {
  ctx.save();
  if (pattern === 'dots') {
    ctx.fillStyle = 'rgba(120, 113, 108, 0.22)';
    for (let x = 24; x < canvasW; x += 32) {
      for (let y = 24; y < canvasH; y += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'stripes') {
    ctx.fillStyle = 'rgba(120, 113, 108, 0.12)';
    for (let x = 0; x < canvasW; x += 30) {
      ctx.fillRect(x, 0, 4, canvasH);
    }
  } else if (pattern === 'grid') {
    ctx.strokeStyle = 'rgba(120, 113, 108, 0.14)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < canvasW; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvasH);
      ctx.stroke();
    }
    for (let y = 0; y < canvasH; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvasW, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

async function decodeShots(
  shotsByRound: Array<Record<string, ArrayBuffer | undefined>>,
  peers: string[]
): Promise<Map<string, ImageBitmap>> {
  const decoded = new Map<string, ImageBitmap>();
  const tasks: Promise<void>[] = [];

  shotsByRound.forEach((roundMap, roundIdx) => {
    peers.forEach((peerId) => {
      const buf = roundMap?.[peerId];
      if (!buf) return;
      const key = `${roundIdx}:${peerId}`;
      tasks.push(
        createImageBitmap(new Blob([buf], { type: 'image/jpeg' }))
          .then((bmp) => {
            decoded.set(key, bmp);
          })
          .catch(() => {
            // Skip corrupted shot gracefully
          })
      );
    });
  });

  await Promise.all(tasks);
  return decoded;
}

export async function composeStrip(input: ComposeStripInput): Promise<HTMLCanvasElement> {
  const { mode, peers, shotsByRound, template, customFrame, includeDate = true } = input;
  const decodedShots = await decodeShots(shotsByRound, peers);
  let frameBitmap: ImageBitmap | null = null;

  try {
    if (customFrame) {
      frameBitmap = await createImageBitmap(
        new Blob([customFrame.png], { type: 'image/png' })
      );
      const canvas = document.createElement('canvas');
      canvas.width = frameBitmap.width;
      canvas.height = frameBitmap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D tidak tersedia.');

      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      customFrame.holes.forEach((hole, roundIdx) => {
        const subcells = getSubcells(hole, mode);
        ctx.save();
        ctx.beginPath();
        ctx.rect(hole.x, hole.y, hole.w, hole.h);
        ctx.clip();

        subcells.forEach((cell, peerIdx) => {
          const peerId = peers[peerIdx];
          const bmp = peerId ? decodedShots.get(`${roundIdx}:${peerId}`) : undefined;
          if (bmp) {
            drawCoverBitmap(ctx, bmp, cell);
          } else {
            ctx.fillStyle = 'rgba(120, 113, 108, 0.16)';
            ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
          }
        });
        ctx.restore();
      });

      ctx.drawImage(frameBitmap, 0, 0);
      return canvas;
    }

    if (!template) {
      throw new Error('Templat atau frame tidak tersedia.');
    }

    const slotCount =
      template.layout === '1x4'
        ? 4
        : template.layout === '1x3'
          ? 3
          : template.layout === '2x2'
            ? 4
            : 1;
    const isGrid = template.layout === '2x2';
    const cols = isGrid ? 2 : 1;
    const rows = isGrid ? 2 : slotCount;

    const canvasW = 1080;
    const pad = 54;
    const gap = 28;
    const footerH = 120;
    const cellW = (canvasW - pad * 2 - (cols - 1) * gap) / cols;
    const cellH = isGrid
      ? Math.round(cellW * (260 / 320))
      : Math.round(cellW * (300 / 420));
    const canvasH = pad * 2 + rows * cellH + (rows - 1) * gap + footerH;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D tidak tersedia.');

    ctx.fillStyle = template.frameBg;
    ctx.fillRect(0, 0, canvasW, canvasH);
    drawPattern(ctx, template.pattern, canvasW, canvasH);

    for (let i = 0; i < slotCount; i++) {
      const col = isGrid ? i % 2 : 0;
      const row = isGrid ? Math.floor(i / 2) : i;
      const slotRect: Rect = {
        x: pad + col * (cellW + gap),
        y: pad + row * (cellH + gap),
        w: cellW,
        h: cellH,
      };

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(slotRect.x, slotRect.y, slotRect.w, slotRect.h, 12);
      ctx.clip();

      const subcells = getSubcells(slotRect, mode);
      subcells.forEach((cell, peerIdx) => {
        const peerId = peers[peerIdx];
        const bmp = peerId ? decodedShots.get(`${i}:${peerId}`) : undefined;
        if (bmp) {
          drawCoverBitmap(ctx, bmp, cell);
        } else {
          ctx.fillStyle = 'rgba(120, 113, 108, 0.14)';
          ctx.fillRect(cell.x, cell.y, cell.w, cell.h);
        }
      });

      ctx.restore();
    }

    ctx.fillStyle = template.frameText;
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const dateStr = includeDate
      ? ` · ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}`
      : '';
    ctx.fillText(`${template.caption}${dateStr}`, canvasW / 2, canvasH - 48);

    return canvas;
  } finally {
    decodedShots.forEach((bmp) => bmp.close());
    frameBitmap?.close();
  }
}
