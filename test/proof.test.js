import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prove } from '../proof.mjs';

test('the untouched payment is accepted; one flipped bit in either signature, or another network, refuses it', () => {
  const r = prove();
  assert.equal(r.size, 13_210);
  assert.deepEqual(r.untouched, { lattice: true, hash: true, accepted: true });
  assert.deepEqual(r.latticeFlipped, { lattice: false, hash: true, accepted: false });
  assert.deepEqual(r.hashFlipped, { lattice: true, hash: false, accepted: false });
  assert.deepEqual(r.elsewhere, { lattice: false, hash: false, accepted: false });
});

test('node proof.mjs prints the six steps', () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('../proof.mjs', import.meta.url))], { encoding: 'utf8' });
  assert.match(out, /3\. Checked as it is: +ML-DSA valid, SLH-DSA valid {2}-> {2}accepted/);
  assert.equal((out.match(/REFUSED/g) ?? []).length, 3);
});
