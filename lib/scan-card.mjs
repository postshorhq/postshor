// Server-side 1200x630 PNG scan proof card renderer using @resvg/resvg-js.
// Designed in POSTSHOR's Bell Labs Observatory material language (obsidian, brass, glass, astrolabe dial).
// Renders strictly from real scan data; degraded scans render an honest offline notice with no fake score/grade.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { maskAddress } from '../public/js/verdict.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_PATH = path.resolve(__dirname, '..', 'brand', 'pshor-logo-20261205.png');

let cachedLogoDataUri = '';
function getLogoDataUri() {
  if (cachedLogoDataUri) return cachedLogoDataUri;
  try {
    if (fs.existsSync(LOGO_PATH)) {
      const b64 = fs.readFileSync(LOGO_PATH).toString('base64');
      cachedLogoDataUri = `data:image/png;base64,${b64}`;
    }
  } catch {}
  return cachedLogoDataUri;
}

const xmlEsc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

const clampStr = (s, max = 52) => {
  const str = String(s ?? '').trim();
  return str.length > max ? str.slice(0, max - 3) + '...' : str;
};

function formatUtc(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return String(iso || '').slice(0, 19) + ' UTC';
  return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

function semanticColor(verdictCode) {
  if (verdictCode === 'HIDDEN' || verdictCode === 'MIGRATED') return '#67c99f';
  if (verdictCode === 'EXPOSED_FUNDED') return '#e47b7b';
  if (verdictCode === 'DEGRADED') return '#e09b63';
  return '#d4b476';
}

function buildDialTicksSvg(cx, cy, rInner, rOuter, count = 36) {
  const lines = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const r0 = isMajor ? rInner - 4 : rInner;
    const r1 = isMajor ? rOuter + 3 : rOuter;
    const x1 = (cx + Math.cos(a) * r0).toFixed(1);
    const y1 = (cy + Math.sin(a) * r0).toFixed(1);
    const x2 = (cx + Math.cos(a) * r1).toFixed(1);
    const y2 = (cy + Math.sin(a) * r1).toFixed(1);
    const stroke = isMajor ? 'rgba(212,180,118,0.58)' : 'rgba(242,240,235,0.22)';
    const sw = isMajor ? '1.4' : '0.9';
    lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}"/>`);
  }
  return lines.join('\n      ');
}

