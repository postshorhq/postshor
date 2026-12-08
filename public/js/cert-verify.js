// Client-side Ed25519 certificate verification and direct Robinhood Chain (4663) RPC checks.
// Compatible with modern browsers and Node 22+ without server trust.

const HEX_LUT = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

export function base64ToBytes(b64) {
  const clean = String(b64 || '').trim();
  if (!clean) throw new Error('Empty base64 input');
  if (typeof atob === 'function') {
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(clean, 'base64'));
  }
  throw new Error('Base64 decoder unavailable');
}

export function bytesToHex(bytes, withPrefix = true) {
  let s = withPrefix ? '0x' : '';
  for (let i = 0; i < bytes.length; i++) s += HEX_LUT[bytes[i]];
  return s;
}

export async function verifySignerId(spkiB64, expectedSignerId) {
  const spkiBytes = base64ToBytes(spkiB64);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', spkiBytes);
  const derivedId = '0x' + bytesToHex(new Uint8Array(digest), false).slice(0, 40);
  const expectedId = String(expectedSignerId || '').trim().toLowerCase();
  return {
    ok: Boolean(expectedId) && derivedId === expectedId,
    derivedId,
    expectedId,
  };
}

export async function verifyEd25519Certificate(certObj, spkiB64) {
  if (!certObj || typeof certObj !== 'object') {
    return { ok: false, unsupported: false, reason: 'Certificate must be a JSON object.' };
  }
  if (!certObj.sig || typeof certObj.sig !== 'string') {
    return { ok: false, unsupported: false, reason: 'Missing Ed25519 sig field.' };
  }
  const { sig, ...unsigned } = certObj;
  let spkiBytes;
  let sigBytes;
  try {
    spkiBytes = base64ToBytes(spkiB64);
    sigBytes = base64ToBytes(sig);
  } catch (err) {
    return { ok: false, unsupported: false, reason: 'Invalid base64 encoding: ' + (err.message || String(err)) };
  }
  const payloadBytes = new TextEncoder().encode(JSON.stringify(unsigned));
  try {
    const key = await globalThis.crypto.subtle.importKey(
      'spki',
      spkiBytes,
      { name: 'Ed25519' },
      false,
      ['verify']
    );
    const valid = await globalThis.crypto.subtle.verify({ name: 'Ed25519' }, key, sigBytes, payloadBytes);
    return {
      ok: valid,
      unsupported: false,
      reason: valid ? 'Ed25519 signature matches signed certificate payload.' : 'Ed25519 signature does not match payload or public key.',
    };
  } catch (err) {
    const msg = err?.message || String(err);
    const unsupported = /not supported|unrecognized algorithm|ed25519/i.test(msg);
    return {
      ok: false,
      unsupported,
      reason: unsupported ? `WebCrypto Ed25519 unavailable in this browser: ${msg}` : msg,
    };
  }
}

async function directRpcBatch(rpcUrl, calls) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const payload = calls.map(([method, params], idx) => ({ jsonrpc: '2.0', id: idx + 1, method, params }));
    const res = await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const arr = await res.json();
    const byId = new Map((Array.isArray(arr) ? arr : [arr]).map((x) => [x.id, x]));
    return calls.map((_, idx) => byId.get(idx + 1));
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyTransactionsOnPublicRpc(rpcUrl, expectedChainId, oldAddress, txHashes) {
  const cleanAddr = String(oldAddress || '').trim().toLowerCase();
  const hashes = Array.isArray(txHashes) ? txHashes.map((h) => String(h || '').trim().toLowerCase()) : [];
  if (!hashes.length) {
    return {
      rpcReachable: false,
      chainId: null,
      chainMatch: false,
      txChecks: [],
      allTxOk: false,
      reason: 'Certificate lists zero txHashes.',
    };
  }
  const calls = [['eth_chainId', []]];
  for (const h of hashes) {
    calls.push(['eth_getTransactionReceipt', [h]]);
    calls.push(['eth_getTransactionByHash', [h]]);
  }
  try {
    const res = await directRpcBatch(rpcUrl, calls);
    const chainId = parseInt(res[0]?.result || '0x0', 16);
    const chainMatch = chainId === Number(expectedChainId);
    const txChecks = [];
    for (let i = 0; i < hashes.length; i++) {
      const txHash = hashes[i];
      const receipt = res[1 + i * 2]?.result || null;
      const tx = res[2 + i * 2]?.result || null;
      const exists = Boolean(receipt && receipt.blockNumber);
      const blockNumber = exists ? parseInt(receipt.blockNumber, 16) : null;
      const statusHex = receipt?.status || null;
      const succeeded = statusHex === '0x1';
      const sender = String(receipt?.from || tx?.from || '').trim().toLowerCase();
      const senderMatch = Boolean(sender && cleanAddr && sender === cleanAddr);
      txChecks.push({
        txHash,
        exists,
        blockNumber,
        statusHex,
        succeeded,
        sender,
        senderMatch,
        ok: exists && succeeded && senderMatch,
      });
    }
    return {
      rpcReachable: true,
      chainId,
      chainMatch,
      txChecks,
      allTxOk: chainMatch && txChecks.length > 0 && txChecks.every((c) => c.ok),
    };
  } catch (err) {
    return {
      rpcReachable: false,
      chainId: null,
      chainMatch: false,
      txChecks: [],
      allTxOk: false,
      reason: err?.message || String(err),
    };
  }
}

