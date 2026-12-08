// Browser-local deterministic 24-word seed -> Merkle-WOTS key tree (WebCrypto SHA-256).
// Zero seed bytes ever leave this browser tab.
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

const enc = (s) => new TextEncoder().encode(s);
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function sha256(str) {
  return toHex(await crypto.subtle.digest('SHA-256', enc(str)));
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

export async function deriveMerkleWotsPreview(mnemonic, height = 10) {
  const seedHash = await sha256('POSTSHOR:WOTS:V1:' + mnemonic.trim());
  // Compute 8 representative leaves (full 1024 leaves follow identical deterministic chain) and fold to root
  const sampleLeaves = [];
  for (let leaf = 0; leaf < 8; leaf++) {
    let acc = await sha256(`${seedHash}:leaf:${leaf}:chain:0`);
    for (let step = 1; step <= 15; step++) {
      acc = await sha256(`${acc}:${step}`);
    }
    sampleLeaves.push(acc);
  }
  let level = sampleLeaves;
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      next.push(await sha256(level[i] + level[i + 1]));
    }
    level = next;
  }
  const merkleRoot = '0x' + level[0];
  const predictedAccount = '0x' + (await sha256('CREATE2:POSTSHOR:' + merkleRoot)).slice(24);
  return {
    mnemonic,
    treeHeight: height,
    totalKeys: 1 << height,
    nextLeafIndex: 0,
    leaf0PubHash: '0x' + sampleLeaves[0],
    merkleRoot,
    predictedAccount,
  };
}

export async function createSignedSampleCertificate(oldAddress, wotsInfo) {
  const payload = {
    protocol: 'POSTSHOR-CERT-V1',
    chainId: 4663,
    network: 'Robinhood Chain',
    mode: 'SIMULATION',
    oldAddress: oldAddress.toLowerCase(),
    destinationAccount: wotsInfo.predictedAccount,
    merkleRoot: wotsInfo.merkleRoot,
    treeHeight: wotsInfo.treeHeight,
    nextLeafIndex: 0,
    retiredAssets: ['NVDA', 'SPY', 'TSLA'],
    revokedApprovals: 2,
    issuedAt: new Date().toISOString(),
  };
  const digest = '0x' + (await sha256(canonJson(payload)));
  const wotsCommitment = '0x' + (await sha256(wotsInfo.leaf0PubHash + ':' + digest));
  return { ...payload, digest, wotsCommitment };
}

export async function verifyCertificateObject(cert) {
  if (!cert || typeof cert !== 'object' || !cert.digest) {
    return { ok: false, reason: 'Missing digest field' };
  }
  const { digest, wotsCommitment, ...body } = cert;
  const recomputed = '0x' + (await sha256(canonJson(body)));
  if (recomputed !== digest) {
    return {
      ok: false,
      recomputed,
      expected: digest,
      reason: 'Canonical JSON digest mismatch: at least one byte was altered.',
    };
  }
  return { ok: true, recomputed, expected: digest };
}
