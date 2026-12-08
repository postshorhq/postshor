// Browser-local & Node-compatible Keccak-256 WOTS+C (67 chains, W=16),
// height-10 (1,024-leaf) Merkle tree, and CREATE2 predictor matching
// contracts/PostShorAccount.sol and contracts/PostShorAccountFactory.sol.
// Zero seed bytes ever leave browser memory.

import {
  WOTS_PARAMS,
  CONTRACT_SELECTORS,
  POSTSHOR_ACCOUNT_CREATION_CODE,
} from './contract-params.generated.js';

export { WOTS_PARAMS, CONTRACT_SELECTORS, POSTSHOR_ACCOUNT_CREATION_CODE };

const WORDS = [
  'abelian','algebra','archive','axiom','basis','bell','binary','bound','bridge','canary',
  'chain','cipher','closure','cobalt','compact','congruent','coset','curve','cycle','datum',
  'degree','delta','derive','digest','direct','discrete','domain','dual','eigen','element',
  'elliptic','entropy','epoch','euler','factor','field','finite','fourier','frame','gauss',
  'group','grover','hash','height','hilbert','index','integer','invert','ivory','keccak',
  'kernel','lattice','leaf','ledger','lemma','limit','linear','log','matrix','meridian',
  'merkle','metric','modal','modular','monoid','murray','nibble','node','nonce','norm',
  'nums','optic','orbit','order','origin','parity','period','phase','photon','plane',
  'point','prime','prism','proof','pulse','quantum','qubit','radix','range','ratio',
  'record','reduce','retire','revoke','ring','root','santa','scalar','seal','sector',
  'seed','series','shift','shor','siam','sigma','signal','slate','space','spectrum',
  'state','stride','sum','tensor','theorem','token','trace','tree','unit','vault',
  'vector','verify','wave','weight','width','window','winter','zero',
];

const textEncoder = new TextEncoder();

// 32-bit lane-split Keccak-256 (original Ethereum padding 0x01..0x80)
const RC_LO = new Int32Array([
  0x00000001, 0x00008082, 0x0000808a, 0x80008000 | 0,
  0x0000808b, 0x80000001 | 0, 0x80008081 | 0, 0x00008009,
  0x0000008a, 0x00000088, 0x80008009 | 0, 0x8000000a | 0,
  0x8000808b | 0, 0x0000008b, 0x00008089, 0x00008003,
  0x00008002, 0x00000080, 0x0000800a, 0x8000000a | 0,
  0x80008081 | 0, 0x00008080, 0x80000001 | 0, 0x80008008 | 0,
]);

const RC_HI = new Int32Array([
  0x00000000, 0x00000000, 0x80000000 | 0, 0x80000000 | 0,
  0x00000000, 0x00000000, 0x80000000 | 0, 0x80000000 | 0,
  0x00000000, 0x00000000, 0x00000000, 0x00000000,
  0x00000000, 0x80000000 | 0, 0x80000000 | 0, 0x80000000 | 0,
  0x80000000 | 0, 0x80000000 | 0, 0x00000000, 0x80000000 | 0,
  0x80000000 | 0, 0x80000000 | 0, 0x00000000, 0x80000000 | 0,
]);

const ROTC = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 2, 14, 27, 41, 56, 8, 25, 43, 62, 18, 39, 61, 20, 44];
const PILN = [10, 7, 11, 17, 18, 3, 5, 16, 8, 21, 24, 4, 15, 23, 19, 13, 12, 2, 20, 14, 22, 9, 6, 1];

// Reusable scratch buffers for Keccak-f[1600]
const _st = new Int32Array(50);
const _bc = new Int32Array(10);
const _singleBlock = new Uint8Array(136);

