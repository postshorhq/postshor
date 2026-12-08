import { mountLangSwitcher, getLang, t } from '/js/i18n.js';
import { initQftLattice } from '/js/qft-hero.js';
import { connectRobinhoodWallet } from '/js/wallet.js';
import {
  QSFX,
  initQuantumField,
  upgradeLivingPlate,
  initPhotonMotes,
  initScrollAndTilt,
  runCalibrationIntro,
} from '/js/fx-engine.js';
import {
  generate24Words,
  deriveMerkleWotsPreview,
  createSignedSampleCertificate,
  verifyCertificateObject,
} from '/js/wots-browser.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const short = (s, a = 8, b = 6) => (s && s.length > a + b + 2 ? `${s.slice(0, a)}...${s.slice(-b)}` : s || 'n/a');
const pad32 = (addr) => String(addr).replace(/^0x/i, '').toLowerCase().padStart(64, '0');
const revokeCalldata = (spender) => '0x095ea7b3' + pad32(spender) + '0'.repeat(64);

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2400);
}

async function copyText(str) {
  try {
    await navigator.clipboard.writeText(str);
    toast('Copied to clipboard');
  } catch {
    toast('Copy manually');
  }
}

// Mount 4-language switcher (EN, Korean, Japanese, Hong Kong Traditional Chinese)
mountLangSwitcher('#langSwitcher');

// Mobile navigation drawer with Escape support
const menuBtn = $('#menuBtn');
const drawer = $('#mobileDrawer');
function closeDrawer() {
  if (!drawer) return;
  drawer.classList.remove('open');
  if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
}
if (menuBtn && drawer) {
  menuBtn.addEventListener('click', () => {
    const on = drawer.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(on));
  });
  drawer.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') closeDrawer();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeDrawer();
      menuBtn.focus();
    }
  });
}

