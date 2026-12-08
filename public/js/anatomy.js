// Live "Anatomy of an exposure" exhibit wired directly to /api/scan/:address and /api/canary.
// Never invents or hardcodes missing historical tx indices; performs real Keccak-256 address re-derivation on Canary NUMS points.

import { keccak256Bytes, hexToBytes, bytesToHex } from '/js/wots-browser.js';
import { t } from '/js/i18n.js';
import { evaluateScanVerdict } from '/js/verdict.js';

const CANARY_ADDR = '0x9bd1aba9f1c719739da6a73e707d128ecb66510a';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function buildAnatomyModel(scan, canaryData) {
  const isLive = scan?.state === 'live';
  const addr = String(scan?.address || CANARY_ADDR).toLowerCase();
  const isCanary = addr === CANARY_ADDR;
  const txCount = isLive ? Number(scan.txCount || 0) : null;
  const isContract = Boolean(scan?.isContract);
  const blockNum = isLive ? Number(scan.blockNumber || 0) : null;

  // Real browser-side Keccak-256 re-derivation of address from 64-byte uncompressed secp256k1 point (when available, e.g. Canary)
  let rederiv = null;
  if (isCanary && canaryData?.x && canaryData?.y) {
    const xBytes = hexToBytes(canaryData.x);
    const yBytes = hexToBytes(canaryData.y);
    const pub64 = new Uint8Array(64);
    pub64.set(xBytes, 0);
    pub64.set(yBytes, 32);
    const fullHash = bytesToHex(keccak256Bytes(pub64), true);
    const derivedAddr = '0x' + fullHash.slice(26);
    rederiv = {
      available: true,
      fullHash,
      derivedAddr,
      matches: derivedAddr === addr,
      curveOk: Boolean(canaryData.curveEquationCheck),
      compressedPubKey: canaryData.compressedPubKey,
      preimage: canaryData.preimage,
    };
  }

  // Score and risk arithmetic directly from server.mjs logic
  let ethItem = 0;
  try {
    ethItem = isLive && BigInt(scan.ethBalanceWei || '0') > 0n ? 1 : 0;
  } catch {
    ethItem = isLive && Number(scan.ethBalance || 0) > 0 ? 1 : 0;
  }
  const tokenItems = isLive && Array.isArray(scan.holdings) ? scan.holdings.length : 0;
  const approvalItems = isLive && Array.isArray(scan.approvals) ? scan.approvals.length : 0;
  const totalAtRiskItems = ethItem + tokenItems + approvalItems;
  const keyExposedBit = isLive && !isContract && txCount > 0 ? 1 : 0;
  const migrationSteps = (ethItem > 0 || tokenItems > 0 || approvalItems > 0)
    ? (1 + tokenItems + approvalItems + ethItem)
    : 0;

  return {
    isLive,
    addr,
    isCanary,
    txCount,
    isContract,
    blockNum,
    checkedAt: scan?.checkedAt || '',
    reason: scan?.reason || '',
    status: scan?.status || 'UNAVAILABLE',
    ethBalance: scan?.ethBalance || '0',
    ethBalanceWei: scan?.ethBalanceWei || '0',
    ethItem,
    tokenItems,
    approvalItems,
    totalAtRiskItems,
    keyExposedBit,
    migrationSteps,
    rederiv,
    daysUntouched: canaryData?.daysUntouched || null,
  };
}

