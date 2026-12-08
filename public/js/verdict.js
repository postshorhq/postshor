// Shared verdict, 0-100 score, A-F grade, arithmetic explainer, and share-text helpers.
// Used identically by server.mjs (API + OG + PNG card) and browser UI (home.js, cert.html, anatomy.js).

export function maskAddress(addr) {
  const s = String(addr || '').trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(s)) return s || '0x000000...000000';
  return `${s.slice(0, 8)}...${s.slice(-6)}`;
}

export function gradeFromScore(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return null;
  const n = Number(score);
  if (n >= 90) return 'A';
  if (n >= 80) return 'B';
  if (n >= 65) return 'C';
  if (n >= 45) return 'D';
  return 'F';
}

export function evaluateScanVerdict(scan, priorCert = null, opts = {}) {
  const addr = String(scan?.address || opts?.address || '').trim().toLowerCase();
  const maskedAddress = maskAddress(addr);
  const hasVerifiedCert = Boolean(priorCert && priorCert.verifiedOnChain);
  const certId = priorCert?.id || null;

  if (!scan || scan.state !== 'live') {
    return {
      isLive: false,
      verdictCode: 'DEGRADED',
      verdict: 'DEGRADED',
      score: null,
      grade: null,
      chipClass: 'warn',
      scoreArithmetic: 'RPC unreachable; live verdict and score unverified offline.',
      scoreCompact: 'Unverified offline',
      breakdown: [],
      hasValueBehindKey: false,
      valueAtRiskSummary: 'Unverified (RPC down)',
      daysExposed: null,
      daysExposedLabel: 'Unverified (RPC down)',
      maskedAddress,
      hasVerifiedCert,
      certId,
      reexposedAfterMigration: false,
    };
  }

  const txCount = Number(scan.txCount || 0);
  const isContract = Boolean(scan.isContract);
  const pubkeyExposed = !isContract && txCount > 0;

  let hasEth = false;
  try {
    if (scan.ethBalanceWei !== undefined && scan.ethBalanceWei !== null && scan.ethBalanceWei !== '') {
      hasEth = BigInt(scan.ethBalanceWei) > 0n;
    } else {
      hasEth = Number(scan.ethBalance || 0) > 0;
    }
  } catch {
    hasEth = Number(scan.ethBalance || 0) > 0;
  }

  const holdings = Array.isArray(scan.holdings) ? scan.holdings : [];
  const approvals = Array.isArray(scan.approvals) ? scan.approvals : [];
  const tokenCount = holdings.length;
  const approvalCount = approvals.length;
  const hasUnlimitedApproval = approvals.some(
    (a) => String(a.allowance || '').toUpperCase() === 'UNLIMITED'
  );
  const hasValueBehindKey = hasEth || tokenCount > 0 || approvalCount > 0;

  let verdictCode;
  let verdict;
  let chipClass;
  if (hasVerifiedCert && !hasValueBehindKey) {
    verdictCode = 'MIGRATED';
    verdict = 'MIGRATED';
    chipClass = 'ok';
  } else if (!pubkeyExposed) {
    verdictCode = 'HIDDEN';
    verdict = 'HIDDEN';
    chipClass = 'ok';
  } else if (!hasValueBehindKey) {
    verdictCode = 'EXPOSED';
    verdict = 'EXPOSED';
    chipClass = 'warn';
  } else {
    verdictCode = 'EXPOSED_FUNDED';
    verdict = 'EXPOSED - FUNDED';
    chipClass = 'bad';
  }

  const reexposedAfterMigration = Boolean(hasVerifiedCert && hasValueBehindKey);

  const base = 100;
  const keyPenalty = pubkeyExposed ? 30 : 0;
  const ethPenalty = pubkeyExposed && hasEth ? 15 : 0;
  const tokenPenalty = pubkeyExposed ? Math.min(30, tokenCount * 10) : 0;
  const approvalPenalty = Math.min(20, approvalCount * 10);
  const unlimitedPenalty = hasUnlimitedApproval ? 5 : 0;
  const migrationCredit = verdictCode === 'MIGRATED' ? keyPenalty : 0;

  const rawScore =
    base -
    keyPenalty -
    ethPenalty -
    tokenPenalty -
    approvalPenalty -
    unlimitedPenalty +
    migrationCredit;
  const score = Math.max(0, Math.min(100, rawScore));
  const grade = gradeFromScore(score);

  const breakdown = [
    { label: 'Base', delta: 100, detail: 'starting posture' },
    {
      label: 'Key state',
      delta: -keyPenalty,
      detail: pubkeyExposed ? `pubkey exposed (tx=${txCount})` : isContract ? 'contract account' : `key hidden (tx=${txCount})`,
    },
    {
      label: 'Native ETH',
      delta: -ethPenalty,
      detail: hasEth ? `${scan.ethBalance || '0'} ETH` : '0 ETH',
    },
    {
      label: 'Stock tokens',
      delta: -tokenPenalty,
      detail: `${tokenCount} tracked token${tokenCount === 1 ? '' : 's'}`,
    },
    {
      label: 'Approvals',
      delta: -(approvalPenalty + unlimitedPenalty),
      detail: `${approvalCount} approval${approvalCount === 1 ? '' : 's'}${hasUnlimitedApproval ? ' (unlimited)' : ''}`,
    },
  ];
  if (migrationCredit > 0) {
    breakdown.push({
      label: 'Migration cert',
      delta: migrationCredit,
      detail: `verified cert ${certId || 'on file'}, 0 at risk`,
    });
  }

  let scoreArithmetic;
  let scoreCompact;
  const totalAppPen = approvalPenalty + unlimitedPenalty;
  if (verdictCode === 'MIGRATED') {
    scoreArithmetic = `100 (base) - ${keyPenalty} (historical key) + ${migrationCredit} (verified migration cert, 0 at risk) = ${score}/100 (Grade ${grade})`;
    scoreCompact = `100 - ${keyPenalty} + ${migrationCredit} = ${score}/100 (Grade ${grade})`;
  } else if (verdictCode === 'HIDDEN') {
    scoreArithmetic = `100 (base) - 0 (key hidden, tx=${txCount}) - 0 (ETH) - 0 (tokens) - ${totalAppPen} (approvals) = ${score}/100 (Grade ${grade})`;
    scoreCompact = totalAppPen > 0
      ? `100 - 0 - ${totalAppPen} = ${score}/100 (Grade ${grade})`
      : `100 - 0 = ${score}/100 (Grade ${grade})`;
  } else if (verdictCode === 'EXPOSED') {
    scoreArithmetic = `100 (base) - 30 (pubkey exposed, tx=${txCount}) - 0 (ETH) - 0 (tokens) - 0 (approvals) = ${score}/100 (Grade ${grade})`;
    scoreCompact = `100 - 30 = ${score}/100 (Grade ${grade})`;
  } else {
    scoreArithmetic = `100 (base) - 30 (pubkey exposed, tx=${txCount}) - ${ethPenalty} (ETH) - ${tokenPenalty} (${tokenCount} tokens) - ${totalAppPen} (${approvalCount} approvals${hasUnlimitedApproval ? ', unlimited' : ''}) = ${score}/100 (Grade ${grade})`;
    scoreCompact = `100 - 30 - ${ethPenalty} - ${tokenPenalty} - ${totalAppPen} = ${score}/100 (Grade ${grade})`;
  }

  const ethDisplay = scan.ethBalance !== undefined && scan.ethBalance !== null ? String(scan.ethBalance) : '0';
  const valueAtRiskSummary = `${ethDisplay} ETH · ${tokenCount} token${tokenCount === 1 ? '' : 's'} · ${approvalCount} approval${approvalCount === 1 ? '' : 's'}`;

  let daysExposed = null;
  let daysExposedLabel;
  if (!pubkeyExposed) {
    daysExposed = 0;
    daysExposedLabel = isContract ? '0 days (contract account)' : '0 days (0 outgoing tx)';
  } else if (verdictCode === 'MIGRATED') {
    daysExposed = 0;
    daysExposedLabel = 'Retired (verified cert)';
  } else {
    daysExposed = null;
    daysExposedLabel = `Unindexed on pruned RPC (${txCount} tx)`;
  }

  return {
    isLive: true,
    verdictCode,
    verdict,
    score,
    grade,
    chipClass,
    scoreArithmetic,
    scoreCompact,
    breakdown,
    hasValueBehindKey,
    valueAtRiskSummary,
    daysExposed,
    daysExposedLabel,
    maskedAddress,
    hasVerifiedCert,
    certId,
    reexposedAfterMigration,
  };
}

