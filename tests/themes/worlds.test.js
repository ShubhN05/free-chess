import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { THEMES, validateTheme, loadTheme, worldPath, worldFiles } from '../../themes/index.js';

const importer = path => import(new URL(path, new URL('../../themes/index.js', import.meta.url)));
const castle = () => loadTheme('worlds', 'wizard-castle', importer);

test('every world folder is listed, and its files exist and are small', async () => {
  const folders = readdirSync('themes/worlds');
  assert.deepEqual(folders.sort(), [...THEMES.worlds].sort());
  for (const id of THEMES.worlds) {
    const world = await loadTheme('worlds', id, importer);
    assert.equal(world.id, id);
    const files = worldFiles(world);
    assert.equal(files.length, 15, '12 pieces, board, room, preview');
    let total = 0;
    for (const file of files) {
      const path = worldPath(world, file);
      assert.equal(readFileSync(path).toString('latin1', 8, 12), 'WEBP', path);
      total += statSync(path).size;
    }
    assert.ok(total < 800000, `${total} bytes`);
  }
});

test('picture sizes in the world match the real files', async () => {
  const world = await castle();
  for (const side of ['w', 'b']) {
    for (const piece of Object.values(world.pieces[side])) {
      const file = readFileSync(worldPath(world, piece.file));
      // A WebP with transparency keeps its size in the VP8X block.
      assert.equal(file.toString('latin1', 12, 16), 'VP8X', piece.file);
      assert.equal(file.readUIntLE(24, 3) + 1, piece.width, piece.file);
      assert.equal(file.readUIntLE(27, 3) + 1, piece.height, piece.file);
    }
  }
});

test('the six pieces differ in height in the expected order', async () => {
  const { pieces } = await castle();
  for (const side of ['w', 'b']) {
    const tall = [...'KQBNRP'].map(kind => pieces[side][kind].tall);
    assert.deepEqual(tall, [...tall].sort((a, b) => b - a), side);
    assert.equal(new Set(tall).size, 6);
  }
});

test('a missing or broken world means the classic board', async () => {
  assert.equal(await loadTheme('worlds', 'classic', importer), null);
  assert.equal(await loadTheme('worlds', 'nope', importer), null);
  assert.equal(await loadTheme('worlds', 'wizard-castle', async () => { throw new Error('gone'); }), null);
  assert.equal(await loadTheme('worlds', 'wizard-castle', async () => ({ default: {} })), null);
});

test('a world may only name plain picture files of its own folder', async () => {
  const world = await castle();
  assert.equal(validateTheme('worlds', world), true);
  for (const bad of ['../walnut/x.webp', 'a/b.webp', 'http://x/y.webp', 'x.svg', '', 'X.webp', 3]) {
    assert.equal(validateTheme('worlds', { ...world, board: bad }), false, String(bad));
    const pieces = { ...world.pieces, w: { ...world.pieces.w, K: { ...world.pieces.w.K, file: bad } } };
    assert.equal(validateTheme('worlds', { ...world, pieces }), false, String(bad));
  }
});

test('odd numbers and colours are refused', async () => {
  const world = await castle();
  for (const change of [
    { margin: 0.4 }, { margin: -0.1 }, { margin: '0.05' },
    { sparks: { w: 'orange', b: '#aa66ff' } }, { pieces: { w: world.pieces.w } },
    { pieces: { ...world.pieces, b: { ...world.pieces.b, P: { ...world.pieces.b.P, tall: 9 } } } },
    { pieces: { ...world.pieces, b: { ...world.pieces.b, P: { ...world.pieces.b.P, width: 0 } } } },
  ]) assert.equal(validateTheme('worlds', { ...world, ...change }), false, JSON.stringify(change));
});
