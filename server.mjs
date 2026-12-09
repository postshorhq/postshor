import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { deriveNumsCanary, keccak256 } from './lib/nums-canary.mjs';
import { evaluateScanVerdict } from './public/js/verdict.js';
import { renderScanCardPng } from './lib/scan-card.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load server-side .env (never served, never committed)
(() => {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (k && process.env[k] === undefined) process.env[k] = v;
  }
})();

const PORT = Number(process.env.PORT || 3444);
const HOST = process.env.HOST || '127.0.0.1';
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const CERTS_PATH = path.join(DATA_DIR, 'certificates.json');
const KEY_PATH = path.join(DATA_DIR, 'receipt-key.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.sol': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function readConfig() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  // Ensure default local dev admin hash exists if empty (env ADMIN_PASSWORD or local fallback "postshor-admin-1994")
  if (!cfg.admin?.passwordHash) {
    const pwd = process.env.ADMIN_PASSWORD || 'postshor-admin-1994';
    const salt = cfg.admin?.salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(pwd, salt, 64).toString('hex');
    cfg.admin = { salt, passwordHash: hash };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2));
  }
  return cfg;
}

function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2));
}

function publicConfig(cfg) {
  const { admin, ai, ...pub } = cfg;
  const aiEff = getEffectiveAiConfig();
  return {
    ...pub,
    ticker: cfg.ca ? cfg.ticker : '',
    ai: {
      connected: Boolean(aiEff.endpoint && aiEff.apiKey && aiEff.model),
    },
  };
}

function getEffectiveAiConfig() {
  return {
    endpoint: String(process.env.POOL_BASE_URL || '').trim(),
    apiKey: String(process.env.POOL_API_KEY || '').trim(),
    model: String(process.env.POOL_MODEL || '').trim(),
  };
}

function buildAiSystemPrompt(cfg) {
  const factoryAddr = cfg?.contracts?.accountFactory;
  const migrationState = factoryAddr
    ? `Live on-chain migration is enabled via PostShorAccountFactory (${factoryAddr}) with verified /cert/<address> issuance.`
    : 'Read-only scanning, approve(spender, 0) calldata preview, and local Keccak-256 WOTS+C key derivation are live; on-chain migration awaits PostShorAccountFactory deployment.';
  return `You are Shor Oracle, a concise, grounded guide for POSTSHOR on Robinhood Chain (chainId 4663).
Answer ONLY from these verified site facts and any scan results the visitor shares:
- Peter W. Shor's 1994 FOCS / 1997 SIAM paper ("Algorithms for Quantum Computation: Discrete Logarithms and Factoring") solves factoring and discrete logarithms via QFT order-finding in O((log N)^3) gates.
- EVM wallets expose secp256k1 public key Q = d*G permanently on their first outgoing transaction (detected via eth_getTransactionCount > 0). Roetteler et al. (ASIACRYPT 2017) estimate ~2,330 logical qubits for 256-bit ECDLP.
- PostShorAccount.sol is an ownerless 150-line Solidity 0.8.24 Standalone Merkle-WOTS+C account (~73k gas / ~468 B vs ~5.25M gas for ML-DSA-65) supporting ETH and stock tokens (NVDA, SPY, TSLA, WETH, USDG) plus approve(spender, 0) revocations for SwapRouter02 and Pons Factory. ${migrationState}
- Meridian Canary v1 is a trustless secp256k1 NUMS point from "POSTSHOR-CANARY-V1-ROBINHOOD-4663:0" (0x9bd1aba9f1c719739da6a73e707d128ecb66510a) with zero private key ever created.
- Always state limits honestly: PostShorAccount.sol is not yet externally audited; L2 gas payment still uses an ECDSA helper; Q-Day consensus is late 2030s to 2040s; do not claim affiliation with Robinhood Markets, Pons, or Peter W. Shor.
- Never ask for or accept private keys or seed phrases. Never mention any AI provider, gateway, or model name.
- Reply in the user's selected language (en, ko, ja, or zh-HK). Never use em dashes.`;
}

function looksLikeSecretMaterial(text) {
  const s = String(text || '').trim();
  // 64-hex private key (with or without 0x prefix)
  if (/(?:^|[^0-9a-f])(?:0x)?[0-9a-f]{64}(?:$|[^0-9a-f])/i.test(s)) {
    // Allow known public 64-hex x-coord/pubkey/calldata only if explicitly referencing canary or approve selector
    if (!/5e4954bde80cf475cb706208a26b94d27846955a490111fbb3521bc3d2e3cb2b|095ea7b3/i.test(s)) return true;
  }
  // 12 to 24 plain lowercase words resembling a BIP-39 seed phrase
  const tokens = s.split(/\s+/).filter(Boolean);
  if (tokens.length >= 12 && tokens.length <= 28) {
    const plainWords = tokens.filter((w) => /^[a-z]{3,10}$/.test(w)).length;
    const hasQuestionCue = /\?|what|how|why|when|where|explain|compare|does|is|can|should/i.test(s);
    if (plainWords >= 12 && plainWords / tokens.length >= 0.85 && !hasQuestionCue) return true;
  }
  return false;
}

function secretRefusalReply(lang) {
  if (lang === 'ko') return '개인키나 복구 시드 구문은 절대 입력하지 마세요. Shor Oracle은 시드나 개인키를 처리하지 않으며, 공개 0x 주소만 읽기 전용으로 검사할 수 있습니다.';
  if (lang === 'ja') return '秘密鍵やリカバリーシードフレーズは絶対に入力しないでください。Shor Oracleは秘密鍵を一切扱いません。公開0xアドレスのみ読取専用で確認できます。';
  if (lang === 'zh-HK') return '切勿輸入私鑰或助記詞。Shor Oracle 絕唔會處理任何私鑰或助記詞，只支援用公開 0x 地址進行唯讀檢查。';
  return 'Never paste a private key or recovery seed phrase here. Shor Oracle refuses secret key material; only public 0x addresses are needed for read-only inspection.';
}