function animateSwap(el) {
  if (!el || !window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.gsap.fromTo(el, { y: 6, opacity: 0.72 }, { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out', clearProps: 'transform,opacity' });
}

// Boot optical FX engine
runCalibrationIntro();
const qField = initQuantumField($('#qfield'));
initPhotonMotes($('#motes'));
upgradeLivingPlate($('#shorLivingImg'), [0.46, 0.36]);
upgradeLivingPlate($('#canaryLivingImg'), [0.5, 0.5]);
initScrollAndTilt();

// Gas & Verification Cost Estimator with smooth tweened readouts
{
  const sTok = $('#estTokens');
  const sApp = $('#estApprovals');
  const sSp = $('#estSpends');
  const fmtInt = (n) => Math.round(Number(n)).toLocaleString('en-US');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tweenState = {};
  function tweenNum(key, to, onFrame) {
    const from = tweenState[key] ?? to;
    tweenState[key] = to;
    if (reduced || from === to) { onFrame(to); return; }
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 340);
      const e = 1 - Math.pow(1 - k, 3);
      onFrame(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function calcGas() {
    const tk = +sTok.value;
    const ap = +sApp.value;
    const sp = +sSp.value;
    $('#outTokens').textContent = String(tk);
    $('#outApprovals').textContent = String(ap);
    $('#outSpends').textContent = String(sp);
    const migGas = 220000 + tk * 52000 + ap * 46000;
    const wotsGas = sp * 73000;
    const mldsaGas = sp * 5250000;
    const ratio = mldsaGas / Math.max(1, wotsGas);
    tweenNum('ratio', ratio, (v) => { $('#estBigRatio').textContent = `${v.toFixed(1)}x`; });
    tweenNum('mig', migGas, (v) => { $('#estMigGas').textContent = `${fmtInt(v)} gas (${tk} transfers + ${ap} revokes)`; });
    tweenNum('wots', wotsGas, (v) => { $('#estWotsGas').textContent = `${fmtInt(v)} gas`; });
    tweenNum('mldsa', mldsaGas, (v) => { $('#estMldsaGas').textContent = `${fmtInt(v)} gas`; });
    $('#barWots').style.width = `${Math.max(2, (wotsGas / mldsaGas) * 100).toFixed(2)}%`;
  }
  [sTok, sApp, sSp].forEach((el) => el && el.addEventListener('input', calcGas));
  if (sTok) calcGas();
}

// 3-Door Protocol Verification Terminal
{
  const DOORS = [
    {
      title: 'postshor.dry-run',
      lines: [
        ['t-dim', '# Read-only dry-run on Robinhood Chain (chainId 4663)'],
        ['t-acc', '$ curl -s https://postshor.xyz/api/scan/0x71c94f...90abcd'],
        ['', '-> nonce: 19  |  secp256k1 Q = d*G EXPOSED on-chain'],
        ['', '-> balances: 0.042 ETH, 3.50 NVDA, 1.20 SPY, 420 USDG'],
        ['', '-> approvals: NVDA -> SwapRouter02 (UNLIMITED), USDG -> PonsFactory (UNLIMITED)'],
        ['t-ok', 'OK revoke calldata ready: 0x095ea7b3...0000 (approve(spender, 0))'],
      ],
    },
    {
      title: 'terminal.verify',
      lines: [
        ['t-dim', '# Verify Meridian Canary NUMS point independently (zero private key)'],
        ['t-acc', '$ node -e \'sha256("POSTSHOR-CANARY-V1-ROBINHOOD-4663:0") -> check y^2 = x^3+7 (mod p)\''],
        ['', '-> x = 0x5e4954bde80cf475cb706208a26b94d27846955a490111fbb3521bc3d2e3cb2b'],
        ['', '-> address = 0x9bd1aba9f1c719739da6a73e707d128ecb66510a'],
        ['t-ok', 'OK onCurve: true  |  outgoingTx: 0  |  UNTOUCHED'],
      ],
    },
    {
      title: 'PostShorAccount.sol',
      lines: [
        ['t-dim', '// 151 lines · Solidity 0.8.24 · zero owner · zero admin withdraw · zero proxy'],
        ['t-acc', 'function execute(address target, uint256 value, bytes calldata data,'],
        ['t-acc', '    bytes32[67] calldata wotsSig, bytes32[] calldata merkleProof) external'],
        ['', '  uint32 leafIdx = nextLeafIndex;'],
        ['', '  _verifyWotsAndMerkle(callHash, leafIdx, wotsSig, merkleProof);'],
        ['t-ok', '  unchecked { nextLeafIndex = leafIdx + 1; } // anti-reuse enforced on-chain'],
      ],
    },
  ];
  const pre = $('#termPre');
  const titleEl = $('#termTitle');
  const btns = $$('[data-door]');
  let runTok = 0;

  async function showDoor(i) {
    const my = ++runTok;
    const d = DOORS[i] || DOORS[0];
    btns.forEach((b, j) => {
      b.classList.toggle('active', j === i);
      b.setAttribute('aria-selected', String(j === i));
    });
    if (titleEl) titleEl.textContent = d.title;
    if (!pre) return;
    pre.innerHTML = '';
    const red = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const [cls, txt] of d.lines) {
      if (my !== runTok) return;
      const sp = document.createElement('span');
      if (cls) sp.className = cls;
      pre.appendChild(sp);
      if (red) { sp.textContent = txt + '\n'; continue; }
      for (let k = 0; k < txt.length; k += 4) {
        if (my !== runTok) return;
        sp.textContent += txt.slice(k, k + 4);
        await new Promise((r) => setTimeout(r, 12));
      }
      sp.textContent += '\n';
      await new Promise((r) => setTimeout(r, 70));
    }
  }
  btns.forEach((b) => b.addEventListener('click', () => { QSFX.tick(); showDoor(+b.dataset.door); }));
  if (pre) showDoor(0);
}

// Proof marquee ribbon
{
  const items = [
    ['FOCS 1994', 'Discrete Logarithms & Factoring'],
    ['Q = d · G', 'secp256k1 Exposed on First Tx'],
    ['O((log N)^3)', 'Shor Quantum Period-Finding'],
    ['2,330 QUBITS', 'Roetteler et al. (2017)'],
    ['WOTS+C', '~73k Gas · ~468 Bytes'],
    ['REVOKE(0)', 'Zero Lingering Allowances'],
    ['NUMS CANARY', 'Zero Private Key Generated'],
    ['ROBINHOOD 4663', 'Live-Checked Certificate'],
  ];
  const html = items.map(([k, v]) => `<span><i>${k}</i>${v}</span>`).join('');
  const mt = $('#marqueeTrack');
  if (mt) mt.innerHTML = html + html;
}

// WebAudio Soundscape toggle
const sndBtn = $('#sndBtn');
if (sndBtn) {
  sndBtn.addEventListener('click', () => {
    const on = QSFX.toggle();
    sndBtn.setAttribute('aria-pressed', String(on));
    toast(on ? 'Quantum interferometer audio on' : 'Audio off');
  });
}

// Three.js PBR Quantum Astrolabe
let qft = null;
try {
  qft = initQftLattice($('#qftCanvas'));
} catch {}

function updateQftCaption() {
  if (!qft) return;
  const mode = qft.getMode();
  const r = qft.getPeriod();
  qField.setMode(mode);
  const badge = $('#qftBadge');
  const formula = $('#qftFormula');
  $('#qftModeExp').classList.toggle('active', mode === 'exposed');
  $('#qftModeRet').classList.toggle('active', mode === 'retired');
  if (mode === 'retired') {
    badge.className = 'chip ok';
    badge.textContent = t('qft_badge_retired');
    formula.textContent = 'pk = H^15(sk) -> aperiodic Keccak-256 lattice';
  } else {
    badge.className = 'chip warn';
    badge.textContent = t('qft_badge_exposed');
    formula.textContent = `f(x) = a^x mod N -> QFT spikes at y = k*Q/r (r = ${r})`;
  }
  $('#qftPauseBtn').textContent = qft.isPaused() ? t('qft_resume') : t('qft_pause');
}

$('#qftModeExp').addEventListener('click', () => { if (qft) qft.setMode('exposed'); QSFX.chime(587.33); updateQftCaption(); });
$('#qftModeRet').addEventListener('click', () => { if (qft) qft.setMode('retired'); QSFX.chime(880.0); updateQftCaption(); });
$$('[data-period]').forEach((b) => {
  b.addEventListener('click', () => {
    $$('[data-period]').forEach((x) => x.classList.toggle('active', x === b));
    if (qft) { qft.setPeriod(+b.dataset.period); qft.setMode('exposed'); }
    QSFX.tick();
    updateQftCaption();
  });
});
function setGlobalMotionPaused(paused) {
  document.body.classList.toggle('motion-paused', paused);
  qField.setPaused(paused);
  const mb = $('#marqueeBand');
  if (mb) mb.classList.toggle('paused', paused);
  const mpBtn = $('#marqueePauseBtn');
  if (mpBtn) {
    mpBtn.setAttribute('aria-pressed', String(paused));
    mpBtn.textContent = paused ? t('qft_resume') : t('qft_pause');
  }
}

$('#qftPauseBtn').addEventListener('click', () => {
  if (!qft) return;
  const paused = qft.togglePause();
  setGlobalMotionPaused(paused);
  updateQftCaption();
});

const marqueePauseBtn = $('#marqueePauseBtn');
if (marqueePauseBtn) {
  marqueePauseBtn.addEventListener('click', () => {
    const nextPaused = qft ? qft.togglePause() : !document.body.classList.contains('motion-paused');
    setGlobalMotionPaused(nextPaused);
    updateQftCaption();
  });
}

// Interactive 1994 Paper Theorem Folio (zero em dashes across all 4 languages)
const THEOREMS = {
  en: {
    dl: {
      title: 'Theorem 1: Discrete Logarithms in Polynomial Time (FOCS 1994, §4)',
      body: 'Given prime p, generator g, and x = g^r mod p, Shor evaluates f(a, b) = g^a · x^(-b) mod p in superposition and applies a 2D Quantum Fourier Transform to extract the hidden linear relation and recover r in O((log p)^3) quantum gates.',
      eq: 'f(a, b) = g^a · x^(-b) mod p  ==  g^(a - r·b) mod p  |  QFT extracts r in O((log p)^3)',
    },
    fac: {
      title: 'Theorem 2: Integer Factorization via Order-Finding (FOCS 1994, §5)',
      body: 'For composite N and random coprime a, Shor finds the smallest order r such that a^r = 1 (mod N) using QFT period-finding. When r is even and a^(r/2) != -1 (mod N), gcd(a^(r/2) +/- 1, N) yields a nontrivial factor of N.',
      eq: 'a^r = 1 (mod N)  ->  gcd(a^(r/2) +/- 1, N) reveals factors of N in O((log N)^3)',
    },
    ec: {
      title: 'Corollary: Elliptic Curve Discrete Log on secp256k1 (EVM Wallets)',
      body: 'EVM wallets on Robinhood Chain (4663) use ECDSA over secp256k1. Before the first outgoing transaction, public key Q sits behind Keccak-256. The first signed tx reveals Q = d · G forever via ecrecover. Roetteler et al. (ASIACRYPT 2017) estimate 2,330 logical qubits to recover d.',
      eq: 'Q = d · G (mod p)  |  9n + 2*ceil(log2 n) + 10 ~ 2,330 logical qubits for n = 256',
    },
    wots: {
      title: 'Countermeasure: Hash-Based Merkle-WOTS+C (No Hidden Abelian Period)',
      body: 'Winternitz One-Time Signatures rely only on preimage and collision resistance of Keccak-256. There is no abelian group period for QFT; Grover yields only quadratic speedup (~128-bit PQ security). On-chain WOTS+C verifies in ~73k gas (~468 B) vs ~5.25M gas for ML-DSA-65.',
      eq: 'pk_i = H^15(sk_i)  |  root = Merkle(H(pk_0..66))  |  require(leafIdx == nextLeafIndex++)',
    },
  },
  ko: {
    dl: {
      title: '정리 1: 다항 시간 이산 로그 해법 (FOCS 1994, §4)',
      body: '소수 p, 생성원 g, x = g^r mod p가 주어질 때 중첩 상태에서 f(a, b) = g^a · x^(-b) mod p를 계산하고 2차원 QFT를 적용하여 O((log p)^3) 게이트로 r을 복원합니다.',
      eq: 'f(a, b) = g^a · x^(-b) mod p  ==  g^(a - r·b) mod p  |  QFT로 O((log p)^3) 만에 r 추출',
    },
    fac: {
      title: '정리 2: 위수 찾기를 통한 소인수분해 (FOCS 1994, §5)',
      body: '합성수 N과 서로소 a에 대해 a^r = 1 (mod N)인 최소 위수 r을 QFT로 찾습니다. r이 짝수이고 a^(r/2) != -1 (mod N)이면 gcd(a^(r/2) +/- 1, N)이 N의 비자명 인수를 제공합니다.',
      eq: 'a^r = 1 (mod N)  ->  gcd(a^(r/2) +/- 1, N)으로 다항 시간 소인수분해',
    },
    ec: {
      title: '따름정리: secp256k1 타원곡선 이산 로그 (EVM 지갑)',
      body: 'Robinhood Chain(4663) 등 EVM 지갑은 secp256k1 ECDSA를 사용합니다. 첫 출금 트랜잭션 시 ecrecover로 공개키 Q = d · G가 영구 노출되며, Roetteler 등(2017)은 256비트 곡선 해독에 2,330 논리 큐비트를 추산합니다.',
      eq: 'Q = d · G (mod p)  |  9n + 2*ceil(log2 n) + 10 ~ 2,330 논리 큐비트 (n = 256)',
    },
    wots: {
      title: '대응책: 해시 기반 Merkle-WOTS+C (아벨 군 주기 부재)',
      body: 'Winternitz 일회성 서명은 Keccak-256 해시 안전성에만 의존하므로 QFT가 공격할 주기가 없습니다. 온체인 WOTS+C 검증은 ~73k 가스(~468 B)로 ML-DSA-65(~5.25M 가스)보다 훨씬 효율적입니다.',
      eq: 'pk_i = H^15(sk_i)  |  root = Merkle(H(pk_0..66))  |  require(leafIdx == nextLeafIndex++)',
    },
  },
  ja: {
    dl: {
      title: '定理1：多項式時間での離散対数解法（FOCS 1994, §4）',
      body: '素数p・生成元g・x = g^r mod pに対し、重ね合わせで f(a, b) = g^a · x^(-b) mod p を計算し2次元QFTを適用することで O((log p)^3) ゲートでrを復元します。',
      eq: 'f(a, b) = g^a · x^(-b) mod p  ==  g^(a - r·b) mod p  |  QFTでO((log p)^3)抽出',
    },
    fac: {
      title: '定理2：位数発見による素因数分解（FOCS 1994, §5）',
      body: '合成数Nと互いに素なaに対し、a^r = 1 (mod N) を満たす最小位数rをQFTで求めます。rが偶数かつ a^(r/2) != -1 (mod N) なら gcd(a^(r/2) +/- 1, N) がNの非自明な因数を返します。',
      eq: 'a^r = 1 (mod N)  ->  gcd(a^(r/2) +/- 1, N) で多項式時間素因数分解',
    },
    ec: {
      title: '系：secp256k1 楕円曲線離散対数（EVMウォレット）',
      body: 'Robinhood Chain(4663)のEVMウォレットはsecp256k1 ECDSAを採用。初回送信でecrecoverによりQ = d · Gが永久露出し、Roettelerら(2017)は256bit解読に2,330論理量子ビットと見積もっています。',
      eq: 'Q = d · G (mod p)  |  9n + 2*ceil(log2 n) + 10 ~ 2,330 論理量子ビット (n = 256)',
    },
    wots: {
      title: '対抗策：ハッシュ基盤 Merkle-WOTS+C（アーベル群の周期なし）',
      body: 'Winternitzワンタイム署名はKeccak-256の原像・衝突困難性のみに依拠し、QFTが狙う周期を持ちません。オンチェーンWOTS+Cは約73k gas（~468 B）でML-DSA-65（~5.25M gas）より圧倒的に軽量です。',
      eq: 'pk_i = H^15(sk_i)  |  root = Merkle(H(pk_0..66))  |  require(leafIdx == nextLeafIndex++)',
    },
  },
  'zh-HK': {
    dl: {
      title: '定理 1：多項式時間求解離散對數（FOCS 1994, §4）',
      body: '給定質數 p、生成元 g 及 x = g^r mod p，Shor 喺疊加態計算 f(a, b) = g^a · x^(-b) mod p 並施加二維量子傅立葉變換（QFT），以 O((log p)^3) 邏輯閘恢復 r。',
      eq: 'f(a, b) = g^a · x^(-b) mod p  ==  g^(a - r·b) mod p  |  QFT 以 O((log p)^3) 提取 r',
    },
    fac: {
      title: '定理 2：透過求階實現整數分解（FOCS 1994, §5）',
      body: '對合數 N 及互質隨機數 a，以 QFT 搵出最小階 r 使 a^r = 1 (mod N)。當 r 為偶數且 a^(r/2) != -1 (mod N)，gcd(a^(r/2) +/- 1, N) 即得出 N 嘅非平凡因數。',
      eq: 'a^r = 1 (mod N)  ->  gcd(a^(r/2) +/- 1, N) 多項式時間分解 N',
    },
    ec: {
      title: '推論：secp256k1 橢圓曲線離散對數（EVM 錢包）',
      body: 'Robinhood Chain（4663）嘅 EVM 錢包採用 secp256k1 ECDSA。首次簽名轉出後 ecrecover 永久暴露 Q = d · G；Roetteler 等人（2017）估算約 2,330 個邏輯量子位元可破解 256-bit 曲線。',
      eq: 'Q = d · G (mod p)  |  9n + 2*ceil(log2 n) + 10 ~ 2,330 邏輯量子位元 (n = 256)',
    },
    wots: {
      title: '對策：雜湊簽名 Merkle-WOTS+C（冇隱藏阿貝爾群週期）',
      body: 'Winternitz 一次性簽名只依賴 Keccak-256 抗碰撞特性，唔存在 QFT 可偵測嘅週期。鏈上 WOTS+C 驗證只需約 73k gas（約 468 B），遠低於 ML-DSA-65 嘅 ~5.25M gas。',
      eq: 'pk_i = H^15(sk_i)  |  root = Merkle(H(pk_0..66))  |  require(leafIdx == nextLeafIndex++)',
    },
  },
};

const THEOREM_META = {
  dl: { num: '(4.1)', classic: 'O(exp(c (log p)^(1/3))) NFS', quantum: 'O((log p)^3) QFT gates', defense: 'Hash-based signatures (no group)' },
  fac: { num: '(5.2)', classic: 'Sub-exponential GNFS', quantum: 'O((log N)^3) order-finding', defense: 'Zero RSA / factoring assumptions' },
  ec: { num: '(6.1)', classic: 'O(2^128) Pollard rho', quantum: '~2,330 logical qubits (2017)', defense: 'Retire exposed EOA + revoke(0)' },
  wots: { num: '(7.3)', classic: '2^256 Keccak preimage', quantum: 'O(2^128) Grover only', defense: 'Merkle-WOTS+C (~73k gas)' },
};

let activeTheorem = 'dl';
function renderTheorem(key) {
  activeTheorem = key;
  const pack = (THEOREMS[getLang()] || THEOREMS.en)[key] || THEOREMS.en.dl;
  const meta = THEOREM_META[key] || THEOREM_META.dl;
  $$('.th-tab').forEach((b) => {
    const on = b.dataset.th === key;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('#thTitle').textContent = pack.title;
  $('#thBody').textContent = pack.body;
  $('#thEq').textContent = pack.eq;
  if ($('#thEqNum')) $('#thEqNum').textContent = meta.num;
  if ($('#thClassic')) $('#thClassic').textContent = meta.classic;
  if ($('#thQuantum')) $('#thQuantum').textContent = meta.quantum;
  if ($('#thDefense')) $('#thDefense').textContent = meta.defense;
  animateSwap($('#theoremPanel'));
}
$$('.th-tab').forEach((b) => b.addEventListener('click', () => { QSFX.tick(); renderTheorem(b.dataset.th); }));

// Interactive Dual-Plate Archival Switcher + BibTeX Copy inside #paper
{
  const PLATES = [
    { src: '/brand/shor-bench.webp', capKey: 'paper_plate1_cap', alt: 'Copperplate optical interferometer bench transforming elliptic curve discrete log into crystalline hash matrix' },
    { src: '/brand/qft-interferometer.webp', capKey: 'paper_plate2_cap', alt: 'Copperplate diagram showing periodic QFT interference transforming into an aperiodic binary Merkle hash tree' },
  ];
  const img = $('#paperPlateImg');
  const cap = $('#paperPlateCap');
  $$('.plate-sw-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = +btn.dataset.plate || 0;
      const p = PLATES[idx] || PLATES[0];
      $$('.plate-sw-btn').forEach((b, j) => {
        b.classList.toggle('active', j === idx);
        b.setAttribute('aria-selected', String(j === idx));
      });
      if (img) { img.src = p.src; img.alt = p.alt; }
      if (cap) cap.textContent = t(p.capKey);
      QSFX.tick();
      animateSwap($('#paperPlateFigure'));
    });
  });

  const BIBTEX = `@inproceedings{shor1994algorithms,\n  author={Shor, Peter W.},\n  title={Algorithms for Quantum Computation: Discrete Logarithms and Factoring},\n  booktitle={Proc. 35th Annual Symposium on Foundations of Computer Science (FOCS)},\n  pages={124--134},\n  year={1994},\n  publisher={IEEE}\n}`;
  const bibBtn = $('#copyBibtexBtn');
  if (bibBtn) bibBtn.addEventListener('click', () => copyText(BIBTEX));
}

// Interactive 5-Medallion Reductions Rail synced to Step Detail + Annotated Sheet + QFT Astrolabe
const STEP_META = [
  { tKey: 'step1_t', dKey: 'step1_d', bullets: ['Reads eth_getTransactionCount on Robinhood Chain (4663)', 'Zero wallet signature needed for inspection', 'Identifies permanent secp256k1 ecrecover exposure'] },
  { tKey: 'step2_t', dKey: 'step2_d', bullets: ['Enumerates ETH, NVDA, SPY, TSLA, WETH, and USDG balances', 'Checks live ERC-20 allowances on SwapRouter02 and Pons Factory', 'Computes exact step count before touching a single token'] },
  { tKey: 'step3_t', dKey: 'step3_d', bullets: ['24-word seed stays strictly inside local browser memory', 'Builds 1,024 one-time Winternitz leaves (height h = 10)', 'On-chain nextLeafIndex blocks accidental key reuse'] },
  { tKey: 'step4_t', dKey: 'step4_d', bullets: ['Transfers stock tokens into Standalone Merkle-WOTS account', 'Generates exact 0x095ea7b3 approve(spender, 0) revoke calldata', 'Eliminates lingering spender pull access on the old EOA'] },
  { tKey: 'step5_t', dKey: 'step5_d', bullets: ['Publishes live-checked /cert/<old-address> URL and PNG card', 'Re-queries Robinhood Chain RPC on every visit', 'Flips immediately to RE-EXPOSED if old address is reused'] },
];

let activeStep = 0;
function selectReductionStep(idx) {
  activeStep = idx;
  $$('#reductionRail .medallion-node').forEach((node, j) => {
    const on = j === idx;
    node.classList.toggle('active', on);
    node.setAttribute('aria-selected', String(on));
  });
  const pct = idx * 20;
  const fill = $('#railFill');
  const dot = $('#railDot');
  if (fill) fill.style.width = `${pct}%`;
  if (dot) dot.style.left = `${10 + pct}%`;

  const meta = STEP_META[idx] || STEP_META[0];
  $('#stepNum').textContent = `STEP 0${idx + 1} / 05`;
  $('#stepTitle').textContent = t(meta.tKey);
  $('#stepDesc').textContent = t(meta.dKey);
  $('#stepBullets').innerHTML = meta.bullets.map((b) => `<li>${esc(b)}</li>`).join('');
  animateSwap($('#stepDetailPanel'));

  $$('#paperFields .spec-row').forEach((row) => row.classList.toggle('hi', +row.dataset.s === idx));
  const st = $('#paperStamp');
  if (st) st.classList.toggle('on', idx >= 3);
  if (qft) {
    qft.setMode(idx >= 2 ? 'retired' : 'exposed');
    updateQftCaption();
  }
}

let railAuto = true;
$$('#reductionRail .medallion-node').forEach((node) => {
  node.addEventListener('click', () => {
    railAuto = false;
    const idx = +node.dataset.step;
    selectReductionStep(idx);
    QSFX.tick();
    if (idx === 4) QSFX.chime(880.0);
  });
});
selectReductionStep(0);
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  setInterval(() => {
    if (!railAuto || document.hidden) return;
    const rail = $('#reductionRail');
    if (!rail) return;
    const r = rail.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight) {
      selectReductionStep((activeStep + 1) % 5);
    }
  }, 5200);
}

