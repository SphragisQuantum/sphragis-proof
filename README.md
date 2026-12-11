# sphragis-proof

![Two locks on one stone: every Sphragis payment carries two post-quantum signatures](assets/banner.webp)

A small, self-contained demonstration of how a Sphragis payment is signed with two post-quantum signatures, and how
the checks refuse it when a single bit changes. It uses the same payment code as the Sphragis node and wallet.

```sh
git clone https://github.com/SphragisQuantum/sphragis-proof.git
cd sphragis-proof
node proof.mjs        # Node.js 22 or later, nothing to install
node --test           # the same steps, as tests
```

## What it shows

1. It makes a fresh pair of keys from random seeds and prints the address they give.
2. It signs a payment of 1 SPHR on the testnet, `sphragis-testnet-1`, with both keys, and prints the sizes: 13,210
   bytes, of which 3,309 are the ML-DSA-65 signature and 7,856 the SLH-DSA-SHA2-128s signature.
3. It checks both signatures. Both are valid, so the payment is accepted.
4. It flips 1 bit in the ML-DSA signature. That signature fails, so the payment is refused.
5. It flips 1 bit in the SLH-DSA signature. That signature fails, so the payment is refused.
6. It checks the untouched payment as if it were on the mainnet, `sphragis-mainnet-1`. Both signatures fail, because
   the network's name and genesis id are part of what is signed. A payment can't be replayed on another network.

Nothing is written to disk. The seeds and secret keys exist in memory for the length of the run.

## Why two signatures

- **ML-DSA-65** (FIPS 204) is lattice-based. Its signatures are fairly small and quick to check.
- **SLH-DSA-SHA2-128s** (FIPS 205) is hash-based. Its security rests on SHA-256 alone, which is very well studied.

A payment is accepted when both signatures are valid, and refused otherwise. To forge one, someone would have to break
both schemes at once. [two-signatures](https://github.com/SphragisQuantum/two-signatures) explains the choice, and
[sphragis.sbs/proof](https://sphragis.sbs/proof) runs the same check in a browser.

## Files

- `proof.mjs`: the demonstration. `prove()` and `check()` are exported for the tests.
- `chain/`: the payment, address and rules code, copied from
  [sphragis-chain](https://github.com/SphragisQuantum/sphragis-chain).
- `clavis/vendor/`: the post-quantum and hash libraries by Paul Miller, copied unchanged (see THIRD-PARTY-NOTICES.md).
- `test/`: `node --test`.