function localOracleFallback(prompt, lang) {
  const q = String(prompt || '').toLowerCase();
  const isKo = lang === 'ko';
  const isJa = lang === 'ja';
  const isHk = lang === 'zh-HK';

  let ans = '';
  if (/expos|wallet|ecdsa|secp|nonce|키|노출|公開鍵|公鑰/.test(q)) {
    ans = isKo
      ? 'EVM 지갑은 첫 출금 트랜잭션 이전에는 Keccak-256 해시 뒤에 공개키가 숨겨져 있습니다. 하지만 단 한 번이라도 서명을 전송하면 ecrecover를 통해 secp256k1 공개점 Q = d*G가 온체인에 영구 노출됩니다. Hero의 Scan Proof 탭에 0x 주소를 붙여넣으면 노출 여부와 취소해야 할 ERC-20 승인을 즉시 확인할 수 있습니다.'
      : isJa
        ? 'EVMウォレットは初回送金前ならKeccak-256ハッシュの背後に公開鍵が隠れていますが、一度でも署名を送るとecrecoverでsecp256k1の公開点 Q = d*G が永久露出します。HeroのScan Proofタブに0xアドレスを入力すると露出状態と失効すべきApprovalを確認できます。'
        : isHk
          ? 'EVM 錢包喺首次轉出交易前，公鑰隱藏喺 Keccak-256 雜湊後面；但只要簽過一次轉出，ecrecover 就會令 secp256k1 公鑰點 Q = d*G 永久留喺鏈上。你可以喺 Hero 嘅 Scan Proof 分頁貼上 0x 地址即時檢查。'
          : 'Before an EVM wallet sends its first outgoing transaction, its secp256k1 public key sits behind a Keccak-256 hash. The moment it broadcasts one signed transaction, ecrecover reveals Q = d*G permanently on-chain. Switch to the Scan Proof tab above and paste any 0x address to check its nonce and active ERC-20 allowances.';
  } else if (/wots|gas|ml-dsa|dilithium|solid|contract|가스|ガス|合約/.test(q)) {
    ans = isKo
      ? 'PostShorAccount.sol은 150줄의 Solidity 0.8.24 독립형 계정(소유자 없음, 프록시 없음)입니다. 해시 기반 Merkle-WOTS+C 서명은 아벨 군 주기가 없어 쇼어 QFT에 내성을 가지며, 온체인 검증 비용은 약 73k 가스(~468 B)로 ML-DSA-65(~5.25M 가스)보다 약 72배 저렴합니다. 단, 아직 외부 감사를 받지 않았습니다.'
      : isJa
        ? 'PostShorAccount.solは150行のSolidity 0.8.24独立型アカウント（管理者不在・プロキシなし）です。ハッシュ基盤Merkle-WOTS+Cはアーベル群の周期を持たず、検証コストは約73k gas（~468 B）でML-DSA-65（~5.25M gas）の約1/72です。なお外部監査はまだ未完了です。'
        : isHk
          ? 'PostShorAccount.sol 係 150 行 Solidity 0.8.24 獨立帳戶（零管理員、零代理）。雜湊簽名 Merkle-WOTS+C 冇隱藏週期，鏈上驗證只需約 73k gas（約 468 B），比 ML-DSA-65（約 5.25M gas）低約 72 倍。注意合約暫未經過外部審計。'
          : 'PostShorAccount.sol is 150 lines of Solidity 0.8.24 with zero owner, zero admin withdraw, and zero proxy. Hash-based Merkle-WOTS+C has no abelian group period for Shor\'s QFT, verifying on-chain in ~73k gas (~468 B) compared to ~5.25M gas for ML-DSA-65. Disclosure: it has not yet undergone an independent third-party audit.';
  } else if (/canary|nums|bounty|카나리아|カナリア|金絲雀/.test(q)) {
    ans = isKo
      ? '자오선 카나리아(0x9bd1aba9f1c719739da6a73e707d128ecb66510a)는 "POSTSHOR-CANARY-V1-ROBINHOOD-4663:0"의 SHA-256을 x좌표로 써서 secp256k1 위에 결정적으로 생성한 NUMS 점입니다. 개인키는 단 한 번도 생성되지 않았으므로 오직 ECDLP를 푸는 것만으로 자금을 이동할 수 있습니다.'
      : isJa
        ? '子午線カナリア（0x9bd1aba9f1c719739da6a73e707d128ecb66510a）は "POSTSHOR-CANARY-V1-ROBINHOOD-4663:0" のSHA-256からsecp256k1上に決定的導出したNUMS点です。秘密鍵は一度も生成されておらず、ECDLP解読のみが資金を動かせます。'
        : isHk
          ? '子午線金絲雀（0x9bd1aba9f1c719739da6a73e707d128ecb66510a）由 "POSTSHOR-CANARY-V1-ROBINHOOD-4663:0" 嘅 SHA-256 喺 secp256k1 確定性派生為 NUMS 點，從未生成私鑰，只有破解 ECDLP 先可以轉走資金。'
          : 'Meridian Canary v1 (0x9bd1aba9f1c719739da6a73e707d128ecb66510a) is a Nothing-Up-My-Sleeve (NUMS) secp256k1 point derived deterministically from SHA-256("POSTSHOR-CANARY-V1-ROBINHOOD-4663:0"). Zero private key was ever created; only solving ECDLP can spend from it.';
  } else {
    ans = isKo
      ? '피터 쇼어의 1994년 FOCS 논문은 양자 푸리에 변환(QFT)으로 모듈러 지수 함수의 주기 r을 O((log N)^3) 게이트에 찾아내 소인수분해와 이산 로그를 다항 시간에 푸는 알고리즘을 증명했습니다. POSTSHOR는 Robinhood Chain(4663)의 노출된 ECDSA 지갑을 무소유자 Merkle-WOTS 계정으로 이전하고 approve(spender, 0)으로 승인을 취소합니다.'
      : isJa
        ? 'ピーター・ショアの1994年FOCS論文は、量子フーリエ変換（QFT）で周期rをO((log N)^3)ゲートで発見し、素因数分解と離散対数を多項式時間で解く手法を示しました。POSTSHORはRobinhood Chain(4663)の露出ECDSA資産をMerkle-WOTSへ移行し、approve(spender, 0)で承認を失効させます。'
        : isHk
          ? 'Peter Shor 喺 1994 年 FOCS 論文證明可用量子傅立葉變換（QFT）以 O((log N)^3) 邏輯閘搵出週期 r，喺多項式時間破解整數分解與離散對數。POSTSHOR 協助 Robinhood Chain（4663）用戶遷移去無管理員 Merkle-WOTS 帳戶並撤銷 approve(spender, 0) 授權。'
          : 'Peter W. Shor\'s 1994 FOCS paper proved that a Quantum Fourier Transform (QFT) finds the hidden period r of a modular exponential in O((log N)^3) gates, breaking factoring and discrete logarithms in polynomial time. Roetteler et al. (2017) estimate ~2,330 logical qubits for 256-bit secp256k1. POSTSHOR retires exposed Robinhood Chain (4663) wallets into an ownerless Merkle-WOTS account with approve(spender, 0) revocation and a live /cert/<address> receipt.';
  }
  return ans;
}