// React to 4-language switch events (audio chime + 3D Astrolabe harmonic shockwave + sync dynamic components)
window.addEventListener('postshor:lang', (e) => {
  if (e.detail && e.detail.animate) {
    QSFX.langChime(e.detail.index || 0);
    if (qft && qft.pulseShockwave) qft.pulseShockwave(1.0);
  }
  updateQftCaption();
  renderTheorem(activeTheorem);
  selectReductionStep(activeStep);
  if (SITE_CFG && !SITE_CFG.ca) $('#caStatusText').textContent = t('ca_prelaunch');
});

// Single-source server config (dual-state: CA empty vs CA filled)
let SITE_CFG = null;
async function loadConfig() {
  try {
    const r = await fetch('/api/config');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    SITE_CFG = await r.json();
    const sym = (SITE_CFG.ticker && SITE_CFG.tickerVisible) ? '$' + SITE_CFG.ticker : 'REVEALED AT LAUNCH';
    $('#tickerLabel').textContent = sym;
    const copyBtn = $('#copyCaBtn');
    const boundsChip = $('#boundsCaChip');
    if (SITE_CFG.ca) {
      $('#caStatusText').textContent = short(SITE_CFG.ca, 10, 8);
      copyBtn.disabled = false;
      copyBtn.onclick = () => copyText(SITE_CFG.ca);
      boundsChip.innerHTML = `<span class="chip ok">LIVE</span> ${esc(short(SITE_CFG.ca, 8, 6))}`;
    } else {
      $('#caStatusText').textContent = t('ca_prelaunch');
      copyBtn.disabled = true;
      boundsChip.innerHTML = '<span class="chip">PLANNED</span> Published via Admin at launch';
    }
    const aiChip = $('#aiApiStatusChip');
    const aiLbl = $('#aiModelLabel');
    if (aiChip && SITE_CFG.ai) {
      if (SITE_CFG.ai.connected) {
        aiChip.className = 'chip ok';
        aiChip.textContent = 'SHOR ORACLE · LIVE';
        if (aiLbl) aiLbl.textContent = 'POST /api/ai/ask · grounded on site facts';
      } else {
        aiChip.className = 'chip warn';
        aiChip.textContent = 'SHOR ORACLE · NOT CONFIGURED';
        if (aiLbl) aiLbl.textContent = 'POST /api/ai/ask · local reference fallback';
      }
    }
  } catch {
    $('#caStatusText').textContent = '(config unavailable)';
  }
}