function keccakF1600(st) {
  const bc = _bc;
  for (let round = 0; round < 24; round++) {
    // Theta
    for (let i = 0; i < 10; i += 2) {
      bc[i] = st[i] ^ st[i + 10] ^ st[i + 20] ^ st[i + 30] ^ st[i + 40];
      bc[i + 1] = st[i + 1] ^ st[i + 11] ^ st[i + 21] ^ st[i + 31] ^ st[i + 41];
    }
    for (let i = 0; i < 5; i++) {
      const i2 = i * 2;
      const prev = ((i + 4) % 5) * 2;
      const next = ((i + 1) % 5) * 2;
      const nLo = bc[next];
      const nHi = bc[next + 1];
      const tLo = bc[prev] ^ ((nLo << 1) | (nHi >>> 31));
      const tHi = bc[prev + 1] ^ ((nHi << 1) | (nLo >>> 31));
      for (let j = 0; j < 50; j += 10) {
        st[j + i2] ^= tLo;
        st[j + i2 + 1] ^= tHi;
      }
    }

    // Rho & Pi
    let tLo = st[2];
    let tHi = st[3];
    for (let i = 0; i < 24; i++) {
      const j = PILN[i] * 2;
      const r = ROTC[i];
      const cLo = st[j];
      const cHi = st[j + 1];
      if (r < 32) {
        st[j] = (tLo << r) | (tHi >>> (32 - r));
        st[j + 1] = (tHi << r) | (tLo >>> (32 - r));
      } else {
        const k = r - 32;
        st[j] = (tHi << k) | (tLo >>> (32 - k));
        st[j + 1] = (tLo << k) | (tHi >>> (32 - k));
      }
      tLo = cLo;
      tHi = cHi;
    }

    // Chi
    for (let j = 0; j < 50; j += 10) {
      for (let i = 0; i < 10; i++) bc[i] = st[j + i];
      for (let i = 0; i < 5; i++) {
        const i0 = i * 2;
        const i1 = ((i + 1) % 5) * 2;
        const i2 = ((i + 2) % 5) * 2;
        st[j + i0] ^= (~bc[i1]) & bc[i2];
        st[j + i0 + 1] ^= (~bc[i1 + 1]) & bc[i2 + 1];
      }
    }

    // Iota
    st[0] ^= RC_LO[round];
    st[1] ^= RC_HI[round];
  }
}

function absorbBlock(st, buf, off) {
  for (let i = 0; i < 17; i++) {
    const o = off + i * 8;
    const i2 = i * 2;
    st[i2] ^= buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16) | (buf[o + 3] << 24);
    st[i2 + 1] ^= buf[o + 4] | (buf[o + 5] << 8) | (buf[o + 6] << 16) | (buf[o + 7] << 24);
  }
}

function squeeze32(st, out, outOff = 0) {
  for (let i = 0; i < 4; i++) {
    const lo = st[i * 2];
    const hi = st[i * 2 + 1];
    const base = outOff + i * 8;
    out[base] = lo & 0xff;
    out[base + 1] = (lo >>> 8) & 0xff;
    out[base + 2] = (lo >>> 16) & 0xff;
    out[base + 3] = (lo >>> 24) & 0xff;
    out[base + 4] = hi & 0xff;
    out[base + 5] = (hi >>> 8) & 0xff;
    out[base + 6] = (hi >>> 16) & 0xff;
    out[base + 7] = (hi >>> 24) & 0xff;
  }
}

export function keccak256Bytes(input, out = new Uint8Array(32)) {
  const bytes = typeof input === 'string' ? textEncoder.encode(input) : input;
  const len = bytes.length;
  const st = _st;
  st.fill(0);

  let off = 0;
  while (off + 136 <= len) {
    absorbBlock(st, bytes, off);
    keccakF1600(st);
    off += 136;
  }

  const rem = len - off;
  const blk = _singleBlock;
  blk.fill(0);
  if (rem > 0) blk.set(bytes.subarray(off, len), 0);
  blk[rem] = 0x01;
  blk[135] |= 0x80;
  absorbBlock(st, blk, 0);
  keccakF1600(st);
  squeeze32(st, out, 0);
  return out;
}

// Fast allocation-free Keccak-256 for fixed inputs < 136 bytes (e.g., 35-byte chain step, 64-byte Merkle node)
function keccak256ShortInto(bytes, len, out, outOff = 0) {
  const st = _st;
  st.fill(0);
  const blk = _singleBlock;
  blk.fill(0);
  for (let i = 0; i < len; i++) blk[i] = bytes[i];
  blk[len] = 0x01;
  blk[135] |= 0x80;
  absorbBlock(st, blk, 0);
  keccakF1600(st);
  squeeze32(st, out, outOff);
}

const HEX_LUT = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

export function bytesToHex(bytes, withPrefix = true) {
  let s = withPrefix ? '0x' : '';
  for (let i = 0; i < bytes.length; i++) s += HEX_LUT[bytes[i]];
  return s;
}

export function hexToBytes(hex) {
  const clean = String(hex || '').replace(/^0x/i, '').trim();
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hex string');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function keccak256Hex(input) {
  return bytesToHex(keccak256Bytes(input), true);
}