const aiRateMap = new Map();
async function handleAiAsk(body, cfg, ip) {
  const t0 = Date.now();
  const prompt = String(body.prompt || '').trim().slice(0, 1200);
  const lang = ['en', 'ko', 'ja', 'zh-HK'].includes(body.lang) ? body.lang : 'en';
  if (!prompt) return { status: 400, payload: { error: 'Enter a question first.' } };

  if (looksLikeSecretMaterial(prompt)) {
    return {
      status: 200,
      payload: {
        mode: 'GUARDRAIL_REFUSED',
        apiConnected: true,
        latencyMs: Date.now() - t0,
        reply: secretRefusalReply(lang),
      },
    };
  }

  // Basic per-IP rate guard (20 requests / minute)
  const now = Date.now();
  const win = (aiRateMap.get(ip) || []).filter((ts) => now - ts < 60000);
  if (win.length >= 20) return { status: 429, payload: { error: 'Rate limit reached (20 questions per minute).' } };
  win.push(now);
  aiRateMap.set(ip, win);

  const aiCfg = getEffectiveAiConfig();
  if (!aiCfg.endpoint || !aiCfg.apiKey || !aiCfg.model) {
    return {
      status: 200,
      payload: {
        mode: 'NOT_CONFIGURED',
        apiConnected: false,
        latencyMs: Date.now() - t0,
        reply: localOracleFallback(prompt, lang),
        notice: 'Shor Oracle live service is not configured on this server. Showing verified local reference answer.',
      },
    };
  }

  const endpointUrl = aiCfg.endpoint.endsWith('/chat/completions')
    ? aiCfg.endpoint
    : aiCfg.endpoint.replace(/\/$/, '') + '/chat/completions';

  const history = Array.isArray(body.history)
    ? body.history.slice(-6).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    : [];

  const messages = [
    { role: 'system', content: buildAiSystemPrompt(cfg) + `\nRespond in language code: ${lang}.` },
    ...history.map((m) => ({ role: m.role, content: m.content.slice(0, 800) })),
    { role: 'user', content: prompt },
  ];

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${aiCfg.apiKey}`,
      },
      body: JSON.stringify({
        model: aiCfg.model,
        messages,
        reasoning_effort: 'low',
        temperature: 0.2,
        max_tokens: 480,
      }),
      signal: ctrl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      throw new Error(`HTTP ${r.status}`);
    }
    let reply = j.choices?.[0]?.message?.content || '';
    reply = String(reply).replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/—/g, ', ').trim();
    if (!reply) throw new Error('Empty response');
    return {
      status: 200,
      payload: {
        mode: 'LIVE_ORACLE',
        apiConnected: true,
        latencyMs: Date.now() - t0,
        reply,
      },
    };
  } catch {
    return {
      status: 200,
      payload: {
        mode: 'DEGRADED_FALLBACK',
        apiConnected: true,
        latencyMs: Date.now() - t0,
        reply: localOracleFallback(prompt, lang),
        notice: 'Shor Oracle is temporarily unreachable. Showing verified local reference answer.',
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

// Persistent Ed25519 receipt signer for server-attested scan/migration records
function loadReceiptKey() {
  if (fs.existsSync(KEY_PATH)) {
    try {
      const saved = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
      const priv = crypto.createPrivateKey({ key: Buffer.from(saved.priv, 'base64'), format: 'der', type: 'pkcs8' });
      return { id: saved.id, pub: saved.pub, priv };
    } catch {}
  }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubDer = publicKey.export({ format: 'der', type: 'spki' });
  const privDer = privateKey.export({ format: 'der', type: 'pkcs8' });
  const id = '0x' + crypto.createHash('sha256').update(pubDer).digest('hex').slice(0, 40);
  const rec = { id, pub: pubDer.toString('base64'), priv: privDer.toString('base64') };
  fs.writeFileSync(KEY_PATH, JSON.stringify(rec, null, 2));
  return { id, pub: rec.pub, priv: privateKey };
}
const RECEIPT_KEY = loadReceiptKey();
const CANARY = deriveNumsCanary('POSTSHOR-CANARY-V1-ROBINHOOD-4663');

function loadCerts() {
  if (!fs.existsSync(CERTS_PATH)) return [];
  try { return JSON.parse(fs.readFileSync(CERTS_PATH, 'utf8')); } catch { return []; }
}
function saveCerts(list) {
  fs.writeFileSync(CERTS_PATH, JSON.stringify(list.slice(0, 200), null, 2));
}

// Admin session store & 5-attempt IP lockout
const sessions = new Map();
const failCounts = new Map();

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function isAdminAuthed(req) {
  const tok = parseCookies(req).pshor_admin;
  if (!tok || !sessions.has(tok)) return false;
  const exp = sessions.get(tok);
  if (Date.now() > exp) { sessions.delete(tok); return false; }
  return true;
}

// One Read Layer: Robinhood Chain (chainId 4663) RPC client with 20s cache & strict chainId assertion
const rpcCache = new Map();
async function rpcBatch(rpcUrl, calls) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 3500);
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
    clearTimeout(t);
  }
}

const padAddr = (a) => String(a).replace(/^0x/, '').toLowerCase().padStart(64, '0');
const fmtUnits = (hexVal, decimals) => {
  if (!hexVal || hexVal === '0x') return '0';
  const v = BigInt(hexVal);
  if (v === 0n) return '0';
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  const frac = (v % base).toString().padStart(decimals, '0').slice(0, 4).replace(/0+$/, '');
  return frac ? `${whole}.${frac}` : `${whole}`;
};

async function scanAddressOnChain(addr, cfg) {
  const key = `scan:${addr.toLowerCase()}`;
  const hit = rpcCache.get(key);
  if (hit && Date.now() - hit.ts < 20000) return hit.data;

  const checkedAt = new Date().toISOString();
  const tokens = cfg.trackedTokens || [];
  const spenders = cfg.knownSpenders || [];

  const calls = [
    ['eth_chainId', []],
    ['eth_blockNumber', []],
    ['eth_getTransactionCount', [addr, 'latest']],
    ['eth_getBalance', [addr, 'latest']],
    ['eth_getCode', [addr, 'latest']],
  ];
  for (const tk of tokens) {
    calls.push(['eth_call', [{ to: tk.address, data: '0x70a08231' + padAddr(addr) }, 'latest']]);
    for (const sp of spenders) {
      calls.push(['eth_call', [{ to: tk.address, data: '0xdd62ed3e' + padAddr(addr) + padAddr(sp.address) }, 'latest']]);
    }
  }

  try {
    const res = await rpcBatch(cfg.network.rpc, calls);
    const chainId = parseInt(res[0]?.result || '0x0', 16);
    if (chainId !== cfg.network.chainId) {
      throw new Error(`Chain ID mismatch: expected ${cfg.network.chainId}, got ${chainId}`);
    }
    const blockNumber = parseInt(res[1]?.result || '0x0', 16);
    const txCount = parseInt(res[2]?.result || '0x0', 16);
    const ethBalanceWei = BigInt(res[3]?.result || '0x0').toString();
    const ethBalance = fmtUnits(res[3]?.result, 18);
    const code = res[4]?.result || '0x';
    const isContract = code.length > 2;

    let idx = 5;
    const holdings = [];
    const approvals = [];
    for (const tk of tokens) {
      const balHex = res[idx++]?.result || '0x0';
      const balRaw = BigInt(balHex || '0x0');
      const balStr = fmtUnits(balHex, tk.decimals);
      if (balRaw > 0n) {
        holdings.push({
          symbol: tk.symbol,
          name: tk.name,
          address: tk.address,
          decimals: tk.decimals,
          balanceRaw: balRaw.toString(),
          balance: balStr,
        });
      }
      for (const sp of spenders) {
        const allowHex = res[idx++]?.result || '0x0';
        const allowBig = BigInt(allowHex || '0x0');
        if (allowBig > 0n) {
          const isUnlimited = allowBig > (1n << 200n);
          approvals.push({
            token: tk.symbol,
            tokenAddress: tk.address,
            spenderLabel: sp.label,
            spender: sp.address,
            allowance: isUnlimited ? 'UNLIMITED' : fmtUnits(allowHex, tk.decimals),
          });
        }
      }
    }

    const pubkeyExposed = !isContract && txCount > 0;
    const totalValueAtRiskItems = (Number(ethBalance) > 0 ? 1 : 0) + holdings.length + approvals.length;
    const status = isContract
      ? 'SMART_ACCOUNT'
      : !pubkeyExposed
        ? 'UNEXPOSED_EOA'
        : totalValueAtRiskItems === 0
          ? 'EXPOSURE_RETIRED'
          : 'EXPOSED_EOA';

    const data = {
      state: 'live',
      checkedAt,
      chainId,
      network: cfg.network.name,
      blockNumber,
      address: addr.toLowerCase(),
      isContract,
      txCount,
      pubkeyExposed,
      ethBalance,
      ethBalanceWei,
      holdings,
      approvals,
      status,
      source: cfg.network.rpc,
    };
    rpcCache.set(key, { ts: Date.now(), data });
    return data;
  } catch (err) {
    return {
      state: 'degraded',
      checkedAt,
      chainId: cfg.network.chainId,
      network: cfg.network.name,
      address: addr.toLowerCase(),
      reason: `Robinhood Chain RPC unreachable from this host (${err.cause?.code || err.message})`,
      source: cfg.network.rpc,
      holdings: [],
      approvals: [],
      status: 'UNAVAILABLE',
    };
  }
}

async function readPonsTokenInfo(ca, cfg) {
  const addr = String(ca || '').trim().toLowerCase();
  const checkedAt = new Date().toISOString();
  if (!/^0x[0-9a-f]{40}$/.test(addr)) {
    return { state: 'invalid', checkedAt, ca: addr, deployer: '', reason: 'Invalid 0x address' };
  }
  const key = 'pons:' + addr;
  const hit = rpcCache.get(key);
  if (hit && Date.now() - hit.ts < 30000) return hit.data;

  const factory = (cfg.contracts && cfg.contracts.ponsFactory) || '0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e';
  const sel = '0x' + keccak256(Buffer.from('getLaunchedToken(address)')).subarray(0, 4).toString('hex');
  try {
    const res = await rpcBatch(cfg.network.rpc, [
      ['eth_chainId', []],
      ['eth_blockNumber', []],
      ['eth_call', [{ to: factory, data: sel + padAddr(addr) }, 'latest']],
    ]);
    const chainId = parseInt(res[0]?.result || '0x0', 16);
    if (chainId !== cfg.network.chainId) throw new Error(`Chain ID mismatch ${chainId}`);
    const blockNumber = parseInt(res[1]?.result || '0x0', 16);
    const raw = String(res[2]?.result || '0x').replace(/^0x/, '');
    // Extract first non-zero 20-byte address slot returned by getLaunchedToken struct
    let deployer = '';
    for (let i = 0; i + 64 <= raw.length; i += 64) {
      const word = raw.slice(i, i + 64);
      if (/^0{24}[0-9a-f]{40}$/i.test(word) && !/^0{64}$/.test(word)) {
        const cand = '0x' + word.slice(24).toLowerCase();
        if (cand !== addr) { deployer = cand; break; }
      }
    }
    const data = {
      state: 'live',
      checkedAt,
      chainId,
      blockNumber,
      ca: addr,
      factory,
      deployer,
      foundOnPons: Boolean(deployer),
      source: cfg.network.rpc,
    };
    rpcCache.set(key, { ts: Date.now(), data });
    return data;
  } catch (err) {
    return {
      state: 'degraded',
      checkedAt,
      chainId: cfg.network.chainId,
      ca: addr,
      factory,
      deployer: '',
      foundOnPons: false,
      reason: `Robinhood Chain RPC unreachable (${err.cause?.code || err.message})`,
    };
  }
}

function findVerifiedCert(addr) {
  const clean = String(addr || '').toLowerCase();
  return loadCerts().find((c) => c.oldAddress === clean && c.verifiedOnChain) || null;
}

async function buildEnrichedScan(addr, cfg) {
  const scanData = await scanAddressOnChain(addr, cfg);
  const priorCert = findVerifiedCert(addr);
  const v = evaluateScanVerdict(scanData, priorCert, { address: addr });
  return {
    scan: {
      ...scanData,
      verdict: v.verdict,
      verdictCode: v.verdictCode,
      score: v.score,
      grade: v.grade,
      scoreArithmetic: v.scoreArithmetic,
      scoreCompact: v.scoreCompact,
      scoreBreakdown: v.breakdown,
      daysExposed: v.daysExposed,
      daysExposedLabel: v.daysExposedLabel,
      valueAtRiskSummary: v.valueAtRiskSummary,
      maskedAddress: v.maskedAddress,
      hasVerifiedCert: v.hasVerifiedCert,
      certId: v.certId,
      reexposedAfterMigration: v.reexposedAfterMigration,
    },
    evalRes: v,
    priorCert,
  };
}

const cardCache = new Map();
function getCachedCardPng(scan, evalRes) {
  const cacheKey = `${scan.address}:${scan.checkedAt}:${evalRes.verdictCode}:${evalRes.certId || ''}`;
  const hit = cardCache.get(cacheKey);
  if (hit && Date.now() - hit.ts < 60000) return hit.buf;
  const buf = renderScanCardPng(scan, evalRes, { isCanary: scan.address === CANARY.address });
  if (cardCache.size >= 64) {
    const oldest = cardCache.keys().next().value;
    if (oldest) cardCache.delete(oldest);
  }
  cardCache.set(cacheKey, { ts: Date.now(), buf });
  return buf;
}

function getCanaryDebutDate(cfg) {
  const entry = Array.isArray(cfg?.changelog)
    ? cfg.changelog.find((c) => /canary/i.test(String(c?.param || '') + ' ' + String(c?.reason || '')))
    : null;
  const raw = String(entry?.date || '2026-12-05').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '2026-12-05';
}

async function readCanaryLive(cfg) {
  const key = 'canary:v1';
  const hit = rpcCache.get(key);
  if (hit && Date.now() - hit.ts < 20000) return hit.data;

  const checkedAt = new Date().toISOString();
  const debutDate = getCanaryDebutDate(cfg);
  const launchedMs = Date.parse(`${debutDate}T00:00:00Z`);
  const daysUntouched = Math.max(1, Math.floor((Date.now() - launchedMs) / 86400000) + 1);

  try {
    const res = await rpcBatch(cfg.network.rpc, [
      ['eth_chainId', []],
      ['eth_blockNumber', []],
      ['eth_getBalance', [CANARY.address, 'latest']],
      ['eth_getTransactionCount', [CANARY.address, 'latest']],
    ]);
    const chainId = parseInt(res[0]?.result || '0x0', 16);
    if (chainId !== cfg.network.chainId) throw new Error(`Chain mismatch ${chainId}`);
    const blockNumber = parseInt(res[1]?.result || '0x0', 16);
    const balanceEth = fmtUnits(res[2]?.result, 18);
    const nonce = parseInt(res[3]?.result || '0x0', 16);
    const hasChainAnchor = balanceEth !== '0' || nonce > 0;
    const debutBasis = hasChainAnchor
      ? `Documented public debut (${debutDate} UTC) with live Robinhood Chain (4663) state.`
      : `Documented public debut in config.json changelog (${debutDate} UTC); no on-chain anchor transaction yet.`;
    const data = {
      state: 'live',
      checkedAt,
      chainId,
      blockNumber,
      ...CANARY,
      balanceEth,
      outgoingTxCount: nonce,
      status: nonce === 0 ? 'UNTOUCHED' : 'BREACHED',
      daysUntouched,
      debutDate,
      debutBasis,
    };
    rpcCache.set(key, { ts: Date.now(), data });
    return data;
  } catch (err) {
    return {
      state: 'degraded',
      checkedAt,
      chainId: cfg.network.chainId,
      ...CANARY,
      balanceEth: null,
      outgoingTxCount: null,
      status: 'UNVERIFIED_OFFLINE',
      daysUntouched,
      debutDate,
      debutBasis: `Documented public debut in config.json changelog (${debutDate} UTC); no on-chain anchor transaction yet.`,
      reason: `Robinhood Chain RPC unreachable from this host (${err.cause?.code || err.message})`,
    };
  }
}

async function buildProofPayload(cfg) {
  const t0 = Date.now();
  const canary = await readCanaryLive(cfg);
  const certs = loadCerts();
  const solSource = fs.readFileSync(path.join(__dirname, 'contracts', 'PostShorAccount.sol'), 'utf8');
  const solSha256 = crypto.createHash('sha256').update(solSource).digest('hex');
  const solLines = solSource.replace(/\r?\n$/, '').split(/\r?\n/).length;

  const claims = [
    {
      id: 'rpc-read-layer',
      status: canary.state === 'live' ? 'LIVE' : 'DEGRADED',
      title: 'Server-side Robinhood Chain (4663) read layer with chainId assertion',
      detail: canary.state === 'live'
        ? `Connected to ${cfg.network.rpc} at block #${canary.blockNumber} (chainId 4663 asserted).`
        : `Read layer is active on this server; upstream RPC is currently unreachable from this host (${canary.reason}). No fake live data is substituted.`,
      endpoint: '/api/canary',
      limit: 'Read-only proxy. Cannot sign or broadcast transactions.',
    },
    {
      id: 'nums-canary',
      status: 'LIVE',
      title: 'Trustless secp256k1 NUMS Quantum Canary (zero private key ever created)',
      detail: `Address ${CANARY.address} derived deterministically from "${CANARY.preimage}" (x=${CANARY.x.slice(0, 14)}..., y^2 === x^3 + 7 mod p: ${CANARY.curveEquationCheck}).`,
      endpoint: '/api/canary',
      limit: 'Proves mathematical absence of a known private key; funding balance depends on on-chain deposit.',
    },
    {
      id: 'wots-contract-source',
      status: cfg.contracts.accountFactory ? 'LIVE' : 'PLANNED',
      title: 'Ownerless Standalone Merkle-WOTS Smart Account (PostShorAccount.sol)',
      detail: `${solLines} lines of Solidity 0.8.24 (sha256:${solSha256.slice(0, 16)}...). Zero owner role, zero admin withdraw, zero upgradeable proxy, on-chain nextLeafIndex anti-reuse guard. ${cfg.contracts.accountFactory ? 'Factory deployed at ' + cfg.contracts.accountFactory : 'Source published; PostShorAccountFactory mainnet deployment pending.'}${cfg.contracts.referenceAccount ? ' Reference account: ' + cfg.contracts.referenceAccount + '.' : ''}`,
      endpoint: '/contracts/PostShorAccount.sol',
      limit: 'Has NOT yet undergone an independent third-party security audit.',
    },
    {
      id: 'browser-wots-derivation',
      status: 'LIVE',
      title: 'Browser-local Keccak-256 WOTS+C (67 chains, height 10) & CREATE2 predictor',
      detail: 'Keccak-256 derives 1,024 one-time 67-chain WOTS+C leaves strictly in browser memory with CREATE2 prediction matching PostShorAccountFactory.predictAccount and leaf-0 tamper testing.',
      endpoint: '/js/wots-browser.js',
      limit: 'Key derivation runs locally; on-chain account deployment requires PostShorAccountFactory address in config and explicit wallet confirmation.',
    },
    {
      id: 'live-certificates',
      status: cfg.contracts.accountFactory ? 'LIVE' : 'PLANNED',
      title: 'Live-checked Address Exposure & Migration Certificates (/cert/<address>)',
      detail: cfg.contracts.accountFactory
        ? `Re-queries Robinhood Chain on every load and verifies submitted migration txHashes on-chain before Ed25519 signing. Recorded verified migration certificates on this node: ${certs.length}.`
        : `Read-only live exposure card at /cert/<address> is active today. Verified migration certificate issuance via POST /api/certificates verifies on-chain txHashes and activates once PostShorAccountFactory is deployed. Recorded certs: ${certs.length}.`,
      endpoint: '/api/certificates',
      limit: 'Tracks native ETH + configured Robinhood Chain stock tokens & known spenders; unlisted exotic tokens require manual check.',
    },
    {
      id: 'token-registry',
      status: cfg.ca ? 'LIVE' : 'PLANNED',
      title: cfg.tickerVisible
        ? `$${cfg.ticker} token contract status (single-source admin config)`
        : 'Token contract status (single-source admin config)',
      detail: cfg.ca
        ? `Published CA ${cfg.ca} on Robinhood Chain (4663).`
        : 'PRE-LAUNCH · CA empty in config; publishes across every page with zero rebuild once entered in Admin.',
      endpoint: '/contracts',
      limit: 'Utility token only; zero price or return promise.',
    },
  ];

  const liveCount = claims.filter((c) => c.status === 'LIVE').length;
  return {
    checkedAt: new Date().toISOString(),
    tookMs: Date.now() - t0,
    protocol: cfg.siteName,
    chainId: cfg.network.chainId,
    receiptSigner: { id: RECEIPT_KEY.id, pub: RECEIPT_KEY.pub },
    summary: {
      liveClaims: liveCount,
      totalClaims: claims.length,
      canaryState: canary.state,
      canaryStatus: canary.status,
      certificatesRecorded: certs.length,
      contractLines: solLines,
      contractSha256: solSha256,
    },
    canary,
    claims,
    contracts: {
      tokenCa: cfg.ca || null,
      accountFactory: cfg.contracts.accountFactory || null,
      referenceAccount: cfg.contracts.referenceAccount || null,
      canaryNums: CANARY.address,
      usdg: cfg.contracts.usdg,
      swapRouter: cfg.contracts.swapRouter,
      ponsFactory: cfg.contracts.ponsFactory,
    },
  };
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders });
  res.end(JSON.stringify(data));
}