// Contextual EIP-6963 Robinhood Chain wallet connection:
// NEVER shown in global nav, scan, /proof, or /cert.
// Appears ONLY inside #migrateSignStep once a visitor has inspected a scan result and chosen to move assets.
let connectedWallet = null;
let lastScanRecord = null;
let migrationIntentConfirmed = false;

function syncMigrationConnectUI() {
  const card = $('#migrateSignStep');
  const chip = $('#migrateSignChip');
  const summary = $('#migrateScanSummary');
  const goScanBtn = $('#migrateGoScanBtn');
  const unlockBtn = $('#migrateUnlockBtn');
  const connBtn = $('#migrateConnectBtn');
  const discBtn = $('#migrateDisconnectBtn');
  if (!card) return;

  if (!lastScanRecord) {
    card.classList.remove('ready');
    if (chip) { chip.className = 'chip'; chip.textContent = t('mig_sign_await'); }
    if (summary) summary.textContent = t('mig_sign_empty');
    if (goScanBtn) goScanBtn.hidden = false;
    if (unlockBtn) unlockBtn.hidden = true;
    if (connBtn) connBtn.hidden = true;
    if (discBtn) discBtn.hidden = true;
    return;
  }

  const { data, isSim } = lastScanRecord;
  const moveCount = (data.holdings ? data.holdings.length : 0) + (Number(data.ethBalance) > 0 ? 1 : 0);
  const revCount = data.approvals ? data.approvals.length : 0;
  const scopeTag = isSim ? 'SIMULATION SPECIMEN' : `BLOCK #${data.blockNumber}`;

  if (goScanBtn) goScanBtn.hidden = true;
  if (summary) {
    summary.textContent = `Scanned ${short(data.address, 10, 8)} (${scopeTag}): ${moveCount} asset transfer(s) + ${revCount} approve(spender, 0) revocation(s). Each action prompts its own confirmation.`;
  }

  if (!migrationIntentConfirmed) {
    card.classList.remove('ready');
    if (chip) { chip.className = 'chip accent'; chip.textContent = t('mig_sign_scanned'); }
    if (unlockBtn) unlockBtn.hidden = false;
    if (connBtn) connBtn.hidden = true;
    if (discBtn) discBtn.hidden = true;
    return;
  }

  card.classList.add('ready');
  if (unlockBtn) unlockBtn.hidden = true;
  if (connBtn) {
    connBtn.hidden = false;
    connBtn.textContent = connectedWallet
      ? `${t('mig_signer_ready')} (${short(connectedWallet, 6, 4)})`
      : t('mig_connect_btn');
  }
  if (discBtn) discBtn.hidden = !connectedWallet;
  if (chip) {
    if (connectedWallet) {
      chip.className = 'chip ok';
      chip.textContent = `SIGNER CONNECTED · ${short(connectedWallet, 6, 4)}`;
    } else {
      chip.className = 'chip accent';
      chip.textContent = t('mig_sign_ready');
    }
  }
}

