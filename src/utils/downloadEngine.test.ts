import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeByteRanges,
  computeCrc32Hex,
  detectFormatFromFilename,
  formatBytes,
  formatEtaSeconds,
  formatSpeedBps,
  mergeOrderedChunks,
} from './downloadEngine';

test('detectFormatFromFilename identifies PKG, ISO, ZIP, P3T, PUP, ROM, and 7Z formats', () => {
  assert.equal(detectFormatFromFilename('webMAN_MOD_1.47.46.pkg'), 'PKG');
  assert.equal(detectFormatFromFilename('Grand_Theft_Auto_V.iso'), 'ISO');
  assert.equal(detectFormatFromFilename('RetroArch_PS3.zip'), 'ZIP');
  assert.equal(detectFormatFromFilename('Obsidian_Wave.p3t'), 'P3T');
  assert.equal(detectFormatFromFilename('HFW_4.91.2_PS3UPDAT.PUP'), 'PUP');
  assert.equal(detectFormatFromFilename('SuperMarioWorld.sfc'), 'ROM');
  assert.equal(detectFormatFromFilename('archive.7z'), '7Z');
});

test('computeByteRanges splits remaining bytes cleanly across threads from offset', () => {
  const segs = computeByteRanges(2_000_000, 4, 500_000);
  assert.equal(segs.length, 4);
  assert.equal(segs[0].start, 500_000);
  assert.equal(segs[segs.length - 1].end, 1_999_999);
  for (let i = 1; i < segs.length; i++) {
    assert.equal(segs[i].start, segs[i - 1].end + 1);
  }
});

test('mergeOrderedChunks and CRC32/formatters work deterministically', () => {
  const merged = mergeOrderedChunks([new Uint8Array([0x31, 0x32, 0x33]), new Uint8Array([0x34, 0x35, 0x36, 0x37, 0x38, 0x39])]);
  assert.equal(computeCrc32Hex(merged), 'CBF43926');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatSpeedBps(2 * 1024 * 1024), '2.00 MB/s');
  assert.equal(formatEtaSeconds(125), '00:02:05');
});
