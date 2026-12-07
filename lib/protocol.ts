export type RoomMode = 1 | 2 | 4;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomConfig {
  templateId?: string;
  hasFrame: boolean;
  holes?: Rect[];
  slots: number;
}

export type Msg =
  | { t: 'hello'; name: string }
  | { t: 'roster'; peers: string[]; mode: RoomMode }
  | ({ t: 'config' } & RoomConfig)
  | { t: 'frame'; png: ArrayBuffer }
  | { t: 'start' }
  | { t: 'round'; i: number; single?: boolean }
  | { t: 'shot'; i: number; img: ArrayBuffer }
  | { t: 'end' }
  | { t: 'error'; code: 'room-full' | 'session-started'; message: string };

const MAX_SHOT_BYTES = 600 * 1024;
const MAX_FRAME_BYTES = 5 * 1024 * 1024;
const MAX_SLOTS = 8;

function toArrayBuffer(value: unknown, maxBytes: number): ArrayBuffer | null {
  if (value instanceof ArrayBuffer) {
    if (value.byteLength === 0 || value.byteLength > maxBytes) return null;
    return value;
  }
  if (ArrayBuffer.isView(value)) {
    if (value.byteLength === 0 || value.byteLength > maxBytes) return null;
    const copy = new Uint8Array(value.byteLength);
    copy.set(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    return copy.buffer;
  }
  return null;
}

function isValidRect(value: unknown): value is Rect {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.x === 'number' &&
    Number.isFinite(r.x) &&
    r.x >= 0 &&
    typeof r.y === 'number' &&
    Number.isFinite(r.y) &&
    r.y >= 0 &&
    typeof r.w === 'number' &&
    Number.isFinite(r.w) &&
    r.w > 0 &&
    typeof r.h === 'number' &&
    Number.isFinite(r.h) &&
    r.h > 0
  );
}

export function parseMsg(data: unknown): Msg | null {
  if (typeof data !== 'object' || data === null) return null;
  const raw = data as Record<string, unknown>;
  if (typeof raw.t !== 'string') return null;

  switch (raw.t) {
    case 'hello': {
      if (typeof raw.name !== 'string' || raw.name.length > 64) return null;
      return { t: 'hello', name: raw.name };
    }
    case 'roster': {
      if (raw.mode !== 1 && raw.mode !== 2 && raw.mode !== 4) return null;
      if (!Array.isArray(raw.peers) || raw.peers.length === 0 || raw.peers.length > 4) return null;
      if (!raw.peers.every((p) => typeof p === 'string' && p.length > 0 && p.length <= 128)) {
        return null;
      }
      return { t: 'roster', peers: raw.peers, mode: raw.mode };
    }
    case 'config': {
      if (typeof raw.hasFrame !== 'boolean') return null;
      if (
        typeof raw.slots !== 'number' ||
        !Number.isInteger(raw.slots) ||
        raw.slots < 1 ||
        raw.slots > MAX_SLOTS
      ) {
        return null;
      }
      if (raw.templateId !== undefined && typeof raw.templateId !== 'string') return null;
      let holes: Rect[] | undefined;
      if (raw.holes !== undefined) {
        if (!Array.isArray(raw.holes) || raw.holes.length > MAX_SLOTS) return null;
        if (!raw.holes.every(isValidRect)) return null;
        holes = raw.holes;
      }
      return {
        t: 'config',
        templateId: raw.templateId,
        hasFrame: raw.hasFrame,
        holes,
        slots: raw.slots,
      };
    }
    case 'frame': {
      const png = toArrayBuffer(raw.png, MAX_FRAME_BYTES);
      if (!png) return null;
      return { t: 'frame', png };
    }
    case 'start':
      return { t: 'start' };
    case 'round': {
      if (typeof raw.i !== 'number' || !Number.isInteger(raw.i) || raw.i < 0 || raw.i >= MAX_SLOTS) {
        return null;
      }
      if (raw.single !== undefined && typeof raw.single !== 'boolean') return null;
      return raw.single !== undefined ? { t: 'round', i: raw.i, single: raw.single } : { t: 'round', i: raw.i };
    }
    case 'shot': {
      if (typeof raw.i !== 'number' || !Number.isInteger(raw.i) || raw.i < 0 || raw.i >= MAX_SLOTS) {
        return null;
      }
      const img = toArrayBuffer(raw.img, MAX_SHOT_BYTES);
      if (!img) return null;
      return { t: 'shot', i: raw.i, img };
    }
    case 'end':
      return { t: 'end' };
    case 'error': {
      if (raw.code !== 'room-full' && raw.code !== 'session-started') return null;
      if (typeof raw.message !== 'string' || raw.message.length > 200) return null;
      return { t: 'error', code: raw.code, message: raw.message };
    }
    default:
      return null;
  }
}