export async function verifyAddressDirectRpc(rpcUrl, expectedChainId, address) {
  const cleanAddr = String(address || '').trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(cleanAddr)) {
    return { rpcReachable: false, reason: 'Invalid 0x address.' };
  }
  try {
    const res = await directRpcBatch(rpcUrl, [
      ['eth_chainId', []],
      ['eth_blockNumber', []],
      ['eth_getTransactionCount', [cleanAddr, 'latest']],
      ['eth_getBalance', [cleanAddr, 'latest']],
      ['eth_getCode', [cleanAddr, 'latest']],
    ]);
    const chainId = parseInt(res[0]?.result || '0x0', 16);
    const blockNumber = parseInt(res[1]?.result || '0x0', 16);
    const txCount = parseInt(res[2]?.result || '0x0', 16);
    const balanceWei = BigInt(res[3]?.result || '0x0');
    const code = res[4]?.result || '0x';
    const isContract = code.length > 2;
    return {
      rpcReachable: true,
      chainId,
      chainMatch: chainId === Number(expectedChainId),
      blockNumber,
      address: cleanAddr,
      txCount,
      balanceWei: balanceWei.toString(),
      isContract,
      pubkeyExposed: !isContract && txCount > 0,
    };
  } catch (err) {
    return {
      rpcReachable: false,
      reason: err?.message || String(err),
    };
  }
}

export async function verifyCertificateClientSide({ certObj, spkiB64, rpcUrl, expectedChainId = 4663 }) {
  const checks = [];

  const oldAddrOk = /^0x[0-9a-fA-F]{40}$/.test(String(certObj?.oldAddress || ''));
  const destOk = /^0x[0-9a-fA-F]{40}$/.test(String(certObj?.destinationAccount || ''));
  const rootOk = /^0x[0-9a-fA-F]{64}$/.test(String(certObj?.merkleRoot || ''));
  const hashesOk = Array.isArray(certObj?.txHashes) && certObj.txHashes.length > 0 && certObj.txHashes.every((h) => /^0x[0-9a-fA-F]{64}$/.test(String(h || '')));
  const schemaOk = Boolean(certObj && certObj.id && oldAddrOk && destOk && rootOk && hashesOk);
  checks.push({
    id: 'schema',
    ok: schemaOk,
    detail: schemaOk
      ? `id=${certObj.id}, old=${certObj.oldAddress}, dest=${certObj.destinationAccount}, txCount=${certObj.txHashes.length}`
      : 'Certificate JSON is missing required fields (id, oldAddress, destinationAccount, merkleRoot, txHashes).',
  });

  if (spkiB64 && certObj?.signerId) {
    try {
      const idRes = await verifySignerId(spkiB64, certObj.signerId);
      checks.push({
        id: 'signerId',
        ok: idRes.ok,
        detail: idRes.ok
          ? `SHA-256(SPKI)[0..20] matches signerId (${idRes.derivedId})`
          : `Derived ${idRes.derivedId} does not match certificate signerId ${idRes.expectedId}`,
      });
    } catch (err) {
      checks.push({ id: 'signerId', ok: false, detail: err?.message || String(err) });
    }
  } else {
    checks.push({ id: 'signerId', ok: false, detail: 'Missing public key or signerId field.' });
  }

  const sigRes = spkiB64
    ? await verifyEd25519Certificate(certObj, spkiB64)
    : { ok: false, unsupported: false, reason: 'Missing Ed25519 SPKI public key.' };
  checks.push({
    id: 'ed25519',
    ok: sigRes.ok,
    unsupported: Boolean(sigRes.unsupported),
    detail: sigRes.reason,
  });

  let rpcRes = null;
  if (hashesOk && oldAddrOk && rpcUrl) {
    rpcRes = await verifyTransactionsOnPublicRpc(rpcUrl, expectedChainId, certObj.oldAddress, certObj.txHashes);
    if (!rpcRes.rpcReachable) {
      checks.push({
        id: 'rpcChain',
        ok: false,
        detail: `Public RPC unreachable (${rpcRes.reason})`,
      });
    } else {
      checks.push({
        id: 'rpcChain',
        ok: rpcRes.chainMatch,
        detail: `Public RPC chainId=${rpcRes.chainId} (expected ${expectedChainId})`,
      });
      for (const tc of rpcRes.txChecks) {
        const statusDesc = !tc.exists
          ? 'transaction not found on-chain'
          : `block #${tc.blockNumber}, status=${tc.statusHex} (${tc.succeeded ? 'success' : 'reverted'}), sender=${tc.sender || 'unknown'} (${tc.senderMatch ? 'matches oldAddress' : 'sender mismatch'})`;
        checks.push({
          id: `tx:${tc.txHash.slice(0, 10)}`,
          txHash: tc.txHash,
          ok: tc.ok,
          detail: `${tc.txHash} -> ${statusDesc}`,
        });
      }
    }
  } else {
    checks.push({
      id: 'rpcChain',
      ok: false,
      detail: 'Skipped on-chain tx check because txHashes, oldAddress, or rpcUrl is missing.',
    });
  }

  const overallOk = checks.length > 0 && checks.every((c) => c.ok);
  return { overallOk, checks, rpcRes };
}