function serveFile(filePath, res, extraHeaders = {}) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', ...extraHeaders });
  fs.createReadStream(filePath).pipe(res);
}

function maintenanceHtml(cfg) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${cfg.siteName} · Maintenance</title>
<link rel="icon" href="/brand/favicon.png">
<link rel="stylesheet" href="/css/postshor.css">
</head><body class="maint-body"><main class="maint-card">
<img src="/brand/pshor-logo-20261205.png" alt="" width="56" height="56">
<p class="eyebrow">SITE MODE · MAINTENANCE</p>
<h1>${cfg.siteName} is in maintenance.</h1>
<p>${String(cfg.modeMessage || 'Scheduled maintenance in progress.').replace(/[<>&"]/g, '')}</p>
<p class="mono-dim">Robinhood Chain (4663) · One site. One CA. We never DM first.</p>
</main></body></html>`;
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${HOST}:${PORT}`);
  const p = u.pathname;
  const cfg = readConfig();

  // Always alive in every mode: /health, /admin, /api/admin/*, /css/*, /brand/*
  if (p === '/health') {
    return sendJson(res, 200, { ok: true, mode: cfg.siteMode, chainId: cfg.network.chainId, ts: new Date().toISOString() });
  }

  // Admin routes
  if (p === '/admin') {
    return serveFile(path.join(__dirname, 'public', 'admin.html'), res, { 'cache-control': 'no-store' });
  }

  if (p === '/api/admin/login' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || 'local';
    const fc = failCounts.get(ip) || { n: 0, until: 0 };
    if (Date.now() < fc.until) {
      return sendJson(res, 429, { error: 'Too many failed attempts. Locked for 15 minutes.' });
    }
    const raw = await readBody(req);
    let body = {};
    try { body = JSON.parse(raw || '{}'); } catch {}
    const pwd = String(body.password || '');
    const calc = crypto.scryptSync(pwd, cfg.admin.salt, 64);
    const expected = Buffer.from(cfg.admin.passwordHash, 'hex');
    const ok = calc.length === expected.length && crypto.timingSafeEqual(calc, expected);
    if (!ok) {
      fc.n += 1;
      if (fc.n >= 5) fc.until = Date.now() + 15 * 60 * 1000;
      failCounts.set(ip, fc);
      return sendJson(res, 401, { error: `Invalid password (${fc.n}/5).` });
    }
    failCounts.delete(ip);
    const tok = crypto.randomBytes(24).toString('hex');
    sessions.set(tok, Date.now() + 12 * 3600 * 1000);
    return sendJson(res, 200, { ok: true }, {
      'set-cookie': `pshor_admin=${tok}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200`,
    });
  }

  if (p === '/api/admin/logout' && req.method === 'POST') {
    const tok = parseCookies(req).pshor_admin;
    if (tok) sessions.delete(tok);
    return sendJson(res, 200, { ok: true }, {
      'set-cookie': 'pshor_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0',
    });
  }

  if (p === '/api/admin/session' && req.method === 'GET') {
    if (!isAdminAuthed(req)) return sendJson(res, 200, { authenticated: false });
    return sendJson(res, 200, { authenticated: true, config: publicConfig(cfg) });
  }

  if (p === '/api/admin/settings' && req.method === 'GET') {
    if (!isAdminAuthed(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    return sendJson(res, 200, publicConfig(cfg));
  }

  if (p === '/api/admin/settings' && req.method === 'POST') {
    if (!isAdminAuthed(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    const raw = await readBody(req);
    let body = {};
    try { body = JSON.parse(raw || '{}'); } catch { return sendJson(res, 400, { error: 'Invalid JSON' }); }

    const next = { ...cfg };
    if (body.ca !== undefined) {
      const ca = String(body.ca).trim();
      if (ca && !/^0x[0-9a-fA-F]{40}$/.test(ca)) return sendJson(res, 400, { error: 'CA must be a valid 0x40-hex address or empty.' });
      next.ca = ca;
    }
    if (body.ticker !== undefined) {
      const tk = String(body.ticker).trim().replace(/^\$/, '').toUpperCase().slice(0, 12);
      if (tk) next.ticker = tk;
    }
    if (body.tickerVisible !== undefined) {
      next.tickerVisible = Boolean(body.tickerVisible);
    }
    if (body.socials && typeof body.socials === 'object') {
      next.socials = {
        x: String(body.socials.x || '').trim(),
        telegram: String(body.socials.telegram || '').trim(),
        github: String(body.socials.github || '').trim(),
      };
    }
    if (body.siteMode && ['LIVE', 'MAINTENANCE', 'DEVELOPMENT'].includes(body.siteMode)) {
      next.siteMode = body.siteMode;
    }
    if (body.modeMessage !== undefined) {
      next.modeMessage = String(body.modeMessage).slice(0, 280);
    }
    if (body.accountFactory !== undefined) {
      const af = String(body.accountFactory).trim();
      if (af && !/^0x[0-9a-fA-F]{40}$/.test(af)) return sendJson(res, 400, { error: 'Invalid factory address.' });
      next.contracts = { ...next.contracts, accountFactory: af };
    }
    if (body.referenceAccount !== undefined) {
      const ra = String(body.referenceAccount).trim();
      if (ra && !/^0x[0-9a-fA-F]{40}$/.test(ra)) return sendJson(res, 400, { error: 'Invalid referenceAccount address.' });
      next.contracts = { ...next.contracts, referenceAccount: ra };
    }
    saveConfig(next);
    return sendJson(res, 200, { ok: true, message: 'Saved. The public site shows it now.', config: publicConfig(next) });
  }

  // Static assets allowed in all modes
  if (p.startsWith('/brand/')) {
    const fp = path.normalize(path.join(__dirname, 'brand', p.slice('/brand/'.length)));
    if (!fp.startsWith(path.join(__dirname, 'brand'))) { res.writeHead(403); return res.end(); }
    return serveFile(fp, res);
  }
  if (p.startsWith('/css/')) {
    const fp = path.normalize(path.join(__dirname, 'public', 'css', p.slice('/css/'.length)));
    if (!fp.startsWith(path.join(__dirname, 'public', 'css'))) { res.writeHead(403); return res.end(); }
    return serveFile(fp, res, { 'cache-control': 'no-cache' });
  }
  if (p.startsWith('/js/')) {
    const fp = path.normalize(path.join(__dirname, 'public', 'js', p.slice('/js/'.length)));
    if (!fp.startsWith(path.join(__dirname, 'public', 'js'))) { res.writeHead(403); return res.end(); }
    if (path.basename(fp) === 'package.json') { res.writeHead(404); return res.end('Not found'); }
    return serveFile(fp, res, { 'cache-control': 'no-cache' });
  }
  if (p === '/vendor/three.module.js' || p === '/vendor/three.core.js') {
    const fp = path.join(__dirname, 'node_modules', 'three', 'build', path.basename(p));
    return serveFile(fp, res, { 'cache-control': 'public, max-age=86400' });
  }
  if (p === '/vendor/gsap.min.js') {
    const fp = path.join(__dirname, 'node_modules', 'gsap', 'dist', 'gsap.min.js');
    return serveFile(fp, res, { 'cache-control': 'public, max-age=86400' });
  }
  if (p === '/vendor/ScrollTrigger.min.js') {
    const fp = path.join(__dirname, 'node_modules', 'gsap', 'dist', 'ScrollTrigger.min.js');
    return serveFile(fp, res, { 'cache-control': 'public, max-age=86400' });
  }
  if (p === '/vendor/lenis.min.js') {
    const fp = path.join(__dirname, 'node_modules', 'lenis', 'dist', 'lenis.min.js');
    return serveFile(fp, res, { 'cache-control': 'public, max-age=86400' });
  }
  if (p === '/contracts/PostShorAccount.sol') {
    return serveFile(path.join(__dirname, 'contracts', 'PostShorAccount.sol'), res);
  }
  if (p === '/contracts/PostShorAccountFactory.sol') {
    return serveFile(path.join(__dirname, 'contracts', 'PostShorAccountFactory.sol'), res);
  }

  // Maintenance gate for public routes
  if (cfg.siteMode === 'MAINTENANCE') {
    if (p.startsWith('/api/') || p === '/proof.json') {
      return sendJson(res, 503, { error: 'Maintenance mode active', mode: 'MAINTENANCE', message: cfg.modeMessage });
    }
    res.writeHead(503, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(maintenanceHtml(cfg));
  }

  // Public APIs
  if (p === '/api/config' && req.method === 'GET') {
    return sendJson(res, 200, publicConfig(cfg));
  }

  if (p === '/api/ai/ask' && req.method === 'POST') {
    const raw = await readBody(req);
    let body = {};
    try { body = JSON.parse(raw || '{}'); } catch { return sendJson(res, 400, { error: 'Invalid JSON' }); }
    const out = await handleAiAsk(body, cfg, req.socket.remoteAddress || 'local');
    return sendJson(res, out.status, out.payload);
  }

  if (p.startsWith('/api/pons-token/') && req.method === 'GET') {
    const ca = p.slice('/api/pons-token/'.length).trim();
    return sendJson(res, 200, await readPonsTokenInfo(ca, cfg));
  }


  if (p === '/api/canary' && req.method === 'GET') {
    return sendJson(res, 200, await readCanaryLive(cfg));
  }

  if (p.startsWith('/api/scan/') && req.method === 'GET') {
    const addr = p.slice('/api/scan/'.length).trim();
    if (!/^0x[0-9a-fA-F]{40}$/.test(addr)) {
      return sendJson(res, 400, { error: 'Expected a 42-character EVM address (0x followed by 40 hex characters).' });
    }
    const { scan } = await buildEnrichedScan(addr.toLowerCase(), cfg);
    return sendJson(res, 200, scan);
  }

  const cardMatch = p.match(/^\/api\/card\/(0x[0-9a-fA-F]{40})(?:\.png)?$/);
  if (cardMatch && req.method === 'GET') {
    const addr = cardMatch[1].toLowerCase();
    const { scan, evalRes } = await buildEnrichedScan(addr, cfg);
    const pngBuf = getCachedCardPng(scan, evalRes);
    const headers = {
      'content-type': 'image/png',
      'cache-control': 'public, max-age=20',
      'content-length': String(pngBuf.length),
    };
    if (u.searchParams.get('download') === '1') {
      headers['content-disposition'] = `attachment; filename="postshor-scan-${addr.slice(0, 10)}.png"`;
    }
    res.writeHead(200, headers);
    return res.end(pngBuf);
  }

  if (p === '/api/certificates' && req.method === 'GET') {
    return sendJson(res, 200, {
      certificates: loadCerts(),
      receiptSigner: { id: RECEIPT_KEY.id, pub: RECEIPT_KEY.pub },
    });
  }

  if (p === '/api/certificates' && req.method === 'POST') {
    const raw = await readBody(req);
    let body = {};
    try { body = JSON.parse(raw || '{}'); } catch { return sendJson(res, 400, { error: 'Invalid JSON' }); }

    const oldAddress = String(body.oldAddress || '').trim().toLowerCase();
    const destinationAccount = String(body.destinationAccount || '').trim().toLowerCase();
    const merkleRoot = String(body.merkleRoot || '').trim().toLowerCase();

    if (!/^0x[0-9a-f]{40}$/.test(oldAddress)) {
      return sendJson(res, 400, { error: 'Invalid oldAddress (expected 0x + 40 hex chars).' });
    }
    if (!/^0x[0-9a-f]{40}$/.test(destinationAccount)) {
      return sendJson(res, 400, { error: 'Invalid destinationAccount (expected 0x + 40 hex chars).' });
    }
    if (!/^0x[0-9a-f]{64}$/.test(merkleRoot)) {
      return sendJson(res, 400, { error: 'Invalid merkleRoot (expected bytes32 0x + 64 hex chars).' });
    }
    if (!Array.isArray(body.txHashes) || body.txHashes.length === 0) {
      return sendJson(res, 400, { error: 'At least one confirmed transaction hash in txHashes is required.' });
    }
    if (body.txHashes.length > 20) {
      return sendJson(res, 400, { error: 'Too many txHashes (maximum 20 per certificate).' });
    }

    const txHashes = [];
    const seenHashes = new Set();
    for (const rawHash of body.txHashes) {
      const h = String(rawHash || '').trim().toLowerCase();
      if (!/^0x[0-9a-f]{64}$/.test(h)) {
        return sendJson(res, 400, { error: `Invalid txHash format: ${String(rawHash).slice(0, 24)}` });
      }
      if (!seenHashes.has(h)) {
        seenHashes.add(h);
        txHashes.push(h);
      }
    }

    // Verify every submitted txHash on-chain before signing or storing
    const calls = [['eth_chainId', []]];
    for (const h of txHashes) {
      calls.push(['eth_getTransactionReceipt', [h]]);
      calls.push(['eth_getTransactionByHash', [h]]);
    }

    let rpcRes;
    try {
      rpcRes = await rpcBatch(cfg.network.rpc, calls);
    } catch (err) {
      return sendJson(res, 503, {
        error: `Unable to verify transactions on-chain (Robinhood Chain RPC unreachable: ${err.cause?.code || err.message}).`,
      });
    }

    const chainId = parseInt(rpcRes[0]?.result || '0x0', 16);
    if (chainId !== cfg.network.chainId) {
      return sendJson(res, 502, {
        error: `RPC chainId mismatch during verification: expected ${cfg.network.chainId}, got ${chainId}.`,
      });
    }

    const verifiedBlocks = [];
    for (let i = 0; i < txHashes.length; i++) {
      const h = txHashes[i];
      const receipt = rpcRes[1 + i * 2]?.result;
      const tx = rpcRes[2 + i * 2]?.result;
      if (!receipt || !receipt.blockNumber) {
        return sendJson(res, 422, { error: `Transaction not found or unconfirmed on Robinhood Chain: ${h}` });
      }
      if (receipt.status !== '0x1') {
        return sendJson(res, 422, { error: `Transaction reverted on-chain (status=${receipt.status}): ${h}` });
      }
      const sender = String(receipt.from || tx?.from || '').trim().toLowerCase();
      if (!sender || sender !== oldAddress) {
        return sendJson(res, 422, {
          error: `Transaction sender (${sender || 'unknown'}) does not match oldAddress (${oldAddress}): ${h}`,
        });
      }
      verifiedBlocks.push(parseInt(receipt.blockNumber, 16));
    }

    const rec = {
      id: 'cert_' + crypto.randomBytes(8).toString('hex'),
      oldAddress,
      destinationAccount,
      merkleRoot,
      mode: 'LIVE',
      verifiedOnChain: true,
      txHashes,
      verifiedBlocks,
      issuedAt: new Date().toISOString(),
      signerId: RECEIPT_KEY.id,
    };
    const sig = crypto.sign(null, Buffer.from(JSON.stringify(rec)), RECEIPT_KEY.priv).toString('base64');
    const signed = { ...rec, sig };
    const list = loadCerts();
    list.unshift(signed);
    saveCerts(list);
    return sendJson(res, 200, signed);
  }

  if (p === '/proof.json' && req.method === 'GET') {
    return sendJson(res, 200, await buildProofPayload(cfg));
  }

  // Public Pages
  if (p === '/' || p === '/index.html') return serveFile(path.join(__dirname, 'public', 'index.html'), res);
  if (p === '/docs') return serveFile(path.join(__dirname, 'public', 'docs.html'), res);
  if (p === '/proof') return serveFile(path.join(__dirname, 'public', 'proof.html'), res);
  if (p === '/contracts') return serveFile(path.join(__dirname, 'public', 'contracts.html'), res);
  if (p === '/cert' || /^\/cert\/0x[0-9a-fA-F]{40}\/?$/.test(p)) {
    const rawAddr = p.replace(/^\/cert\/?/, '').replace(/\/$/, '').toLowerCase();
    const addr = /^0x[0-9a-f]{40}$/.test(rawAddr) ? rawAddr : CANARY.address;
    const { scan, evalRes } = await buildEnrichedScan(addr, cfg);
    const baseUrl = `https://${cfg.domain || 'postshor.xyz'}`;
    const canonicalUrl = `${baseUrl}/cert/${addr}`;
    const ogImageUrl = `${baseUrl}/api/card/${addr}.png`;
    const escAttr = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));

    const ogTitle = evalRes.isLive
      ? `POSTSHOR · ${evalRes.maskedAddress} · ${evalRes.verdict} (Grade ${evalRes.grade}, ${evalRes.score}/100)`
      : `POSTSHOR · ${evalRes.maskedAddress} · Scan Degraded (RPC Unreachable)`;
    const ogDesc = evalRes.isLive
      ? `Verdict ${evalRes.verdict}, Grade ${evalRes.grade} (${evalRes.score}/100) on Robinhood Chain (4663). ${evalRes.valueAtRiskSummary}. Check yours at postshor.xyz.`
      : 'Robinhood Chain RPC is currently unreachable. Live state unverified offline. Check yours at postshor.xyz.';

    const ogMetaBlock = [
      `<title>${escAttr(ogTitle)}</title>`,
      `<meta name="description" content="${escAttr(ogDesc)}">`,
      `<link rel="canonical" href="${escAttr(canonicalUrl)}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="POSTSHOR">`,
      `<meta property="og:title" content="${escAttr(ogTitle)}">`,
      `<meta property="og:description" content="${escAttr(ogDesc)}">`,
      `<meta property="og:url" content="${escAttr(canonicalUrl)}">`,
      `<meta property="og:image" content="${escAttr(ogImageUrl)}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:type" content="image/png">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${escAttr(ogTitle)}">`,
      `<meta name="twitter:description" content="${escAttr(ogDesc)}">`,
      `<meta name="twitter:image" content="${escAttr(ogImageUrl)}">`,
    ].join('\n  ');

    const tpl = fs.readFileSync(path.join(__dirname, 'public', 'cert.html'), 'utf8');
    const html = tpl.includes('<!-- OG_META_SLOT -->')
      ? tpl.replace('<!-- OG_META_SLOT -->', ogMetaBlock)
      : tpl.replace('</head>', `  ${ogMetaBlock}\n</head>`);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(html);
  }

  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

if (!fs.existsSync(CONFIG_PATH)) {
  console.error('Missing config.json. Copy config.example.json to config.json before starting the server.');
  process.exit(1);
}

server.listen(PORT, HOST, () => {
  console.log(`POSTSHOR server running at http://${HOST}:${PORT}`);
  console.log(`Trustless NUMS Canary: ${CANARY.address} (${CANARY.preimage})`);
  console.log(`Receipt Signer ID: ${RECEIPT_KEY.id}`);
});
