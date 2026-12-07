export const ROOM_TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_TOKEN_LENGTH = 6;

const ROOM_TOKEN_REGEX = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

export function generateRoomToken(): string {
  const bytes = new Uint8Array(ROOM_TOKEN_LENGTH);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < ROOM_TOKEN_LENGTH; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = '';
  for (let i = 0; i < ROOM_TOKEN_LENGTH; i++) {
    token += ROOM_TOKEN_ALPHABET[bytes[i] % ROOM_TOKEN_ALPHABET.length];
  }
  return token;
}

export function normalizeRoomToken(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_TOKEN_LENGTH);
}

export function isValidRoomToken(token: string): boolean {
  return ROOM_TOKEN_REGEX.test(token);
}
