#!/usr/bin/env node
// A Sphragis payment signed with two post-quantum signatures, and the checks that refuse it when one bit changes.
//   node proof.mjs
// Uses the same payment code as the Sphragis node and wallet (chain/). Nothing is written to disk.
import { getRandomValues } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { encodeAddress } from './chain/address.js';
import { FORMS, checkHash, checkLattice, createKeys, decodePayment, keysAddress, signPayment } from './chain/payment.js';
import { COIN, NETWORKS, minFee } from './chain/rules.js';

const LATTICE_SIGNATURE = 3309; // ML-DSA-65; the SLH-DSA-SHA2-128s signature (7,856 bytes) comes after it

// Checks both signatures of `bytes` on `network`: what a node does before it takes a payment.
export function check(bytes, network) {
  const payment = decodePayment(bytes, network);
  const lattice = checkLattice(payment, network), hash = checkHash(payment, network);
  return { lattice, hash, accepted: lattice && hash };
}

// A copy of `bytes` with one bit flipped at `at`.
export const flip = (bytes, at) => { const copy = Uint8Array.from(bytes); copy[at] ^= 1; return copy; };

// Makes fresh keys, signs a payment on the testnet, then checks it and three changed copies of it.
export function prove({ network = NETWORKS.testnet, elsewhere = NETWORKS.mainnet } = {}) {
  const keys = createKeys(getRandomValues(new Uint8Array(32)), getRandomValues(new Uint8Array(48))) // the seed sizes the two schemes take;
  const to = encodeAddress(getRandomValues(new Uint8Array(32)));
  const started = performance.now();
  const bytes = signPayment(keys, { to, amount: COIN, fee: minFee(FORMS[1].size), nonce: 0 }, network);
  const signing = performance.now() - started;
  const signed = FORMS[1].signed; // the signatures start here
  return {
    from: keysAddress(keys), to, size: bytes.length, signed, signing,
    untouched: check(bytes, network),
    latticeFlipped: check(flip(bytes, signed + 100), network),
    hashFlipped: check(flip(bytes, signed + LATTICE_SIGNATURE + 100), network),
    elsewhere: check(bytes, elsewhere),
    network: network.name, elsewhereName: elsewhere.name,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) { // run, not imported
  const r = prove();
  const verdict = ({ lattice, hash, accepted }) =>
    `ML-DSA ${lattice ? 'valid' : 'INVALID'}, SLH-DSA ${hash ? 'valid' : 'INVALID'}  ->  ${accepted ? 'accepted' : 'REFUSED'}`;
  const n = x => x.toLocaleString('en-US');
  console.log(`
Sphragis: one payment, two post-quantum signatures

1. Fresh keys from random seeds. Their address:
   ${r.from}

2. A payment of 1 SPHR on ${r.network}, signed with both keys in ${(r.signing / 1000).toFixed(1)} s:
   ${n(r.size)} bytes: ${n(r.signed)} of payment and keys, ${n(LATTICE_SIGNATURE)} of ML-DSA-65 signature,
   ${n(r.size - r.signed - LATTICE_SIGNATURE)} of SLH-DSA-SHA2-128s signature.

3. Checked as it is:                     ${verdict(r.untouched)}
4. One bit flipped in the ML-DSA one:    ${verdict(r.latticeFlipped)}
5. One bit flipped in the SLH-DSA one:   ${verdict(r.hashFlipped)}
6. The untouched copy on ${r.elsewhereName}: ${verdict(r.elsewhere)}

Both signatures must be valid. Both cover the network's name, so a payment can't be replayed on another network.
`);
}
