import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZipArchive, crc32, parseZipArchive } from './zip';

test('crc32 matches standard IEEE 802.3 vector for "123456789"', () => {
  const data = new TextEncoder().encode('123456789');
  assert.equal(crc32(data), 0xcbf43926);
});

test('buildZipArchive generates valid local headers, central directory, and EOCD', async () => {
  const zip = buildZipArchive([
    { path: 'README.md', data: '# Hello PS3\n' },
    { path: '.github/workflows/build-pkg.yml', data: 'name: Build\n' },
  ]);

  // Local file header signature PK\x03\x04
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);

  // EOCD signature PK\x05\x06 at length - 22
  const eocdOffset = zip.length - 22;
  assert.equal(zip[eocdOffset], 0x50);
  assert.equal(zip[eocdOffset + 1], 0x4b);
  assert.equal(zip[eocdOffset + 2], 0x05);
  assert.equal(zip[eocdOffset + 3], 0x06);

  // Total entries = 2
  assert.equal(zip[eocdOffset + 10], 2);

  // Round-trip parseZipArchive
  const parsed = await parseZipArchive(zip);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].path, 'README.md');
  assert.equal(parsed[0].text, '# Hello PS3\n');
  assert.equal(parsed[1].path, '.github/workflows/build-pkg.yml');
  assert.equal(parsed[1].text, 'name: Build\n');
});