export function mountAnatomyExhibit(container) {
  if (!container) return;

  const qs = new URLSearchParams(location.search);
  const qAddr = qs.get('address');
  let activeAddr = /^0x[0-9a-fA-F]{40}$/.test(qAddr || '') ? qAddr.toLowerCase() : CANARY_ADDR;
  let lastScan = null;
  let lastCanary = null;

  function render() {
    const inputEl = container.querySelector('#anatomyAddrInput');
    if (inputEl && !inputEl.value) inputEl.value = activeAddr;

    const chip = container.querySelector('#anatomyStateChip');
    const noteEl = container.querySelector('#anatomyRpcNote');
    const tbody = container.querySelector('#anatomyRows');
    if (!tbody) return;

    if (!lastScan) {
      tbody.innerHTML = `<tr><td colspan="3" class="mono-dim">${esc(t('anat_loading'))}</td></tr>`;
      return;
    }

    const m = buildAnatomyModel(lastScan, lastCanary);
    if (chip) {
      chip.className = m.isLive ? 'chip ok' : 'chip warn';
      chip.textContent = m.isLive ? `LIVE · BLOCK #${m.blockNum}` : 'DEGRADED · RPC UNREACHABLE';
    }
    if (noteEl) {
      noteEl.textContent = t('anat_rpc_note');
    }

    if (!m.isLive) {
      tbody.innerHTML = `
        <tr>
          <td>${esc(t('anat_f_addr'))}</td>
          <td class="mono">${esc(m.addr)}</td>
          <td>${esc(t('anat_src_scan'))}</td>
        </tr>
        <tr>
          <td>${esc(t('anat_f_score'))}</td>
          <td><span class="chip warn">DEGRADED</span> ${esc(m.reason)}</td>
          <td>${esc(m.checkedAt)}</td>
        </tr>`;
      return;
    }

    const firstTxVal = m.txCount === 0
      ? t('anat_no_tx_val')
      : t('anat_pruned_tx_val').replace('{n}', String(m.txCount));
    const firstTxSrc = m.txCount === 0
      ? `eth_getTransactionCount == 0 @ block #${m.blockNum}`
      : 'Robinhood Chain public RPC is pruned (historical state & address tx index unavailable; zero figures invented)';

    const pubVal = m.rederiv
      ? `${m.rederiv.compressedPubKey} (NUMS y^2 = x^3 + 7 mod p: ${m.rederiv.curveOk})`
      : m.txCount === 0
        ? t('anat_pub_hidden')
        : t('anat_pub_exposed_pruned');
    const pubSrc = m.rederiv
      ? `/api/canary (SHA-256("${m.rederiv.preimage}"))`
      : m.txCount === 0
        ? `eth_getTransactionCount == 0 (${t('anat_src_scan')})`
        : 'eth_getTransactionCount > 0 confirms Q is on-chain; raw Q bytes require indexed tx lookup';

    const rederivVal = m.rederiv
      ? `keccak256(x || y)[12..32] = ${m.rederiv.derivedAddr} (MATCH: ${m.rederiv.matches})`
      : t('anat_rederiv_formula');
    const rederivSrc = m.rederiv
      ? `Browser Keccak-256 over 64-byte point -> hash ${m.rederiv.fullHash.slice(0, 18)}...`
      : 'EVM rule: 0x + keccak256(uncompressed_Q_64_bytes)[12..32]';

    const daysVal = m.isCanary
      ? `0 days exposed (Canary NUMS untouched Day ${m.daysUntouched || 1} since 2026-12-05)`
      : m.txCount === 0
        ? '0 days exposed (0 outgoing transactions)'
        : t('anat_days_pruned');
    const daysSrc = m.isCanary
      ? '/api/canary + eth_getTransactionCount == 0'
      : m.txCount === 0
        ? 'eth_getTransactionCount == 0'
        : 'Requires first outgoing tx block timestamp (not served by pruned public RPC)';

    const evalRes = evaluateScanVerdict(lastScan, null, { address: m.addr });
    const scoreVal = `Verdict ${evalRes.verdict} · Grade ${evalRes.grade} (${evalRes.score}/100) | ${evalRes.scoreArithmetic} | atRiskItems=${m.totalAtRiskItems} (ETH:${m.ethItem} [${m.ethBalance} ETH] + tokens:${m.tokenItems}/5 + approvals:${m.approvalItems}/2) | estMigrationSteps=${m.migrationSteps}`;
    const scoreSrc = `eth_getBalance + 5 ERC-20 balanceOf + 2 spender allowances @ block #${m.blockNum} (${m.checkedAt})`;

    const rows = [
      [t('anat_f_addr'), m.addr, `${t('anat_src_scan')} (${m.isCanary ? 'Meridian Canary NUMS v1' : m.isContract ? 'Contract' : 'EOA'})`],
      [t('anat_f_tx'), firstTxVal, firstTxSrc],
      [t('anat_f_pub'), pubVal, pubSrc],
      [t('anat_f_rederiv'), rederivVal, rederivSrc],
      [t('anat_f_days'), daysVal, daysSrc],
      [t('anat_f_score'), scoreVal, scoreSrc],
    ];

    tbody.innerHTML = rows.map(([f, v, s]) => `
      <tr>
        <td><strong>${esc(f)}</strong></td>
        <td class="mono" style="font-size:12.5px;word-break:break-word">${esc(v)}</td>
        <td class="mono-dim" style="word-break:break-word">${esc(s)}</td>
      </tr>
    `).join('');
  }

  async function inspect(rawAddr) {
    const clean = String(rawAddr || '').trim().toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(clean)) return;
    activeAddr = clean;
    const inputEl = container.querySelector('#anatomyAddrInput');
    if (inputEl) inputEl.value = clean;
    const chip = container.querySelector('#anatomyStateChip');
    if (chip) { chip.className = 'chip accent'; chip.textContent = 'READING RPC...'; }
    try {
      const [scanRes, canaryRes] = await Promise.all([
        fetch('/api/scan/' + clean),
        clean === CANARY_ADDR ? fetch('/api/canary').catch(() => null) : Promise.resolve(null),
      ]);
      lastScan = await scanRes.json();
      lastCanary = canaryRes && canaryRes.ok ? await canaryRes.json().catch(() => null) : null;
    } catch (err) {
      lastScan = { state: 'degraded', address: clean, reason: err?.message || 'Fetch error', checkedAt: new Date().toISOString() };
      lastCanary = null;
    }
    render();
  }

  const runBtn = container.querySelector('#anatomyRunBtn');
  const canaryBtn = container.querySelector('#anatomyCanaryBtn');
  const inputEl = container.querySelector('#anatomyAddrInput');
  if (runBtn && inputEl) {
    runBtn.addEventListener('click', () => inspect(inputEl.value));
    inputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') inspect(inputEl.value); });
  }
  if (canaryBtn) {
    canaryBtn.addEventListener('click', () => inspect(CANARY_ADDR));
  }
  window.addEventListener('postshor:lang', render);

  inspect(activeAddr);
  return { inspect, render };
}