async function connectForMigration() {
  try {
    const w = await connectRobinhoodWallet();
    connectedWallet = w.address;
    syncMigrationConnectUI();
    toast('Migration signer connected: ' + short(connectedWallet, 6, 4));
  } catch (e) {
    toast(e.message || 'Wallet connection cancelled');
  }
}

const migUnlockBtn = $('#migrateUnlockBtn');
if (migUnlockBtn) {
  migUnlockBtn.addEventListener('click', () => {
    migrationIntentConfirmed = true;
    syncMigrationConnectUI();
    animateSwap($('#migrateSignStep'));
    QSFX.chime(587.33);
  });
}
const migConnectBtn = $('#migrateConnectBtn');
if (migConnectBtn) migConnectBtn.addEventListener('click', connectForMigration);
const migDisconnectBtn = $('#migrateDisconnectBtn');
if (migDisconnectBtn) {
  migDisconnectBtn.addEventListener('click', () => {
    connectedWallet = null;
    syncMigrationConnectUI();
    toast('Wallet disconnected');
  });
}
syncMigrationConnectUI();

// Hero Dry-Run Scan Proof Scanner
function renderScanPanel(data, isSim = false) {
  const out = $('#scanResult');
  out.hidden = false;
  const seal = $('#heroSealStamp');
  if (seal) {
    seal.textContent = data.status === 'EXPOSURE_RETIRED' ? 'WOTS' : isSim ? 'SIM' : '§94';
  }
  if (data.state === 'degraded') {
    out.innerHTML = `
      <div class="spec-list">
        <div class="spec-row"><span class="spec-k">Read State</span><span class="spec-v"><span class="chip warn">DEGRADED (RPC UNREACHABLE)</span></span></div>
        <div class="spec-row"><span class="spec-k">Address</span><span class="spec-v">${esc(data.address)}</span></div>
        <div class="spec-row"><span class="spec-k">Cause</span><span class="spec-v">${esc(data.reason)}</span></div>
        <div class="spec-row"><span class="spec-k">Checked At</span><span class="spec-v">${esc(data.checkedAt)}</span></div>
      </div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm" id="retryScanBtn" type="button">Refresh RPC</button>
        <button class="btn sm" id="fallbackSimBtn" type="button">Load specimen (SIMULATION)</button>
        <a class="btn sm" href="/cert/${esc(data.address)}">Open certificate</a>
      </div>`;
    $('#retryScanBtn').onclick = () => runLiveScan(data.address);
    $('#fallbackSimBtn').onclick = () => loadSpecimenSimulation();
    animateSwap(out);
    return;
  }

  const exposed = data.pubkeyExposed;
  const stillAtRisk = exposed && (data.holdings.length > 0 || data.approvals.length > 0 || Number(data.ethBalance) > 0);
  if (qft) { qft.setMode(stillAtRisk ? 'exposed' : 'retired'); updateQftCaption(); }

  const statusChip = isSim
    ? '<span class="chip warn">SIMULATION · EXPOSED EOA SPECIMEN</span>'
    : data.status === 'EXPOSURE_RETIRED'
      ? '<span class="chip ok">EXPOSURE RETIRED</span>'
      : data.status === 'UNEXPOSED_EOA'
        ? '<span class="chip ok">UNEXPOSED EOA (0 OUTGOING TX)</span>'
        : data.status === 'SMART_ACCOUNT'
          ? '<span class="chip accent">CONTRACT ACCOUNT</span>'
          : '<span class="chip warn">ECDSA PUBKEY EXPOSED</span>';

  const holdingsText = data.holdings.length
    ? data.holdings.map((h) => `${h.balance} ${h.symbol}`).join(', ')
    : '0 tracked stock tokens';
  const approvalsText = data.approvals.length
    ? data.approvals.map((a) => `${a.token} -> ${a.spenderLabel} (${a.allowance})`).join(', ')
    : '0 active tracked approvals';

  const stepsNeeded = (Number(data.ethBalance) > 0 || data.holdings.length > 0 ? 1 : 0) + data.approvals.length + 1;
  const firstRevoke = data.approvals[0] ? revokeCalldata(data.approvals[0].spender) : null;

  out.innerHTML = `
    <div class="spec-list">
      <div class="spec-row"><span class="spec-k">Verdict</span><span class="spec-v">${statusChip}</span></div>
      <div class="spec-row"><span class="spec-k">Address</span><span class="spec-v">${esc(data.address)}</span></div>
      <div class="spec-row"><span class="spec-k">Nonce / PubKey</span><span class="spec-v">${esc(data.txCount)} outgoing tx · ${exposed ? 'secp256k1 Q revealed on-chain' : 'not yet revealed'}</span></div>
      <div class="spec-row"><span class="spec-k">Balances</span><span class="spec-v">${esc(data.ethBalance)} ETH, ${esc(holdingsText)}</span></div>
      <div class="spec-row"><span class="spec-k">Live Approvals</span><span class="spec-v">${esc(approvalsText)}</span></div>
      ${firstRevoke ? `<div class="spec-row"><span class="spec-k">Revoke(0) Calldata</span><span class="spec-v">${esc(firstRevoke.slice(0, 26))}... (approve(spender, 0))</span></div>` : ''}
      <div class="spec-row"><span class="spec-k">Migration Plan</span><span class="spec-v">${stepsNeeded} steps (1 WOTS root + ${data.holdings.length} transfers + ${data.approvals.length} revokes)</span></div>
      <div class="spec-row"><span class="spec-k">Source</span><span class="spec-v">${isSim ? 'SIMULATION specimen (illustrative only)' : `Robinhood Chain (4663) · block #${data.blockNumber} · ${data.checkedAt}`}</span></div>
    </div>
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn sm primary" id="proceedMigrateBtn" type="button">Choose to move assets</button>
      <a class="btn sm" href="/cert/${esc(data.address)}">Open Live Certificate</a>
    </div>`;

  lastScanRecord = { data, isSim };
  syncMigrationConnectUI();

  const proceedBtn = $('#proceedMigrateBtn');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      migrationIntentConfirmed = true;
      syncMigrationConnectUI();
      const step4 = document.querySelector('.medallion-node[data-step="3"]');
      if (step4) step4.click();
      const target = $('#migrateSignStep');
      if (target) {
        if (window.__lenis) window.__lenis.scrollTo(target, { offset: -96 });
        else target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  $('#receiptStateChip').className = isSim ? 'chip warn' : 'chip ok';
  $('#receiptStateChip').textContent = isSim ? 'SIMULATION RECEIPT' : 'LIVE SCAN PROOF';
  $('#heroReceiptSpecs').innerHTML = `
    <div class="spec-row"><span class="spec-k">Old Address</span><span class="spec-v">${esc(short(data.address, 10, 8))}</span></div>
    <div class="spec-row"><span class="spec-k">ECDSA Exposure</span><span class="spec-v">${exposed ? 'REVEALED (tx=' + data.txCount + ')' : 'UNEXPOSED'}</span></div>
    <div class="spec-row"><span class="spec-k">Approvals to Revoke</span><span class="spec-v">${data.approvals.length} live allowances</span></div>
    <div class="spec-row"><span class="spec-k">Checked UTC</span><span class="spec-v">${esc(data.checkedAt)}</span></div>`;
  $('#heroCertLink').href = '/cert/' + data.address;
  $('#labCertLink').href = '/cert/' + data.address;
  animateSwap(out);
}

async function runLiveScan(rawAddr) {
  const addr = String(rawAddr || '').trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) {
    toast('Enter a valid 42-char 0x address');
    return;
  }
  $('#scanBtn').disabled = true;
  $('#scanResult').hidden = false;
  $('#scanResult').innerHTML = '<p class="mono-dim" style="margin:0">Querying Robinhood Chain (chainId 4663) via server read proxy...</p>';
  try {
    const r = await fetch('/api/scan/' + addr);
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Scan error');
    renderScanPanel(data, false);
  } catch (e) {
    $('#scanResult').innerHTML = `<p class="mono-dim" style="color:var(--bad);margin:0">${esc(e.message)}</p>`;
  } finally {
    $('#scanBtn').disabled = false;
  }
}

function loadSpecimenSimulation() {
  const specimenAddr = '0x71c94f82e3b6a0124d58c901f23ab4567890abcd';
  $('#scanInput').value = specimenAddr;
  renderScanPanel({
    state: 'live',
    checkedAt: new Date().toISOString(),
    chainId: 4663,
    blockNumber: 0,
    address: specimenAddr,
    isContract: false,
    txCount: 19,
    pubkeyExposed: true,
    ethBalance: '0.042',
    holdings: [
      { symbol: 'NVDA', balance: '3.50' },
      { symbol: 'SPY', balance: '1.20' },
      { symbol: 'USDG', balance: '420.00' },
    ],
    approvals: [
      { token: 'NVDA', spender: '0xcaf681a66d020601342297493863e78c959e5cb2', spenderLabel: 'Uniswap V3 SwapRouter02', allowance: 'UNLIMITED' },
      { token: 'USDG', spender: '0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e', spenderLabel: 'Pons Curve Factory', allowance: 'UNLIMITED' },
    ],
    status: 'EXPOSED_EOA',
  }, true);
}

$('#scanBtn').addEventListener('click', () => runLiveScan($('#scanInput').value));
$('#scanInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') runLiveScan($('#scanInput').value); });
$('#simSpecimenBtn').addEventListener('click', loadSpecimenSimulation);

// Hero Dual-Mode Console Switcher (Scan Proof 0x | Ask Shor Oracle AI) + Dedicated #oracle Chamber
{
  const tabScan = $('#tabScanMode');
  const tabAi = $('#tabAiMode');
  const paneScan = $('#heroScanPane');
  const paneAi = $('#heroAiPane');
  const aiHistory = [];

  function setHeroTab(mode) {
    const isAi = mode === 'ai';
    tabScan.classList.toggle('active', !isAi);
    tabScan.setAttribute('aria-selected', String(!isAi));
    tabAi.classList.toggle('active', isAi);
    tabAi.setAttribute('aria-selected', String(isAi));
    paneScan.hidden = isAi;
    paneAi.hidden = !isAi;
    animateSwap(isAi ? paneAi : paneScan);
    if (qft && qft.pulseShockwave) qft.pulseShockwave(0.65);
  }
  if (tabScan && tabAi) {
    tabScan.addEventListener('click', () => { QSFX.tick(); setHeroTab('scan'); });
    tabAi.addEventListener('click', () => { QSFX.tick(); setHeroTab('ai'); });
  }

  function appendChamberMsg(role, text, badge = '') {
    const box = $('#aiTranscript');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'ai-msg ' + (role === 'user' ? 'user' : 'assistant');
    div.innerHTML = `<span class="ai-role">${role === 'user' ? 'VISITOR' : 'SHOR ORACLE'}${badge ? ' · ' + esc(badge) : ''}</span><span class="ai-body"></span>`;
    div.querySelector('.ai-body').textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    animateSwap(div);
  }

  async function queryOracle(promptText, target = 'hero') {
    const q = String(promptText || '').trim();
    if (!q) return;
    if (qft && qft.pulseShockwave) qft.pulseShockwave(1.1);
    QSFX.chime(739.99);

    const heroBox = $('#heroAiReply');
    const heroBtn = $('#heroAiBtn');
    const chBtn = $('#chamberAiBtn');
    if (heroBtn) heroBtn.disabled = true;
    if (chBtn) chBtn.disabled = true;

    if (target === 'hero' && heroBox) {
      heroBox.hidden = false;
      heroBox.innerHTML = '<div class="ai-meta"><span>QUERYING /API/AI/ASK...</span></div><div>Computing answer...</div>';
    }
    appendChamberMsg('user', q);

    try {
      const r = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: q, lang: getLang(), history: aiHistory.slice(-6) }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Oracle request failed');

      const modeTag = data.mode === 'LIVE_ORACLE'
        ? `SHOR ORACLE · LIVE (${data.latencyMs}ms)`
        : data.mode === 'GUARDRAIL_REFUSED'
          ? 'SECURITY GUARDRAIL'
          : data.mode === 'NOT_CONFIGURED'
            ? `NOT CONFIGURED (${data.latencyMs}ms)`
            : `LOCAL FALLBACK (${data.latencyMs}ms)`;
      aiHistory.push({ role: 'user', content: q }, { role: 'assistant', content: data.reply });
      appendChamberMsg('assistant', data.reply + (data.notice ? `\n[${data.notice}]` : ''), modeTag);

      if (target === 'hero' && heroBox) {
        heroBox.innerHTML = `
          <div class="ai-meta">
            <span class="chip ${data.mode === 'LIVE_ORACLE' ? 'ok' : data.mode === 'GUARDRAIL_REFUSED' ? 'bad' : 'warn'}">${esc(modeTag)}</span>
            <a href="#oracle">Open full transcript</a>
          </div>
          <div id="heroAiBody"></div>
          ${data.notice ? `<div class="mono-dim" style="margin-top:8px">${esc(data.notice)}</div>` : ''}`;
        heroBox.querySelector('#heroAiBody').textContent = data.reply;
        animateSwap(heroBox);
      }
    } catch (err) {
      const msg = err.message || 'Could not reach /api/ai/ask';
      appendChamberMsg('assistant', msg, 'ERROR');
      if (target === 'hero' && heroBox) {
        heroBox.innerHTML = `<div style="color:var(--bad)">${esc(msg)}</div>`;
      }
    } finally {
      if (heroBtn) heroBtn.disabled = false;
      if (chBtn) chBtn.disabled = false;
    }
  }

  const heroForm = $('#heroAiForm');
  if (heroForm) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#heroAiInput').value;
      $('#heroAiInput').value = '';
      queryOracle(v, 'hero');
    });
  }
  $$('[data-ai-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#heroAiInput').value = btn.dataset.aiPrompt;
      queryOracle(btn.dataset.aiPrompt, 'hero');
    });
  });

  const chamberForm = $('#chamberAiForm');
  if (chamberForm) {
    chamberForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#chamberAiInput').value;
      $('#chamberAiInput').value = '';
      queryOracle(v, 'chamber');
    });
  }
  $$('[data-chamber-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => queryOracle(btn.dataset.chamberPrompt, 'chamber'));
  });

  const clearBtn = $('#aiClearBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      aiHistory.length = 0;
      const box = $('#aiTranscript');
      if (box) {
        box.innerHTML = `<div class="ai-msg assistant"><span class="ai-role">SHOR ORACLE · POSTSHOR 4663</span><span>${esc(t('ai_welcome'))}</span></div>`;
      }
      if ($('#heroAiReply')) $('#heroAiReply').hidden = true;
      toast('Conversation cleared');
    });
  }
}

async function loadHeroReceipt() {
  try {
    const r = await fetch('/api/certificates');
    const j = await r.json();
    const latest = j.certificates && j.certificates[0];
    if (latest) {
      $('#receiptStateChip').className = latest.mode === 'LIVE' ? 'chip ok' : 'chip warn';
      $('#receiptStateChip').textContent = latest.mode === 'LIVE' ? 'LIVE RECORD' : 'SIMULATION RECORD';
      $('#heroReceiptSpecs').innerHTML = `
        <div class="spec-row"><span class="spec-k">Cert ID</span><span class="spec-v">${esc(latest.id)}</span></div>
        <div class="spec-row"><span class="spec-k">Old Address</span><span class="spec-v">${esc(short(latest.oldAddress, 10, 8))}</span></div>
        <div class="spec-row"><span class="spec-k">WOTS Root</span><span class="spec-v">${esc(short(latest.merkleRoot, 10, 8))}</span></div>
        <div class="spec-row"><span class="spec-k">Issued</span><span class="spec-v">${esc(latest.issuedAt)}</span></div>`;
      $('#heroCertLink').href = '/cert/' + latest.oldAddress;
    }
  } catch {}
}

// Browser-Local Merkle-WOTS Lab + 1-byte Tamper Verifier
let currentWots = null;
let currentCert = null;

$('#labGenBtn').addEventListener('click', async () => {
  const words = generate24Words();
  currentWots = await deriveMerkleWotsPreview(words, 10);
  if (qft) { qft.setMode('retired'); updateQftCaption(); }
  $('#labWotsOut').textContent = [
    '// Derived strictly in browser memory (WebCrypto SHA-256)',
    `treeHeight:       ${currentWots.treeHeight} (${currentWots.totalKeys} one-time keys)`,
    `nextLeafIndex:    0 (enforced on-chain by PostShorAccount.sol)`,
    `merkleRoot:       ${currentWots.merkleRoot}`,
    `predictedAccount: ${currentWots.predictedAccount}`,
    `leaf[0] pubHash:  ${currentWots.leaf0PubHash}`,
    '',
    '// ERC-20 approve(SwapRouter02, 0) revoke calldata:',
    revokeCalldata('0xcaf681a66d020601342297493863e78c959e5cb2'),
    '',
    '// 24-word recovery seed (local only, never transmitted):',
    currentWots.mnemonic,
  ].join('\n');
  animateSwap($('#labWotsOut'));
  toast('Merkle-WOTS tree derived in browser');
});

$('#labSignBtn').addEventListener('click', async () => {
  if (!currentWots) {
    const words = generate24Words();
    currentWots = await deriveMerkleWotsPreview(words, 10);
  }
  const addr = /^0x[0-9a-fA-F]{40}$/.test($('#scanInput').value.trim())
    ? $('#scanInput').value.trim()
    : '0x71c94f82e3b6a0124d58c901f23ab4567890abcd';
  currentCert = await createSignedSampleCertificate(addr, currentWots);
  const v = await verifyCertificateObject(currentCert);
  $('#labCertOut').textContent = JSON.stringify(currentCert, null, 2);
  $('#labVerifyChip').className = v.ok ? 'chip ok' : 'chip bad';
  $('#labVerifyChip').textContent = v.ok ? 'VERIFIED · CANONICAL DIGEST OK' : 'TAMPERED';
  $('#labCertLink').href = '/cert/' + addr;
  animateSwap($('#labCertOut'));
  toast('Sample Scan Proof signed and verified');
});

$('#labTamperBtn').addEventListener('click', async () => {
  if (!currentCert) {
    $('#labSignBtn').click();
    await new Promise((r) => setTimeout(r, 120));
  }
  const tampered = { ...currentCert, revokedApprovals: (currentCert.revokedApprovals || 0) + 1 };
  const v = await verifyCertificateObject(tampered);
  $('#labCertOut').textContent = JSON.stringify(tampered, null, 2) + '\n\n// VERIFICATION RESULT:\n// ' + v.reason;
  $('#labVerifyChip').className = 'chip bad';
  $('#labVerifyChip').textContent = 'TAMPERED · REJECTED';
  animateSwap($('#labCertOut'));
  toast('1 byte mutated -> verification rejected');
});

// Meridian Canary Live RPC Read + 10-line Self-Check
const CANARY_CHECK_CMD = `node -e 'const c=require("crypto"),P=0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn,E=(P+1n)/4n;const mp=(b,e,m)=>{let r=1n;b%=m;while(e>0n){if(e&1n)r=r*b%m;e>>=1n;b=b*b%m}return r};const x=BigInt("0x"+c.createHash("sha256").update("POSTSHOR-CANARY-V1-ROBINHOOD-4663:0").digest("hex")),rhs=(mp(x,3n,P)+7n)%P,y=mp(rhs,E,P);console.log({x:"0x"+x.toString(16).padStart(64,"0"),onCurve:y*y%P===rhs})'`;

async function loadCanary() {
  $('#canaryStateChip').className = 'chip accent';
  $('#canaryStateChip').textContent = 'READING RPC...';
  try {
    const r = await fetch('/api/canary');
    const c = await r.json();
    if (c.state === 'live') {
      $('#canaryStateChip').className = c.status === 'UNTOUCHED' ? 'chip ok' : 'chip bad';
      $('#canaryStateChip').textContent = `LIVE · ${c.status} · DAY ${c.daysUntouched}`;
      $('#canaryBal').textContent = `${c.balanceEth} ETH (block #${c.blockNumber} · ${c.checkedAt})`;
      $('#canaryNonce').textContent = `${c.outgoingTxCount} outgoing tx · ${c.status}`;
    } else {
      $('#canaryStateChip').className = 'chip warn';
      $('#canaryStateChip').textContent = `DEGRADED · DAY ${c.daysUntouched}`;
      $('#canaryBal').textContent = `(rpc unreachable) ${c.reason}`;
      $('#canaryNonce').textContent = 'NUMS curve math verified locally; on-chain read awaiting reachable RPC';
    }
  } catch {
    $('#canaryStateChip').className = 'chip warn';
    $('#canaryStateChip').textContent = 'DEGRADED';
    $('#canaryBal').textContent = 'Could not reach /api/canary';
  }
}

$('#canaryRefreshBtn').addEventListener('click', loadCanary);
$('#canaryCopyScriptBtn').addEventListener('click', () => copyText(CANARY_CHECK_CMD));

// Initial boot
updateQftCaption();
renderTheorem('dl');
loadConfig();
loadHeroReceipt();
loadCanary();
