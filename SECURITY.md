# Security Policy

## Experimental & Unaudited Software Warning

`contracts/PostShorAccount.sol`, `contracts/PostShorAccountFactory.sol`, and the accompanying Merkle-WOTS+C client tooling (`public/js/wots-browser.js`) are **experimental** and have **not yet undergone an independent third-party security audit**.

- Test with small amounts only. Never deposit funds you cannot afford to lose.
- On-chain migration activates only once `PostShorAccountFactory` is deployed and published on [https://postshor.xyz/contracts](https://postshor.xyz/contracts).
- L2 gas fees on Robinhood Chain still require an ECDSA helper/relayer; spending authority is enforced strictly by the WOTS+C signature and sequential on-chain `nextLeafIndex`.
- The read-only scanner never requests a wallet signature, seed phrase, or private key. Never paste secret key material into any web form or issue report.

## Reporting a Vulnerability

Do **not** open a public GitHub issue for an unpatched security vulnerability.

Please report vulnerabilities privately using **GitHub Private Vulnerability Reporting**:

- [https://github.com/postshorhq/postshor/security/advisories/new](https://github.com/postshorhq/postshor/security/advisories/new)

When submitting a report, include:

- The affected component or file path (for example, `contracts/PostShorAccount.sol`, `public/js/wots-browser.js`, or `server.mjs`).
- A clear description of the vulnerability and potential impact.
- Minimal reproduction steps or a proof-of-concept test case (using test values only — never real private keys or mnemonics).

## Scope

### In scope

- Smart contracts: `contracts/PostShorAccount.sol` and `contracts/PostShorAccountFactory.sol`
- Client-side cryptographic derivation and signing: `public/js/wots-browser.js` and `scripts/compile.mjs`
- NUMS canary derivation: `lib/nums-canary.mjs`
- Server and API validation/authentication logic: `server.mjs`

### Out of scope

- Third-party RPC endpoints, block explorers, or external DEX/token contracts
- Compromised user browsers, extensions, or local machines
- Theoretical quantum attacks against secp256k1 itself (which POSTSHOR is designed to demonstrate and help users migrate away from)