export function buildScanCardSvg(scan, evalRes, opts = {}) {
  const isLive = Boolean(evalRes && evalRes.isLive);
  const verdictCode = evalRes?.verdictCode || (isLive ? 'EXPOSED' : 'DEGRADED');
  const accent = semanticColor(verdictCode);
  const masked = evalRes?.maskedAddress || maskAddress(scan?.address);
  const isCanary = Boolean(opts.isCanary);

  const statusPill = isLive
    ? `LIVE · BLOCK #${Number(scan?.blockNumber || 0)}`
    : 'DEGRADED · RPC OFFLINE';

  const verdictHeading = isLive ? (evalRes.verdict || 'EXPOSED') : 'SCAN DEGRADED';

  let factLine1 = '';
  let factLine2 = '';
  if (!isLive) {
    factLine1 = 'Robinhood Chain RPC unreachable. Live state unverified offline.';
    factLine2 = clampStr(scan?.reason || 'No fake score, grade, or exposure claim issued.', 68);
  } else if (verdictCode === 'HIDDEN') {
    factLine1 = 'No outgoing tx yet. Public key stays hidden behind Keccak-256.';
    factLine2 = isCanary
      ? 'Meridian Canary NUMS point · 0 outgoing tx · quantum alarm intact.'
      : `Outgoing tx: ${Number(scan?.txCount || 0)} · Read-only check at block #${Number(scan?.blockNumber || 0)}.`;
  } else if (verdictCode === 'EXPOSED') {
    factLine1 = 'Public key Q = d*G published on-chain; 0 tracked balances or approvals remain.';
    factLine2 = `Outgoing tx: ${Number(scan?.txCount || 0)} · Nothing of tracked value sits behind this key.`;
  } else if (verdictCode === 'EXPOSED_FUNDED') {
    factLine1 = 'Public key Q = d*G is exposed on-chain with tracked value or approvals at risk.';
    factLine2 = evalRes.reexposedAfterMigration
      ? 'Warning: prior migration certificate exists, but new value or approvals were detected.'
      : `Outgoing tx: ${Number(scan?.txCount || 0)} · Review approvals and migration plan.`;
  } else {
    factLine1 = 'Verified migration certificate on file; 0 tracked balances or approvals remain.';
    factLine2 = `Cert ${evalRes.certId || 'verified'} · Historical key retired cleanly on Robinhood Chain.`;
  }

  const gradeGlyph = isLive && evalRes.grade ? evalRes.grade : '--';
  const scoreReadout = isLive ? `${evalRes.score} / 100` : 'UNVERIFIED';

  const daysVal = clampStr(evalRes?.daysExposedLabel || 'Unverified (RPC down)', 38);
  const riskVal = clampStr(evalRes?.valueAtRiskSummary || 'Unverified (RPC down)', 40);
  const arithVal = clampStr(
    isLive ? evalRes.scoreCompact : 'No score issued offline',
    40
  );

  const logoUri = getLogoDataUri();
  const checkedUtc = formatUtc(scan?.checkedAt);
  const dialTicks = buildDialTicksSvg(965, 250, 120, 130, 36);

  const DISP = "Georgia, 'Liberation Serif', 'DejaVu Serif', serif";
  const SANS = "'Segoe UI', Arial, 'DejaVu Sans', sans-serif";
  const MONO = "Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="dialGlow" cx="965" cy="250" r="240" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.16"/>
      <stop offset="55%" stop-color="#d4b476" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="topGlow" cx="220" cy="80" r="460" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#d4b476" stop-opacity="0.07"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Obsidian Observatory Backdrop -->
  <rect x="0" y="0" width="1200" height="630" fill="#050608"/>
  <rect x="0" y="0" width="1200" height="630" fill="url(#topGlow)"/>
  <rect x="0" y="0" width="1200" height="630" fill="url(#dialGlow)"/>

  <!-- Double Calibration Frame -->
  <rect x="24" y="24" width="1152" height="582" rx="6" fill="none" stroke="rgba(242,240,235,0.20)" stroke-width="1.5"/>
  <rect x="34" y="34" width="1132" height="562" rx="4" fill="none" stroke="rgba(212,180,118,0.16)" stroke-width="1"/>
  <!-- Top Semantic Status Bar -->
  <rect x="24" y="24" width="1152" height="5" rx="2" fill="${accent}"/>

  <!-- Brass Corner Alignment Marks -->
  <path d="M24 52 L24 24 L52 24" fill="none" stroke="#d4b476" stroke-width="2.5"/>
  <path d="M1148 24 L1176 24 L1176 52" fill="none" stroke="#d4b476" stroke-width="2.5"/>
  <path d="M24 578 L24 606 L52 606" fill="none" stroke="#d4b476" stroke-width="2.5"/>
  <path d="M1148 606 L1176 606 L1176 578" fill="none" stroke="#d4b476" stroke-width="2.5"/>

  <!-- Header Bar -->
  ${logoUri ? `<image href="${logoUri}" x="60" y="54" width="28" height="28"/>` : ''}
  <text x="${logoUri ? 98 : 60}" y="74" fill="#f2f0eb" font-family="${MONO}" font-size="18" font-weight="700" letter-spacing="3.5">POSTSHOR</text>
  <text x="${logoUri ? 242 : 204}" y="73" fill="#8e96a4" font-family="${MONO}" font-size="13" letter-spacing="1.8">· ROBINHOOD CHAIN (4663) · SCAN PROOF</text>

  <rect x="868" y="50" width="272" height="32" rx="4" fill="rgba(16,20,28,0.92)" stroke="${accent}" stroke-opacity="0.55" stroke-width="1"/>
  <circle cx="886" cy="66" r="4" fill="${accent}"/>
  <text x="899" y="71" fill="${accent}" font-family="${MONO}" font-size="12.5" font-weight="600" letter-spacing="1.2">${xmlEsc(clampStr(statusPill, 28))}</text>

  <line x1="60" y1="102" x2="1140" y2="102" stroke="rgba(242,240,235,0.11)" stroke-width="1"/>

  <!-- Left Primary Column: Masked Address + Verdict -->
  <text x="60" y="142" fill="#8e96a4" font-family="${MONO}" font-size="12" letter-spacing="2.2">TARGET ADDRESS (MASKED)${isCanary ? ' · MERIDIAN CANARY NUMS' : ''}</text>
  <text x="60" y="176" fill="#d4b476" font-family="${MONO}" font-size="25" font-weight="600" letter-spacing="0.8">${xmlEsc(masked)}</text>

  <text x="60" y="216" fill="#8e96a4" font-family="${MONO}" font-size="12" letter-spacing="2.2">POST-QUANTUM EXPOSURE VERDICT</text>
  <text x="60" y="280" fill="#f2f0eb" font-family="${DISP}" font-size="56" font-weight="700" letter-spacing="-0.5">${xmlEsc(verdictHeading)}</text>
  <rect x="60" y="296" width="110" height="3" fill="${accent}"/>

  <text x="60" y="338" fill="#d8d6cf" font-family="${SANS}" font-size="16.5">${xmlEsc(clampStr(factLine1, 84))}</text>
  <text x="60" y="366" fill="#8e96a4" font-family="${MONO}" font-size="13.5">${xmlEsc(clampStr(factLine2, 84))}</text>

  <!-- Right Instrument Dial: Astrolabe Rings + Letter Grade -->
  <g>
    <circle cx="965" cy="250" r="136" fill="rgba(10,13,18,0.85)" stroke="rgba(242,240,235,0.14)" stroke-width="1.2"/>
    <circle cx="965" cy="250" r="118" fill="none" stroke="#d4b476" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="6 5"/>
    <circle cx="965" cy="250" r="98" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.2"/>
    <circle cx="965" cy="250" r="82" fill="none" stroke="rgba(242,240,235,0.10)" stroke-width="1" stroke-dasharray="2 4"/>
    ${dialTicks}
    <line x1="822" y1="250" x2="844" y2="250" stroke="rgba(212,180,118,0.45)" stroke-width="1.2"/>
    <line x1="1086" y1="250" x2="1108" y2="250" stroke="rgba(212,180,118,0.45)" stroke-width="1.2"/>
    <line x1="965" y1="107" x2="965" y2="129" stroke="rgba(212,180,118,0.45)" stroke-width="1.2"/>
    <line x1="965" y1="371" x2="965" y2="393" stroke="rgba(212,180,118,0.45)" stroke-width="1.2"/>

    <text x="965" y="198" text-anchor="middle" fill="#8e96a4" font-family="${MONO}" font-size="12" letter-spacing="2.4">GRADE</text>
    <text x="965" y="282" text-anchor="middle" fill="${accent}" font-family="${DISP}" font-size="94" font-weight="700">${xmlEsc(gradeGlyph)}</text>
    <text x="965" y="316" text-anchor="middle" fill="#f2f0eb" font-family="${MONO}" font-size="16" font-weight="600" letter-spacing="1">${xmlEsc(scoreReadout)}</text>
  </g>

  <!-- Bottom 3-Cell Instrument Telemetry Bar -->
  <rect x="60" y="422" width="1080" height="104" rx="5" fill="rgba(12,15,22,0.92)" stroke="rgba(242,240,235,0.14)" stroke-width="1"/>
  <line x1="400" y1="436" x2="400" y2="512" stroke="rgba(242,240,235,0.12)" stroke-width="1"/>
  <line x1="765" y1="436" x2="765" y2="512" stroke="rgba(242,240,235,0.12)" stroke-width="1"/>

  <text x="82" y="454" fill="#8e96a4" font-family="${MONO}" font-size="11.5" letter-spacing="1.8">DAYS EXPOSED</text>
  <text x="82" y="492" fill="#f2f0eb" font-family="${MONO}" font-size="14.5" font-weight="600">${xmlEsc(daysVal)}</text>

  <text x="422" y="454" fill="#8e96a4" font-family="${MONO}" font-size="11.5" letter-spacing="1.8">VALUE AT RISK</text>
  <text x="422" y="492" fill="#f2f0eb" font-family="${MONO}" font-size="14.5" font-weight="600">${xmlEsc(riskVal)}</text>

  <text x="787" y="454" fill="#8e96a4" font-family="${MONO}" font-size="11.5" letter-spacing="1.8">SCORE ARITHMETIC</text>
  <text x="787" y="492" fill="${accent}" font-family="${MONO}" font-size="14.5" font-weight="600">${xmlEsc(arithVal)}</text>

  <!-- Footer Line -->
  <line x1="60" y1="546" x2="1140" y2="546" stroke="rgba(242,240,235,0.10)" stroke-width="1"/>
  <text x="60" y="576" fill="#d4b476" font-family="${MONO}" font-size="17" font-weight="600" letter-spacing="0.6">Check yours at postshor.xyz</text>
  <text x="1140" y="576" text-anchor="end" fill="#8e96a4" font-family="${MONO}" font-size="13">Checked ${xmlEsc(checkedUtc)} · Read-only on-chain scan</text>
</svg>`;
}

export function renderScanCardPng(scan, evalRes, opts = {}) {
  const svg = buildScanCardSvg(scan, evalRes, opts);
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'Georgia',
      serifFamily: 'Georgia',
      sansSerifFamily: 'Segoe UI',
      monospaceFamily: 'Consolas',
    },
  });
  return resvg.render().asPng();
}
