import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLOBAL_DAT_SYSTEMS,
  parseClrMameProDat,
  parseHomebrewCatalogJson,
  parsePs3TdbText,
  rankGlobalCatalog,
} from './globalCatalogSync.ts';

test('parsePs3TdbText parses and deduplicates regional PS3 titles favoring USA/EUR', () => {
  const sample = [
    'TITLES = https://www.gametdb.com',
    'BLJM61019 = Grand Theft Auto V',
    'BLES01807 = Grand Theft Auto V',
    'BLUS31156 = Grand Theft Auto V',
    'BCES01584 = The Last of Us',
  ].join('\n');

  const items = parsePs3TdbText(sample);
  assert.equal(items.length, 2);
  const gta = items.find((i) => i.title.includes('Grand Theft Auto V'));
  assert.ok(gta);
  assert.equal(gta.titleId, 'BLUS31156');
  assert.equal(gta.region, 'USA');
});

test('parseHomebrewCatalogJson extracts live .pkg entries with download URLs and icons', () => {
  const sample = JSON.stringify({
    DATA: {
      'https://github.com/theheroGAC/2ship2harkinian/releases/download/1.01/2Ship2Harkinian-PS3.pkg': {
        title_id: 'SH2HPS300',
        name: '2 Ship 2 Harkinian',
        version: '1.01',
        size: 12996080,
        homebrew_category: 'Games',
        developer: 'theheroGAC',
        min_fw: '3.40',
        cover_url: 'https://example.com/icon.png',
      },
    },
  });

  const items = parseHomebrewCatalogJson(sample);
  assert.equal(items.length, 1);
  assert.equal(items[0].titleId, 'SH2HPS300');
  assert.equal(items[0].category, 'homebrew-games');
  assert.equal(items[0].downloadUrl?.endsWith('.pkg'), true);
  assert.equal(items[0].coverImage, 'https://example.com/icon.png');
});

test('parseClrMameProDat deduplicates multi-region PS2 entries and attaches Libretro cover URL', () => {
  const sampleDat = `
clrmamepro (
\tname "Sony - PlayStation 2"
)
game (
\tname "God of War (Japan)"
\tregion "Japan"
\tserial "SLPM-66185"
\trom ( name "God of War (Japan).iso" size 4481286144 crc 11111111 serial "SLPM-66185" )
)
game (
\tname "God of War (USA)"
\tregion "USA"
\tserial "SCUS-97399"
\trom ( name "God of War (USA).iso" size 4481286144 crc 22222222 serial "SCUS-97399" )
)
`;
  const ps2Spec = GLOBAL_DAT_SYSTEMS.find((s) => s.id === 'ps2')!;
  const items = parseClrMameProDat(sampleDat, ps2Spec);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'God of War');
  assert.equal(items[0].titleId, 'SCUS97399');
  assert.equal(items[0].region, 'USA');
  assert.ok(items[0].coverImage?.includes('/api/covers/libretro?'));
});

test('rankGlobalCatalog surfaces famous games and live URLs first', () => {
  const items = parsePs3TdbText([
    'AAAA00001 = AAA Random Title',
    'BCES00510 = God of War III',
  ].join('\n'));
  const ranked = rankGlobalCatalog(items);
  assert.equal(ranked[0].title, 'God of War III');
});