export function concatBytes(...arrays) {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of arrays) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

export function normalizeBytes32(hexOrBytes, label = 'bytes32') {
  if (hexOrBytes instanceof Uint8Array) {
    if (hexOrBytes.length !== 32) throw new Error(`${label} must be 32 bytes`);
    return hexOrBytes;
  }
  const clean = String(hexOrBytes || '').replace(/^0x/i, '').toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(clean)) {
    throw new Error(`${label} must be a 32-byte hex string`);
  }
  return hexToBytes(clean);
}

export function normalizeAddress(addr, label = 'address') {
  const clean = String(addr || '').trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(clean)) {
    throw new Error(`${label} must be a 20-byte 0x address`);
  }
  return clean;
}

export function padAddressToBytes32Hex(addr) {
  if (!addr) return '0x' + '0'.repeat(64);
  const clean = String(addr).replace(/^0x/i, '').toLowerCase();
  if (clean.length === 64 && /^[0-9a-f]{64}$/.test(clean)) return '0x' + clean;
  if (clean.length === 40 && /^[0-9a-f]{40}$/.test(clean)) return '0x' + clean.padStart(64, '0');
  throw new Error('Invalid address or bytes32 origin');
}

function encodeUint256BE(val) {
  let v = typeof val === 'bigint' ? val : BigInt(val);
  if (v < 0n) throw new Error('uint256 cannot be negative');
  const out = new Uint8Array(32);
  for (let i = 31; i >= 0 && v > 0n; i--) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

function encodeAddressWord(addr) {
  const clean = normalizeAddress(addr);
  const out = new Uint8Array(32);
  out.set(hexToBytes(clean), 12);
  return out;
}

export function canonJson(v) {
  if (Array.isArray(v)) return '[' + v.map(canonJson).join(',') + ']';
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canonJson(v[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}

export function generate24Words() {
  const r = new Uint32Array(24);
  crypto.getRandomValues(r);
  return [...r].map((v) => WORDS[v % WORDS.length]).join(' ');
}

export function deriveMasterSeed(mnemonic) {
  const normalized = String(mnemonic || '').trim().replace(/\s+/g, ' ');
  if (!normalized) throw new Error('Mnemonic cannot be empty');
  return keccak256Bytes('POSTSHOR:WOTS:V1:' + normalized);
}

// Reusable scratch buffers for WOTS+C key derivation & signing
const _skInput = new Uint8Array(38); // seed32 + uint32BE(leafIdx) + uint16BE(chainIdx)
const _chainBuf = new Uint8Array(35); // cur32 + uint16BE(chainIdx) + uint8(step)
const _merklePair = new Uint8Array(64);

function deriveChainSecretInto(seed32, leafIdx, chainIdx, out32) {
  _skInput.set(seed32, 0);
  _skInput[32] = (leafIdx >>> 24) & 0xff;
  _skInput[33] = (leafIdx >>> 16) & 0xff;
  _skInput[34] = (leafIdx >>> 8) & 0xff;
  _skInput[35] = leafIdx & 0xff;
  _skInput[36] = (chainIdx >>> 8) & 0xff;
  _skInput[37] = chainIdx & 0xff;
  keccak256ShortInto(_skInput, 38, out32, 0);
}

// Matches PostShorAccount.sol lines 115 & 130:
// cur = keccak256(abi.encodePacked(cur, uint16(chainIdx), uint8(step)))
function chainHashInPlace(cur32, chainIdx, fromStep, toStep) {
  _chainBuf.set(cur32, 0);
  _chainBuf[32] = (chainIdx >>> 8) & 0xff;
  _chainBuf[33] = chainIdx & 0xff;
  for (let step = fromStep + 1; step <= toStep; step++) {
    _chainBuf[34] = step & 0xff;
    keccak256ShortInto(_chainBuf, 35, _chainBuf, 0);
  }
  cur32.set(_chainBuf.subarray(0, 32), 0);
}

function computeLeafHashInto(seed32, leafIdx, pkBuf, out32) {
  const totalChains = WOTS_PARAMS.TOTAL_CHAINS;
  const maxStep = WOTS_PARAMS.W - 1;
  const tmp = new Uint8Array(32);
  for (let chainIdx = 0; chainIdx < totalChains; chainIdx++) {
    deriveChainSecretInto(seed32, leafIdx, chainIdx, tmp);
    chainHashInPlace(tmp, chainIdx, 0, maxStep);
    pkBuf.set(tmp, chainIdx * 32);
  }
  keccak256Bytes(pkBuf, out32);
}

export function predictAccountCreate2({
  factoryAddress = null,
  initialRoot,
  treeHeight = WOTS_PARAMS.DEFAULT_TREE_HEIGHT,
  originMigratedFrom = '0x' + '0'.repeat(64),
  salt = '0x' + '0'.repeat(64),
}) {
  const rootBytes = normalizeBytes32(initialRoot, 'initialRoot');
  const originBytes = normalizeBytes32(padAddressToBytes32Hex(originMigratedFrom), 'originMigratedFrom');
  const saltBytes = normalizeBytes32(salt, 'salt');
  const heightWord = encodeUint256BE(treeHeight);

  const creationBase = hexToBytes(POSTSHOR_ACCOUNT_CREATION_CODE);
  const creationCode = concatBytes(creationBase, rootBytes, heightWord, originBytes);
  const initCodeHashBytes = keccak256Bytes(creationCode);
  const initCodeHash = bytesToHex(initCodeHashBytes, true);

  const predictCalldata =
    CONTRACT_SELECTORS.predictAccount +
    bytesToHex(concatBytes(rootBytes, heightWord, originBytes, saltBytes), false);

  let predictedAccount = null;
  if (factoryAddress && /^0x[0-9a-fA-F]{40}$/.test(String(factoryAddress).trim())) {
    const factoryClean = normalizeAddress(factoryAddress, 'factoryAddress');
    if (factoryClean !== '0x' + '0'.repeat(40)) {
      const prefix = new Uint8Array([0xff]);
      const create2Preimage = concatBytes(prefix, hexToBytes(factoryClean), saltBytes, initCodeHashBytes);
      const create2Hash = keccak256Bytes(create2Preimage);
      predictedAccount = bytesToHex(create2Hash.subarray(12, 32), true);
    }
  }

  return {
    initCodeHash,
    predictedAccount,
    predictCalldata,
  };
}

export function encodeCreateAccountCalldata({
  initialRoot,
  treeHeight = WOTS_PARAMS.DEFAULT_TREE_HEIGHT,
  originMigratedFrom = '0x' + '0'.repeat(64),
  salt = '0x' + '0'.repeat(64),
}) {
  const rootBytes = normalizeBytes32(initialRoot, 'initialRoot');
  const originBytes = normalizeBytes32(padAddressToBytes32Hex(originMigratedFrom), 'originMigratedFrom');
  const saltBytes = normalizeBytes32(salt, 'salt');
  const heightWord = encodeUint256BE(treeHeight);
  return (
    CONTRACT_SELECTORS.createAccount +
    bytesToHex(concatBytes(rootBytes, heightWord, originBytes, saltBytes), false)
  );
}

export async function verifyPredictAccountOnChain(provider, factoryAddress, params) {
  const local = predictAccountCreate2({ ...params, factoryAddress });
  if (!local.predictedAccount) {
    throw new Error('Factory address is required to verify predictAccount on-chain');
  }
  const raw = await provider.request({
    method: 'eth_call',
    params: [{ to: normalizeAddress(factoryAddress), data: local.predictCalldata }, 'latest'],
  });
  const clean = String(raw || '').replace(/^0x/i, '').toLowerCase();
  if (clean.length !== 64) {
    throw new Error('Unexpected predictAccount eth_call return payload');
  }
  const onChainAddr = '0x' + clean.slice(24);
  if (onChainAddr !== local.predictedAccount) {
    throw new Error(`CREATE2 mismatch: local=${local.predictedAccount}, factory=${onChainAddr}`);
  }
  return onChainAddr;
}

export async function deriveMerkleWotsTree(
  mnemonic,
  {
    treeHeight = WOTS_PARAMS.DEFAULT_TREE_HEIGHT,
    factoryAddress = null,
    originMigratedFrom = null,
    salt = null,
    onProgress = null,
  } = {}
) {
  const h = Number(treeHeight);
  if (!Number.isInteger(h) || h < 1 || h > WOTS_PARAMS.MAX_TREE_HEIGHT) {
    throw new Error(`Invalid treeHeight ${treeHeight}: must be 1..${WOTS_PARAMS.MAX_TREE_HEIGHT}`);
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const seed32 = deriveMasterSeed(mnemonic);
  const totalKeys = 1 << h;
  const leafLayer = new Uint8Array(totalKeys * 32);
  const pkBuf = new Uint8Array(WOTS_PARAMS.TOTAL_CHAINS * 32);
  const tmpLeaf = new Uint8Array(32);

  for (let leaf = 0; leaf < totalKeys; leaf++) {
    computeLeafHashInto(seed32, leaf, pkBuf, tmpLeaf);
    leafLayer.set(tmpLeaf, leaf * 32);
    if ((leaf & 31) === 31 || leaf + 1 === totalKeys) {
      if (onProgress) onProgress(leaf + 1, totalKeys);
      if (leaf + 1 < totalKeys) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  }

  const levels = [leafLayer];
  let cur = leafLayer;
  let count = totalKeys;
  const tmpNode = new Uint8Array(32);

  while (count > 1) {
    const nextCount = count >> 1;
    const nextLayer = new Uint8Array(nextCount * 32);
    for (let i = 0; i < nextCount; i++) {
      const leftOff = i * 64;
      _merklePair.set(cur.subarray(leftOff, leftOff + 64), 0);
      keccak256ShortInto(_merklePair, 64, tmpNode, 0);
      nextLayer.set(tmpNode, i * 32);
    }
    levels.push(nextLayer);
    cur = nextLayer;
    count = nextCount;
  }

  const merkleRoot = bytesToHex(levels[levels.length - 1], true);
  const leaf0PubHash = bytesToHex(leafLayer.subarray(0, 32), true);
  const originHex = padAddressToBytes32Hex(originMigratedFrom);
  const saltHex = salt
    ? bytesToHex(normalizeBytes32(salt, 'salt'), true)
    : bytesToHex(keccak256Bytes(concatBytes(hexToBytes(merkleRoot), hexToBytes(originHex))), true);

  const create2 = predictAccountCreate2({
    factoryAddress,
    initialRoot: merkleRoot,
    treeHeight: h,
    originMigratedFrom: originHex,
    salt: saltHex,
  });

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    mnemonic: String(mnemonic).trim().replace(/\s+/g, ' '),
    params: { ...WOTS_PARAMS, treeHeight: h, totalKeys },
    treeHeight: h,
    totalKeys,
    nextLeafIndex: 0,
    leaf0PubHash,
    merkleRoot,
    levels,
    originMigratedFrom: originHex,
    salt: saltHex,
    initCodeHash: create2.initCodeHash,
    predictedAccount: create2.predictedAccount,
    factoryAddress: factoryAddress ? normalizeAddress(factoryAddress) : null,
    durationMs: Math.round(t1 - t0),
  };
}

export function getMerkleProof(treeOrLevels, leafIdx) {
  const levels = Array.isArray(treeOrLevels) ? treeOrLevels : treeOrLevels?.levels;
  if (!Array.isArray(levels) || levels.length < 2) {
    throw new Error('Invalid Merkle tree levels');
  }
  const treeHeight = levels.length - 1;
  const totalLeaves = 1 << treeHeight;
  if (!Number.isInteger(leafIdx) || leafIdx < 0 || leafIdx >= totalLeaves) {
    throw new Error(`leafIdx ${leafIdx} out of range 0..${totalLeaves - 1}`);
  }
  const proof = [];
  let idx = leafIdx;
  for (let h = 0; h < treeHeight; h++) {
    const sib = idx ^ 1;
    const off = sib * 32;
    proof.push(bytesToHex(levels[h].subarray(off, off + 32), true));
    idx >>= 1;
  }
  return proof;
}

export function computeExecuteCallHash(chainId, accountAddress, leafIdx, target, valueWei, dataHex = '0x') {
  const dataBytes = hexToBytes(dataHex || '0x');
  const dataHash = keccak256Bytes(dataBytes);
  const encoded = concatBytes(
    encodeUint256BE(chainId),
    encodeAddressWord(accountAddress),
    encodeUint256BE(leafIdx),
    encodeUint256BE(0),
    encodeAddressWord(target),
    encodeUint256BE(valueWei),
    dataHash
  );
  return bytesToHex(keccak256Bytes(encoded), true);
}

export function computeRotateRootDigest(chainId, accountAddress, leafIdx, newRoot) {
  const encoded = concatBytes(
    encodeUint256BE(chainId),
    encodeAddressWord(accountAddress),
    encodeUint256BE(leafIdx),
    encodeUint256BE(1),
    normalizeBytes32(newRoot, 'newRoot')
  );
  return bytesToHex(keccak256Bytes(encoded), true);
}

export function signDigestWots(mnemonic, treeOrLevels, leafIdx, digestHex) {
  const digest = normalizeBytes32(digestHex, 'digest');
  const seed32 = deriveMasterSeed(mnemonic);
  const { W, MSG_CHAINS, CHK_CHAINS, TOTAL_CHAINS } = WOTS_PARAMS;
  const maxNibble = W - 1;

  const sig = new Array(TOTAL_CHAINS);
  let checksum = 0;
  const cur = new Uint8Array(32);

  for (let i = 0; i < MSG_CHAINS; i++) {
    const byteVal = digest[i >> 1];
    const d = (i & 1) === 0 ? (byteVal >> 4) : (byteVal & 0x0f);
    checksum += maxNibble - d;
    deriveChainSecretInto(seed32, leafIdx, i, cur);
    if (d > 0) chainHashInPlace(cur, i, 0, d);
    sig[i] = bytesToHex(cur, true);
  }

  for (let j = 0; j < CHK_CHAINS; j++) {
    const shift = (CHK_CHAINS - 1 - j) * 4;
    const d = (checksum >> shift) & 0x0f;
    const chainIdx = MSG_CHAINS + j;
    deriveChainSecretInto(seed32, leafIdx, chainIdx, cur);
    if (d > 0) chainHashInPlace(cur, chainIdx, 0, d);
    sig[chainIdx] = bytesToHex(cur, true);
  }

  return {
    leafIdx,
    digest: bytesToHex(digest, true),
    checksum,
    wotsSig: sig,
    merkleProof: getMerkleProof(treeOrLevels, leafIdx),
  };
}

export function verifyWotsAndMerkleLocal(merkleRootHex, digestHex, leafIdx, wotsSig, merkleProof) {
  const expectedRoot = bytesToHex(normalizeBytes32(merkleRootHex, 'merkleRoot'), true);
  const digest = normalizeBytes32(digestHex, 'digest');
  const { W, MSG_CHAINS, CHK_CHAINS, TOTAL_CHAINS } = WOTS_PARAMS;
  const maxNibble = W - 1;

  if (!Array.isArray(wotsSig) || wotsSig.length !== TOTAL_CHAINS) {
    return { ok: false, reason: `Expected ${TOTAL_CHAINS} WOTS signature elements` };
  }
  if (!Array.isArray(merkleProof) || merkleProof.length === 0 || merkleProof.length > WOTS_PARAMS.MAX_TREE_HEIGHT) {
    return { ok: false, reason: 'Invalid Merkle proof length' };
  }

  const pkBuf = new Uint8Array(TOTAL_CHAINS * 32);
  let checksum = 0;
  const cur = new Uint8Array(32);

  for (let i = 0; i < MSG_CHAINS; i++) {
    const byteVal = digest[i >> 1];
    const d = (i & 1) === 0 ? (byteVal >> 4) : (byteVal & 0x0f);
    checksum += maxNibble - d;
    cur.set(normalizeBytes32(wotsSig[i], `wotsSig[${i}]`), 0);
    if (d < maxNibble) chainHashInPlace(cur, i, d, maxNibble);
    pkBuf.set(cur, i * 32);
  }

  for (let j = 0; j < CHK_CHAINS; j++) {
    const shift = (CHK_CHAINS - 1 - j) * 4;
    const d = (checksum >> shift) & 0x0f;
    const chainIdx = MSG_CHAINS + j;
    cur.set(normalizeBytes32(wotsSig[chainIdx], `wotsSig[${chainIdx}]`), 0);
    if (d < maxNibble) chainHashInPlace(cur, chainIdx, d, maxNibble);
    pkBuf.set(cur, chainIdx * 32);
  }

  let node = keccak256Bytes(pkBuf);
  let idx = leafIdx;
  const nextNode = new Uint8Array(32);

  for (let h = 0; h < merkleProof.length; h++) {
    const sibling = normalizeBytes32(merkleProof[h], `merkleProof[${h}]`);
    if ((idx & 1) === 0) {
      _merklePair.set(node, 0);
      _merklePair.set(sibling, 32);
    } else {
      _merklePair.set(sibling, 0);
      _merklePair.set(node, 32);
    }
    keccak256ShortInto(_merklePair, 64, nextNode, 0);
    node = new Uint8Array(nextNode);
    idx >>= 1;
  }

  const computedRoot = bytesToHex(node, true);
  if (computedRoot !== expectedRoot) {
    return {
      ok: false,
      computedRoot,
      expectedRoot,
      checksum,
      reason: 'WOTS+C / Merkle root mismatch: signature or payload was altered.',
    };
  }
  return { ok: true, computedRoot, expectedRoot, checksum };
}

// Local browser lab certificate signer & verifier using real leaf-0 WOTS+C over canonical Keccak-256 JSON
export async function createSignedSampleCertificate(oldAddress, wotsInfo) {
  const payload = {
    protocol: 'POSTSHOR-CERT-V1',
    chainId: 4663,
    network: 'Robinhood Chain',
    mode: 'SIMULATION',
    oldAddress: String(oldAddress || '').toLowerCase(),
    destinationAccount: wotsInfo.predictedAccount || '(pending factory deploy)',
    merkleRoot: wotsInfo.merkleRoot,
    treeHeight: wotsInfo.treeHeight,
    nextLeafIndex: 0,
    retiredAssets: ['NVDA', 'SPY', 'TSLA'],
    revokedApprovals: 2,
    issuedAt: new Date().toISOString(),
  };
  const digest = keccak256Hex(canonJson(payload));
  const wotsProof = signDigestWots(wotsInfo.mnemonic, wotsInfo.levels, 0, digest);
  return {
    ...payload,
    digest,
    wotsLeafIndex: wotsProof.leafIdx,
    wotsSig: wotsProof.wotsSig,
    merkleProof: wotsProof.merkleProof,
  };
}

export async function verifyCertificateObject(cert) {
  if (!cert || typeof cert !== 'object' || !cert.digest) {
    return { ok: false, reason: 'Missing digest field' };
  }
  const { digest, wotsLeafIndex, wotsSig, merkleProof, ...body } = cert;
  const recomputed = keccak256Hex(canonJson(body));
  if (recomputed !== digest) {
    return {
      ok: false,
      recomputed,
      expected: digest,
      reason: 'Canonical Keccak-256 JSON digest mismatch: at least one byte was altered.',
    };
  }
  if (!Array.isArray(wotsSig) || !Array.isArray(merkleProof)) {
    return { ok: false, reason: 'Missing WOTS+C signature or Merkle proof' };
  }
  const wotsCheck = verifyWotsAndMerkleLocal(
    body.merkleRoot,
    digest,
    Number(wotsLeafIndex || 0),
    wotsSig,
    merkleProof
  );
  if (!wotsCheck.ok) {
    return {
      ok: false,
      recomputed,
      expected: digest,
      reason: wotsCheck.reason,
    };
  }
  return { ok: true, recomputed, expected: digest, computedRoot: wotsCheck.computedRoot };
}

export function verifyWotsAndMerkleWithTrace(merkleRootHex, digestHex, leafIdx, wotsSig, merkleProof) {
  const expectedRoot = bytesToHex(normalizeBytes32(merkleRootHex, 'merkleRoot'), true);
  const digest = normalizeBytes32(digestHex, 'digest');
  const { W, MSG_CHAINS, CHK_CHAINS, TOTAL_CHAINS } = WOTS_PARAMS;
  const maxNibble = W - 1;

  if (!Array.isArray(wotsSig) || wotsSig.length !== TOTAL_CHAINS) {
    return { ok: false, reason: `Expected ${TOTAL_CHAINS} WOTS signature elements` };
  }
  if (!Array.isArray(merkleProof) || merkleProof.length === 0 || merkleProof.length > WOTS_PARAMS.MAX_TREE_HEIGHT) {
    return { ok: false, reason: 'Invalid Merkle proof length' };
  }

  const pkBuf = new Uint8Array(TOTAL_CHAINS * 32);
  let checksum = 0;
  const cur = new Uint8Array(32);
  const messageNibbles = [];
  const checksumNibbles = [];
  const sampleSet = new Set([0, 1, 2, 63, 64, 65, 66]);
  const chainSamples = [];
  let totalChainStepsRun = 0;

  for (let i = 0; i < MSG_CHAINS; i++) {
    const byteVal = digest[i >> 1];
    const d = (i & 1) === 0 ? (byteVal >> 4) : (byteVal & 0x0f);
    messageNibbles.push(d);
    checksum += maxNibble - d;
    const sigBytes = normalizeBytes32(wotsSig[i], `wotsSig[${i}]`);
    cur.set(sigBytes, 0);
    const stepsRun = maxNibble - d;
    totalChainStepsRun += stepsRun;
    if (d < maxNibble) chainHashInPlace(cur, i, d, maxNibble);
    pkBuf.set(cur, i * 32);
    if (sampleSet.has(i)) {
      chainSamples.push({
        chainIdx: i,
        kind: 'msg',
        nibble: d,
        stepsRun,
        sigWord: bytesToHex(sigBytes, true),
        recoveredPkWord: bytesToHex(cur, true),
      });
    }
  }

  for (let j = 0; j < CHK_CHAINS; j++) {
    const shift = (CHK_CHAINS - 1 - j) * 4;
    const d = (checksum >> shift) & 0x0f;
    checksumNibbles.push(d);
    const chainIdx = MSG_CHAINS + j;
    const sigBytes = normalizeBytes32(wotsSig[chainIdx], `wotsSig[${chainIdx}]`);
    cur.set(sigBytes, 0);
    const stepsRun = maxNibble - d;
    totalChainStepsRun += stepsRun;
    if (d < maxNibble) chainHashInPlace(cur, chainIdx, d, maxNibble);
    pkBuf.set(cur, chainIdx * 32);
    if (sampleSet.has(chainIdx)) {
      chainSamples.push({
        chainIdx,
        kind: 'chk',
        nibble: d,
        stepsRun,
        sigWord: bytesToHex(sigBytes, true),
        recoveredPkWord: bytesToHex(cur, true),
      });
    }
  }

  let node = keccak256Bytes(pkBuf);
  const recoveredLeafHash = bytesToHex(node, true);
  let idx = leafIdx;
  const nextNode = new Uint8Array(32);
  const merkleSteps = [];

  for (let h = 0; h < merkleProof.length; h++) {
    const sibling = normalizeBytes32(merkleProof[h], `merkleProof[${h}]`);
    const side = (idx & 1) === 0 ? 'left' : 'right';
    if (side === 'left') {
      _merklePair.set(node, 0);
      _merklePair.set(sibling, 32);
    } else {
      _merklePair.set(sibling, 0);
      _merklePair.set(node, 32);
    }
    keccak256ShortInto(_merklePair, 64, nextNode, 0);
    const parentHash = bytesToHex(nextNode, true);
    merkleSteps.push({
      level: h,
      indexAtLevel: idx,
      side,
      sibling: bytesToHex(sibling, true),
      parentHash,
    });
    node = new Uint8Array(nextNode);
    idx >>= 1;
  }

  const computedRoot = bytesToHex(node, true);
  const ok = computedRoot === expectedRoot;
  return {
    ok,
    computedRoot,
    expectedRoot,
    reason: ok ? '' : 'WOTS+C / Merkle root mismatch: signature or payload was altered.',
    digest: bytesToHex(digest, true),
    leafIdx,
    messageNibbles,
    checksum,
    checksumNibbles,
    totalChainStepsRun,
    chainSamples,
    recoveredLeafHash,
    merkleSteps,
    byteCounts: {
      wotsSigBytes: TOTAL_CHAINS * 32,
      merkleProofBytes: merkleProof.length * 32,
      totalBytes: TOTAL_CHAINS * 32 + merkleProof.length * 32,
    },
  };
}

export function signMessageWotsDemo(mnemonic, treeOrLevels, messageText, leafIdx = 0) {
  const message = String(messageText ?? '');
  const messageBytes = textEncoder.encode(message);
  const digest = keccak256Hex(messageBytes);
  const levels = Array.isArray(treeOrLevels) ? treeOrLevels : treeOrLevels?.levels;
  if (!Array.isArray(levels) || levels.length < 2) {
    throw new Error('Invalid Merkle tree levels');
  }
  const merkleRoot = bytesToHex(levels[levels.length - 1], true);
  const signed = signDigestWots(mnemonic, levels, leafIdx, digest);
  const verification = verifyWotsAndMerkleWithTrace(
    merkleRoot,
    digest,
    leafIdx,
    signed.wotsSig,
    signed.merkleProof
  );
  return {
    message,
    messageByteLength: messageBytes.length,
    digest,
    leafIdx,
    checksum: signed.checksum,
    wotsSig: signed.wotsSig,
    merkleProof: signed.merkleProof,
    verification,
  };
}
