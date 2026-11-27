import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolvePath } from '../../tools/serve.mjs';

test('the server serves project files', () => {
  const root = path.resolve('.');
  assert.equal(resolvePath(root, '/'), path.join(root, 'index.html'));
  assert.equal(resolvePath(root, '/src/app.js?x=1'), path.join(root, 'src', 'app.js'));
});

test('the server stays inside the project', () => {
  const root = path.resolve('.');
  for (const url of ['/../secret', '/..%2f..%2fsecret', '/%2e%2e/%2e%2e/x', '/src/..%5c..%5cx',
    '/%E0%A4%A', '/.git/config', '/src/.hidden', '/C:/Windows/win.ini', '/a%00b'])
    assert.equal(resolvePath(root, url), null, url);
});
