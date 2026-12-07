import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMsg } from '../lib/protocol.ts';

test('parseMsg: menerima pesan valid (hello, roster, config, round, shot, end, error)', () => {
  assert.deepEqual(parseMsg({ t: 'hello', name: 'Peserta' }), { t: 'hello', name: 'Peserta' });
  assert.deepEqual(parseMsg({ t: 'roster', peers: ['a', 'b'], mode: 2 }), {
    t: 'roster',
    peers: ['a', 'b'],
    mode: 2,
  });
  assert.deepEqual(
    parseMsg({
      t: 'config',
      hasFrame: true,
      holes: [{ x: 10, y: 10, w: 100, h: 80 }],
      slots: 1,
    }),
    {
      t: 'config',
      templateId: undefined,
      hasFrame: true,
      holes: [{ x: 10, y: 10, w: 100, h: 80 }],
      slots: 1,
    }
  );
  assert.deepEqual(parseMsg({ t: 'round', i: 2 }), { t: 'round', i: 2 });
  assert.deepEqual(parseMsg({ t: 'round', i: 1, single: true }), { t: 'round', i: 1, single: true });
  assert.deepEqual(parseMsg({ t: 'end' }), { t: 'end' });
  assert.deepEqual(parseMsg({ t: 'error', code: 'room-full', message: 'Penuh' }), {
    t: 'error',
    code: 'room-full',
    message: 'Penuh',
  });
});

test('parseMsg: mengonversi Uint8Array menjadi ArrayBuffer pada shot dan frame', () => {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const shot = parseMsg({ t: 'shot', i: 0, img: bytes });
  assert.ok(shot && shot.t === 'shot');
  assert.ok(shot.img instanceof ArrayBuffer);
  assert.equal(shot.img.byteLength, 4);

  const frame = parseMsg({ t: 'frame', png: bytes });
  assert.ok(frame && frame.t === 'frame');
  assert.ok(frame.png instanceof ArrayBuffer);
  assert.equal(frame.png.byteLength, 4);
});

test('parseMsg: menolak shot > 600 KB dan frame > 5 MB', () => {
  const bigShot = new ArrayBuffer(600 * 1024 + 1);
  assert.equal(parseMsg({ t: 'shot', i: 0, img: bigShot }), null);

  const bigFrame = new ArrayBuffer(5 * 1024 * 1024 + 1);
  assert.equal(parseMsg({ t: 'frame', png: bigFrame }), null);

  assert.equal(parseMsg({ t: 'shot', i: 0, img: new ArrayBuffer(0) }), null);
});

test('parseMsg: menolak roster, config, atau round yang tidak valid', () => {
  assert.equal(parseMsg(null), null);
  assert.equal(parseMsg({ t: 'unknown' }), null);
  assert.equal(parseMsg({ t: 'roster', peers: [], mode: 2 }), null);
  assert.equal(parseMsg({ t: 'roster', peers: ['a', 'b', 'c', 'd', 'e'], mode: 4 }), null);
  assert.equal(parseMsg({ t: 'roster', peers: ['a'], mode: 3 }), null);
  assert.equal(parseMsg({ t: 'round', i: -1 }), null);
  assert.equal(parseMsg({ t: 'round', i: 8 }), null);
  assert.equal(
    parseMsg({ t: 'config', hasFrame: true, holes: [{ x: -1, y: 0, w: 10, h: 10 }], slots: 1 }),
    null
  );
});