export function buildShareText(scan, evalRes) {
  const addrLabel = evalRes?.maskedAddress || maskAddress(scan?.address);
  if (!evalRes || !evalRes.isLive) {
    return `Checked ${addrLabel} on POSTSHOR (Robinhood Chain): live RPC check is currently unreachable, verdict unverified. Check yours at postshor.xyz`;
  }
  const txCount = Number(scan?.txCount || 0);
  if (evalRes.verdictCode === 'HIDDEN') {
    return `Checked ${addrLabel} on POSTSHOR (Robinhood Chain): Verdict HIDDEN, Grade ${evalRes.grade} (${evalRes.score}/100). ${txCount} outgoing tx, public key still hidden behind Keccak-256. Check yours at postshor.xyz`;
  }
  if (evalRes.verdictCode === 'EXPOSED') {
    return `Checked ${addrLabel} on POSTSHOR (Robinhood Chain): Verdict EXPOSED, Grade ${evalRes.grade} (${evalRes.score}/100). Public key published (${txCount} outgoing tx), 0 tracked balances or approvals at risk. Check yours at postshor.xyz`;
  }
  if (evalRes.verdictCode === 'EXPOSED_FUNDED') {
    return `Checked ${addrLabel} on POSTSHOR (Robinhood Chain): Verdict EXPOSED - FUNDED, Grade ${evalRes.grade} (${evalRes.score}/100). Public key exposed with ${evalRes.valueAtRiskSummary}. Check yours at postshor.xyz`;
  }
  return `Checked ${addrLabel} on POSTSHOR (Robinhood Chain): Verdict MIGRATED, Grade ${evalRes.grade} (${evalRes.score}/100). Verified migration certificate on file and 0 tracked value at risk. Check yours at postshor.xyz`;
}

export function buildXIntentUrl(scan, evalRes, canonicalUrl) {
  const text = buildShareText(scan, evalRes);
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(canonicalUrl)}`;
}
