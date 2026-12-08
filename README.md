# POSTSHOR

In 1994, Peter Shor proved that quantum period-finding breaks the discrete logarithm problem in polynomial time. Every outgoing ECDSA signature from an EVM wallet permanently reveals its secp256k1 public key on-chain. POSTSHOR makes that exposure visible — and offers a way out.

**Live site:** https://postshor.xyz

## What it does

- **Read-only exposure scan.** Paste any public `0x` address (no wallet connect, no signature). POSTSHOR finds the first outgoing transaction, recovers the exposed public key, and shows exactly which transaction revealed it, with the supporting facts printed next to every claim.
- **Exposure proofs.** Verifiable proof pages and downloadable certificate cards for scanned addresses.
- **Merkle-WOTS migration.** `contracts/PostShorAccount.sol` is a 151-line Solidity account that spends with hash-based Winternitz one-time signatures (Merkle-WOTS+C) instead of ECDSA — no hidden abelian period for a quantum adversary to find.
- **Meridian Canary.** A trustless NUMS point on Robinhood Chain (chainId 4663) generated from a public seed. No private key was ever generated; only solving the discrete logarithm can move it.

## Repository layout

- `server.mjs` — the site's Node server (public pages, scan API, admin console, site-mode gate).
- `public/` — the public site: scanner UI, proof pages, contracts registry, docs.
- `contracts/PostShorAccount.sol` — the Merkle-WOTS+C account contract.
- `lib/` — NUMS canary derivation and its verification test.

## Run it locally

```bash
npm install
cp config.example.json config.json
ADMIN_PASSWORD='choose-a-strong-one' node server.mjs
```

Configuration is single-source: ticker, contract address, socials, and site mode (LIVE / MAINTENANCE / DEVELOPMENT) are all set from the admin console at `/admin` — no rebuilds.

## Honesty notes

- **Not externally audited.** The Merkle-WOTS account is experimental. Test with small amounts only.
- L2 gas still uses an ECDSA helper; spending authority is strictly WOTS + `nextLeafIndex`.
- The scanner is read-only. It never asks for a signature, a seed phrase, or a private key — never paste secret material into any web form.

Not affiliated with Robinhood Markets, Pons, or Peter W. Shor. Open utility protocol, not financial advice.
