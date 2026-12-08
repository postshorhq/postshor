// Deterministic secp256k1 Nothing-Up-My-Sleeve (NUMS) Public Key & EVM Address derivation.
// Zero private key is ever generated. Spending from this address requires solving the
// Elliptic Curve Discrete Logarithm Problem (ECDLP) on secp256k1 — i.e., Shor's algorithm.
import crypto from 'node:crypto';

const P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn;
const EXP = (P + 1n) / 4n; // P % 4 == 3, so sqrt(a) = a^((P+1)/4) mod P

function modPow(base, exp, mod) {
  let result = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    e >>= 1n;
    b = (b * b) % mod;
  }
  return result;
}

// Pure-JS Keccak-256 (Ethereum / EVM) — self-contained, zero external dependencies
const RC = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];
const ROTC = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 2, 14, 27, 41, 56, 8, 25, 43, 62, 18, 39, 61, 20, 44];
const PILN = [10, 7, 11, 17, 18, 3, 5, 16, 8, 21, 24, 4, 15, 23, 19, 13, 12, 2, 20, 14, 22, 9, 6, 1];
const MASK64 = 0xFFFFFFFFFFFFFFFFn;
const rotl64 = (x, n) => ((x << BigInt(n)) | (x >> BigInt(64 - n))) & MASK64;

export function keccak256(bytes) {
  const buf = typeof bytes === 'string' ? Buffer.from(bytes, 'utf8') : Buffer.from(bytes);
  const rate = 136; // 1088 bits
  const st = new Array(25).fill(0n);

  const paddedLen = Math.ceil((buf.length + 1) / rate) * rate;
  const padded = Buffer.alloc(paddedLen);
  buf.copy(padded);
  padded[buf.length] = 0x01; // Original Keccak padding (NOT SHA3 0x06)
  padded[paddedLen - 1] |= 0x80;

  for (let off = 0; off < paddedLen; off += rate) {
    for (let i = 0; i < rate / 8; i++) {
      st[i] ^= padded.readBigUInt64LE(off + i * 8);
    }
    for (let r = 0; r < 24; r++) {
      const bc = new Array(5).fill(0n);
      for (let i = 0; i < 5; i++) bc[i] = st[i] ^ st[i + 5] ^ st[i + 10] ^ st[i + 15] ^ st[i + 20];
      for (let i = 0; i < 5; i++) {
        const t = bc[(i + 4) % 5] ^ rotl64(bc[(i + 1) % 5], 1);
        for (let j = 0; j < 25; j += 5) st[j + i] ^= t;
      }
      let t = st[1];
      for (let i = 0; i < 24; i++) {
        const j = PILN[i];
        bc[0] = st[j];
        st[j] = rotl64(t, ROTC[i]);
        t = bc[0];
      }
      for (let j = 0; j < 25; j += 5) {
        for (let i = 0; i < 5; i++) bc[i] = st[j + i];
        for (let i = 0; i < 5; i++) st[j + i] ^= (~bc[(i + 1) % 5] & MASK64) & bc[(i + 2) % 5];
      }
      st[0] ^= RC[r];
    }
  }
  const out = Buffer.alloc(32);
  for (let i = 0; i < 4; i++) out.writeBigUInt64LE(st[i], i * 8);
  return out;
}

export function deriveNumsCanary(seed = 'POSTSHOR-CANARY-V1-ROBINHOOD-4663') {
  for (let counter = 0; counter < 10000; counter++) {
    const preimage = `${seed}:${counter}`;
    const xHex = crypto.createHash('sha256').update(preimage).digest('hex');
    const x = BigInt('0x' + xHex);
    if (x >= P) continue;
    const rhs = (modPow(x, 3n, P) + 7n) % P;
    const y = modPow(rhs, EXP, P);
    if ((y * y) % P === rhs) {
      // Pick even y for canonical compressed prefix 0x02
      const yEven = (y & 1n) === 0n ? y : P - y;
      const xBuf = Buffer.from(x.toString(16).padStart(64, '0'), 'hex');
      const yBuf = Buffer.from(yEven.toString(16).padStart(64, '0'), 'hex');
      const uncompressed64 = Buffer.concat([xBuf, yBuf]);
      const addrHash = keccak256(uncompressed64);
      const address = '0x' + addrHash.subarray(12).toString('hex');
      return {
        seed,
        counter,
        preimage,
        x: '0x' + xBuf.toString('hex'),
        y: '0x' + yBuf.toString('hex'),
        compressedPubKey: '0x02' + xBuf.toString('hex'),
        uncompressedPubKey: '0x04' + uncompressed64.toString('hex'),
        address,
        curveEquationCheck: ((yEven * yEven) % P) === rhs,
      };
    }
  }
  throw new Error('Failed to derive NUMS point');
}
