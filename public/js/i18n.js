// POSTSHOR Complete 4-Language Dictionary (EN, Korean, Japanese, Hong Kong Traditional Chinese)
// with choreographed optical diffraction sweep, spring-gliding switcher thumb, and mathematical glyph-collapse morph.

export const LANGS = [
  { code: 'en', label: 'EN', short: 'EN', name: 'English' },
  { code: 'ko', label: '한국어', short: 'KR', name: 'Korean' },
  { code: 'ja', label: '日本語', short: 'JP', name: 'Japanese' },
  { code: 'zh-HK', label: '繁體中文', short: 'HK', name: 'Hong Kong Traditional Chinese' },
];

export const DICT = {
  en: {
    skip_main: 'Skip to main content',
    nav_abstract: 'Abstract',
    nav_oracle: 'AI Oracle',
    nav_paper: '1994 Paper',
    nav_reductions: 'Reductions',
    nav_canary: 'Challenge',
    nav_docs: 'Docs',
    nav_proof: 'Proof',
    nav_contracts: 'Contracts',
    btn_connect: 'Connect',
    btn_copy: 'Copy CA',
    btn_menu: 'Menu',

    hero_eyebrow: 'FOCS 1994 · BELL LABORATORIES · ROBINHOOD CHAIN 4663',
    hero_title: 'Shor broke ECDSA in 1994. Move out of the period.',
    hero_sub: 'Retire ECDSA-exposed Robinhood Chain stock wallets into an ownerless Merkle-WOTS account, revoke lingering approvals, and publish a live Scan Proof Certificate.',
    scan_label: 'Dry-run any Robinhood Chain address (read-only, no wallet required)',
    scan_placeholder: '0x... paste any Robinhood Chain address',
    scan_btn: 'Run Scan Proof',
    scan_sim_btn: 'Load specimen (SIMULATION)',
    scan_use_wallet: 'Use connected wallet',
    scan_k_status: 'Status',
    scan_k_scope: 'Scope',
    scan_v_scope: 'ETH, NVDA, SPY, TSLA, USDG + Approvals',

    tab_scan_mode: 'Scan Proof (0x)',
    tab_ai_mode: 'Ask Shor Oracle (AI)',
    ai_hero_lead: 'Ask POSTSHOR\'s Research Oracle about Shor\'s 1994 algorithm, ECDSA exposure, or Merkle-WOTS migration.',
    ai_placeholder: 'Ask about Shor\'s QFT, secp256k1 exposure, or WOTS+C gas...',
    ai_ask_btn: 'Ask Oracle',
    ai_q1: 'Is my wallet exposed?',
    ai_q2: 'WOTS+C vs ML-DSA-65 gas',
    ai_q3: 'How does Meridian Canary work?',
    ai_q4: 'Explain Shor\'s 1994 QFT',
    ai_sec_kicker: 'INTERACTIVE RESEARCH ORACLE · SERVER-PROXIED API (/API/AI/ASK)',
    ai_sec_title: 'Ask the Shor Observatory directly.',
    ai_sec_sub: 'Query Peter Shor\'s 1994 FOCS theorems, secp256k1 exposure mechanics, Merkle-WOTS calldata, or Robinhood Chain verification. Grounded strictly on site facts; never paste private keys or seed phrases.',
    ai_clear: 'Clear thread',
    ai_connect_admin: 'Configure API',
    ai_welcome: 'Ask any question about Shor\'s 1994 discrete logarithm algorithm, secp256k1 wallet exposure on Robinhood Chain, or how Merkle-WOTS+C retires exposure.',

    qft_badge_exposed: 'QFT PERIOD LOCKED',
    qft_badge_retired: 'WOTS HASH LATTICE',
    qft_pause: 'Pause',
    qft_resume: 'Resume',
    qft_period_label: 'Period r:',

    receipt_kicker: 'SCAN PROOF RECEIPT',
    receipt_open_cert: 'Open live certificate',
    receipt_all_proofs: 'All live proofs (/proof)',
    receipt_empty_chip: 'READY',
    receipt_empty_status: 'Paste any 0x address or load specimen.',
    ca_prelaunch: 'PRE-LAUNCH · CA AT LAUNCH',

    shor_kicker: 'MURRAY HILL · NOVEMBER 20 TO 22, 1994 · BELL LABORATORIES',
    shor_quote: '"A quantum computer finds the period of a modular exponential in polynomial time, and every discrete logarithm collapses with it."',
    shor_body: 'Every secp256k1 signature broadcast on Robinhood Chain leaves its public point Q = d · G permanently on-chain. POSTSHOR moves your stock tokens out of that periodic group into an ownerless hash-based account and seals the retirement proof.',
    shor_cta_paper: 'Inspect the 1994 Paper',
    shor_cta_proof: 'Read /proof Ledger',

    paper_kicker: '§2 · THE 1994 PAPER (ANCHOR ARTIFACT) · BELL LABORATORIES',
    paper_title: 'Algorithms for Quantum Computation: Discrete Logarithms and Factoring.',
    paper_lead: 'Presented at the 35th IEEE FOCS in Santa Fe (November 1994) and expanded in SIAM J. Comput. 26(5):1484-1509 (October 1997). Every mechanism in POSTSHOR descends directly from its theorems.',
    paper_plate1_cap: 'PLATE I · Optical Bench Blueprint · Elliptic Curve -> Beam-Splitter -> Merkle Hash Matrix',
    paper_plate2_cap: 'PLATE II · Left: periodic QFT interference exploited by Shor. Right: aperiodic binary Merkle-WOTS hash tree.',
    paper_tab_dl: '§4 Discrete Log',
    paper_tab_fac: '§5 Factoring',
    paper_tab_ec: '§6 secp256k1',
    paper_tab_wots: '§7 WOTS+C',
    paper_cite: 'PRIMARY ARTIFACT · P. W. Shor, FOCS 1994, pp. 124-134 · SIAM J. Comput. 26(5), 1997 · arXiv:quant-ph/9508027',
    paper_k_red: 'Core Reduction',
    paper_v_red: 'Factoring & Discrete Log -> Order-Finding via Quantum Fourier Transform (QFT)',
    paper_k_comp: 'Quantum Complexity',
    paper_v_comp: 'O((log N)^3) gates in polynomial time vs sub-exponential classical',
    paper_k_qubits: '256-bit ECDLP Resource',
    paper_v_qubits: '2,330 logical qubits (Roetteler, Naehrig, Svore, Lauter · ASIACRYPT 2017)',
    paper_k_gas: 'EVM Verification Cost',
    paper_v_gas: '~468 B / ~73k gas for WOTS+C vs ~5.25M gas for ML-DSA-65 (FIPS 204)',

    red_kicker: '§3 · PERIOD COLLAPSE · FIVE REDUCTIONS FROM EXPOSED EOA TO RETIRED RECEIPT',
    red_title: 'Five verifiable reductions with live Scan Proof Receipt and revoke calldata.',
    red_sub: 'POSTSHOR handles the full migration path: asset and approval inventory, browser-local WOTS key tree derivation, transfer, approve(spender, 0) revocation, and a live-checked retirement certificate.',
    step1_short: 'Exposure',
    step2_short: 'Census',
    step3_short: 'Merkle-WOTS',
    step4_short: 'Revoke(0)',
    step5_short: 'Receipt',
    step1_t: 'I. Public Key Exposure',
    step1_d: 'Query Robinhood Chain nonce to verify whether ecrecover has permanently exposed Q = d · G on-chain.',
    step2_t: 'II. Asset & Approval Census',
    step2_d: 'Enumerate ETH, Robinhood stock tokens (NVDA, SPY, TSLA, WETH, USDG), and every live ERC-20 allowance.',
    step3_t: 'III. Merkle-WOTS Derivation',
    step3_d: 'Generate a 24-word seed strictly in browser memory to build a 1,024-key Merkle-WOTS root. The contract enforces nextLeafIndex on-chain.',
    step4_t: 'IV. Transfer & Revoke(0)',
    step4_d: 'Move balances to your Standalone Merkle-WOTS account, then send approve(spender, 0) on every exposed allowance.',
    step5_t: 'V. Live Scan Proof Receipt',
    step5_d: 'Publish /cert/<old-address>. Re-checks Robinhood Chain live: EXPOSURE RETIRED while empty; flips to RE-EXPOSED if reused.',
    sheet_kicker: 'ANNOTATED MIGRATION PROOF · STEP-BY-STEP FIELD TRACE',
    sheet_hint: 'Select any reduction above to inspect its on-chain state transition and watch the QFT Astrolabe react.',
    mig_sign_kicker: 'STEP IV · MIGRATION SIGNING (CONTEXTUAL ONLY)',
    mig_sign_title: 'Connect only when you are ready to move scanned assets.',
    mig_sign_await: 'AWAITING SCAN RESULT',
    mig_sign_scanned: 'SCAN RESULT REVIEWED',
    mig_sign_ready: 'READY TO SIGN APPROVED MOVES',
    mig_sign_explain: 'Scanning an address, reading /proof, and checking /cert never ask for a wallet connection. Connecting here only signs the moves you approve, one confirmation per asset, and nothing else.',
    mig_sign_empty: 'Run a read-only address scan above first to review exposed balances and approvals before any wallet connection appears.',
    mig_go_scan: 'Run read-only scan first',
    mig_choose_move: 'Choose to move assets',
    mig_connect_btn: 'Connect wallet to sign moves',
    mig_signer_ready: 'Signer connected',
    mig_disconnect_btn: 'Disconnect',

    parts_kicker: 'STANDALONE SMART ACCOUNT · ZERO OWNER',
    parts_title: 'Six parts, 151 lines of Solidity.',
    parts_sub: 'No ERC-4337 bundler lock-in. No upgrade proxy. Anyone can audit the entire contract in three minutes on Robinhood Chain Blockscout.',
    parts_k_src: 'Contract Source',
    parts_k_own: 'Owner Withdraw',
    parts_v_own: 'None',
    parts_k_guard: 'Key State Guard',
    parts_read_sol: 'Read PostShorAccount.sol',
    p1_t: 'Exposure Oracle',
    p1_d: 'Checks Robinhood Chain nonce and outgoing signatures to distinguish hidden Keccak addresses from exposed secp256k1 keys.',
    p2_t: 'Approval Revoker',
    p2_d: 'Generates exact ERC-20 approve(spender, 0) calldata for every active Router and Pons Factory allowance on the old address.',
    p3_t: 'Browser-Local WOTS+C',
    p3_d: 'Derives 67 Keccak-256 hash chains deterministically from a 24-word seed in browser memory. Zero seed bytes leave your device.',
    p4_t: 'On-Chain nextLeafIndex',
    p4_d: 'Enforces strict sequential leaf consumption in storage so one-time keys can never be accidentally reused across browsers.',
    p5_t: 'Root Rotation Hatch',
    p5_d: 'Supports rotateRoot(newRoot) before tree exhaustion so a long-lived account never traps funds when 1,024 keys near completion.',
    p6_t: 'Live Retirement Certificate',
    p6_d: 'Public /cert/<address> route re-reads chain state on every visit, flipping from EXPOSURE RETIRED to RE-EXPOSED if reused.',

    est_kicker: 'MIGRATION & VERIFICATION GAS ESTIMATOR · ILLUSTRATIVE BENCHMARK',
    est_chip: 'WOTS+C (~73K GAS) VS ML-DSA-65 (~5.25M GAS)',
    est_l_tokens: 'Stock tokens to transfer',
    est_l_approvals: 'Active approvals to revoke (approve 0)',
    est_l_spends: 'Future post-quantum spends (1 year)',
    est_k_mig: 'One-time Migration Gas',
    est_k_wots: 'POSTSHOR WOTS+C Spends',
    est_k_mldsa: 'ML-DSA-65 Equivalent',
    est_k_ratio: 'On-Chain Gas Ratio',

    lab_kicker: 'INTERACTIVE MINIATURE · LOCAL BROWSER CRYPTO (NO FUNDS MOVED)',
    lab_badge: 'SIMULATION · LOCAL BROWSER ONLY',
    lab_title: 'Derive a 24-word Merkle-WOTS tree, inspect revoke calldata, and tamper-test the receipt',
    lab_sub: 'WebCrypto SHA-256 runs strictly inside this tab. Zero seed bytes leave your browser. Click Tamper to mutate 1 byte and watch canonical verification reject it.',
    lab_gen: '1. Derive 24-word WOTS tree',
    lab_sign: '2. Issue sample Scan Proof',
    lab_tamper: '3. Tamper 1 byte & re-verify',
    lab_cert_link: 'Open Live Certificate',
    lab_left_head: 'MERKLE-WOTS TREE & REVOKE CALLDATA (LOCAL ONLY)',
    lab_right_head: 'SCAN PROOF RECEIPT VERIFIER',
    lab_await: 'AWAITING PROOF',

    pano_kicker: 'PLATE IV · CONTINUOUS REDUCTION FRIEZE',
    pano_desc: 'Modular Ring a^x mod N -> Double-Slit Superposition -> QFT Frequency Spires -> Crystalline Merkle-WOTS Shield.',

    doors_kicker: 'THREE DOORS · ONE VERIFIABLE PROTOCOL BEHIND THEM',
    doors_title: 'Check in the browser, script from the terminal, or audit the Solidity.',
    door1_t: 'I. Browser Dry-Run',
    door1_d: 'No install, no wallet connect. Live Robinhood Chain RPC inventory and revoke calldata.',
    door2_t: 'II. Independent Terminal Verify',
    door2_d: 'Verify the NUMS Canary curve math and /proof.json without trusting this website.',
    door3_t: 'III. Standalone Solidity Contract',
    door3_d: '151 lines of Solidity 0.8.24. Zero owner, zero proxy, on-chain nextLeafIndex.',

    canary_kicker: '§4 · THE DISCRETE LOG CHALLENGE · MERIDIAN CANARY (TRUSTLESS NUMS)',
    canary_title: 'An open instance of Shor\'s 1994 problem with zero private key ever created.',
    canary_sub: 'Derived deterministically on secp256k1 from "POSTSHOR-CANARY-V1-ROBINHOOD-4663:0" as a Nothing-Up-My-Sleeve (NUMS) point. Nobody, including the authors, holds the private key. Only solving ECDLP moves the funds.',
    canary_cap: 'PLATE III · Meridian Canary v1 · Interactive WebGL Relief · NUMS Point',
    canary_refresh: 'Refresh RPC',
    canary_verify_btn: 'Copy 10-line self-check',

    bounds_kicker: '§5 · OPEN BOUNDS & ASSUMPTIONS · WEAKEST POINTS FIRST',
    bounds_title: 'Every limit stated plainly before you move a single token.',
    bounds_card_h: 'LIVE VS PLANNED · WRITTEN LIMITS',
    faq1_q: 'Has the PostShorAccount WOTS contract been externally audited?',
    faq1_a: 'No. It has NOT undergone an independent third-party audit yet. The contract is intentionally minimal (151 lines of Solidity 0.8.24, zero owner role, zero admin withdraw, zero proxy) so anyone can read it in 3 minutes. Start only with small balances until audited.',
    faq2_q: 'Does migrating erase my old ECDSA public key?',
    faq2_a: 'No. Once an address sends an outgoing transaction, its secp256k1 public key stays permanently on-chain. Migration retires the exposure by emptying balances and revoking every ERC-20 approval on that old address.',
    faq3_q: 'Is L2 gas payment post-quantum?',
    faq3_a: 'No, disclosed openly. Any small ECDSA helper wallet holding pocket ETH can pay gas to call execute(target, value, data, wotsSig, merkleProof), while spending authority comes strictly from the WOTS signature and on-chain nextLeafIndex.',
    faq4_q: 'Is Q-Day tomorrow? Should I panic?',
    faq4_a: 'No. Expert consensus puts cryptographically relevant quantum computers around the late 2030s to 2040s (median ~2040). POSTSHOR is calm engineering readiness and verifiable proof.',

    footer_tagline: 'Post-quantum migration and verifiable retirement proofs on Robinhood Chain (4663).',
    footer_col1: 'Protocol',
    footer_col2: 'Verification',
    footer_col3: 'Registry',
    footer_note: 'POSTSHOR · Robinhood Chain (4663) · One site. One CA. We never DM first.',
    footer_disc: 'Not affiliated with Robinhood Markets, Pons, or Peter W. Shor. Open utility protocol, not financial advice.',

    proof_eyebrow: 'PROOF CULTURE · ZERO TRUST ASSUMED · ROBINHOOD CHAIN (4663)',
    proof_h1: 'Every claim, next to something anyone can check.',
    proof_sub: 'Built live from /proof.json on each load. Claims that are unlaunched or unreachable say so plainly, never blurred and never faked.',
    proof_k1: 'claims live now',
    proof_k2: 'lines in PostShorAccount.sol',
    proof_k3: 'Meridian Canary state',
    proof_k4: 'recorded migration certs',
    proof_refresh: 'Refresh live check',
    proof_term_eyebrow: 'CHECK IT WITHOUT TRUSTING THIS PAGE',
    proof_term_h2: 'Independent terminal verification',

    cert_eyebrow: 'ANCHOR ARTIFACT · LIVE-CHECKED SCAN PROOF CERTIFICATE · ROBINHOOD CHAIN (4663)',
    cert_h1: 'Exposure Retirement Certificate',
    cert_sub: 'This certificate queries Robinhood Chain live on every load. An address stays EXPOSURE RETIRED only while balances and tracked ERC-20 approvals remain zero.',
    cert_recheck: 'Re-check RPC',
    cert_download: 'Download PNG Card',
    cert_copy_url: 'Copy Cert Link',
    cert_share_x: 'Share on X',
    cert_canvas_kicker: 'CLIENT-RENDERED SHARE CARD (CANVAS PNG)',

    contracts_eyebrow: 'OFFICIAL ADDRESS REGISTRY · ROBINHOOD CHAIN (4663)',
    contracts_h1: 'Contracts & Registry',
    contracts_sub: 'If an address is not on this page, it is not us. One site. One CA. We never DM first. Every slot below reads live from server config.',
    contracts_changelog_h2: 'Public Parameter Changelog',
  },

  ko: {
    skip_main: '본문으로 건너뛰기',
    nav_abstract: '초록',
    nav_oracle: 'AI 오라클',
    nav_paper: '1994 논문',
    nav_reductions: '5단계 환원',
    nav_canary: '이산로그',
    nav_docs: '문서',
    nav_proof: '증명',
    nav_contracts: '컨트랙트',
    btn_connect: '지갑 연결',
    btn_copy: 'CA 복사',
    btn_menu: '메뉴',

    hero_eyebrow: 'FOCS 1994 · 벨 연구소 · ROBINHOOD CHAIN 4663',
    hero_title: '쇼어는 1994년에 ECDSA를 깼습니다. 주기 밖으로 이동하세요.',
    hero_sub: '공개키가 노출된 Robinhood Chain 주식 토큰을 소유자 없는 Merkle-WOTS 계정으로 이전하고, 잔존 승인을 취소한 뒤 실시간 스캔 증명서를 발행합니다.',
    scan_label: 'Robinhood Chain 주소 드라이런 스캔 (읽기 전용, 지갑 연결 불필요)',
    scan_placeholder: '0x... Robinhood Chain 주소를 붙여넣으세요',
    scan_btn: '스캔 증명 실행',
    scan_sim_btn: '표본 불러오기 (SIMULATION)',
    scan_use_wallet: '연결된 지갑 사용',
    scan_k_status: '상태',
    scan_k_scope: '검사 범위',
    scan_v_scope: 'ETH, NVDA, SPY, TSLA, USDG + 승인 한도',

    tab_scan_mode: '스캔 증명 (0x)',
    tab_ai_mode: '쇼어 AI 오라클 질문',
    ai_hero_lead: '쇼어의 1994년 알고리즘, ECDSA 노출 여부, Merkle-WOTS 마이그레이션에 대해 무엇이든 질문하세요.',
    ai_placeholder: '쇼어 QFT, secp256k1 노출, WOTS+C 가스비 등을 물어보세요...',
    ai_ask_btn: '오라클 질문',
    ai_q1: '내 지갑이 노출됐나요?',
    ai_q2: 'WOTS+C vs ML-DSA-65 가스',
    ai_q3: '자오선 카나리아 원리는?',
    ai_q4: '쇼어 1994 QFT 설명',
    ai_sec_kicker: '인터랙티브 연구 오라클 · 서버 프록시 API (/API/AI/ASK)',
    ai_sec_title: '쇼어 관측소에 직접 질문하세요.',
    ai_sec_sub: '피터 쇼어 1994 FOCS 정리, secp256k1 노출 원리, Merkle-WOTS 콜데이터를 바로 질문할 수 있습니다. 개인키나 시드 구문은 절대 입력하지 마세요.',
    ai_clear: '대화 초기화',
    ai_connect_admin: 'API 설정',
    ai_welcome: '쇼어의 1994년 이산 로그 알고리즘, Robinhood Chain 지갑 노출 여부, Merkle-WOTS+C 마이그레이션에 대해 질문해 보세요.',

    qft_badge_exposed: 'QFT 주기 고정됨',
    qft_badge_retired: 'WOTS 해시 격자',
    qft_pause: '정지',
    qft_resume: '재개',
    qft_period_label: '주기 r:',

    receipt_kicker: '스캔 증명 영수증',
    receipt_open_cert: '실시간 증명서 열기',
    receipt_all_proofs: '전체 실시간 증명 (/proof)',
    receipt_empty_chip: '준비됨',
    receipt_empty_status: '0x 주소를 입력하거나 표본을 불러오세요.',
    ca_prelaunch: '런칭 전 · 런칭 시 CA 공개',

    shor_kicker: '머레이 힐 · 1994년 11월 20일-22일 · 벨 연구소',
    shor_quote: '"양자 컴퓨터는 모듈러 지수 함수의 주기를 다항 시간에 찾아내며, 모든 이산 로그는 그 주기 속에서 무너집니다."',
    shor_body: 'Robinhood Chain에 전송된 모든 secp256k1 서명은 공개점 Q = d · G를 체인에 영구 노출합니다. POSTSHOR는 주식 토큰을 주기 군 밖의 무소유자 해시 계정으로 옮기고 퇴역 증명을 봉인합니다.',
    shor_cta_paper: '1994년 논문 살펴보기',
    shor_cta_proof: '/proof 원장 보기',

    paper_kicker: '§2 · 1994년 원논문 (핵심 아티팩트) · 벨 연구소',
    paper_title: '양자 계산을 위한 알고리즘: 이산 로그와 소인수분해.',
    paper_lead: '1994년 11월 산타페 제35회 IEEE FOCS에서 발표되고 1997년 SIAM J. Comput. 26(5)에 확장 게재되었습니다. POSTSHOR의 모든 구조는 이 정리에서 출발합니다.',
    paper_plate1_cap: '도판 I · 광학 벤치 설계도 · 타원곡선 -> 빔 스플리터 -> 머클 해시 행렬',
    paper_plate2_cap: '도판 II · 왼쪽: 쇼어 QFT가 포착하는 주기 간섭. 오른쪽: 비주기 이진 Merkle-WOTS 해시 트리.',
    paper_tab_dl: '§4 이산 로그',
    paper_tab_fac: '§5 소인수분해',
    paper_tab_ec: '§6 secp256k1',
    paper_tab_wots: '§7 WOTS+C',
    paper_cite: '원전 아티팩트 · P. W. Shor, FOCS 1994, pp. 124-134 · SIAM J. Comput. 26(5), 1997 · arXiv:quant-ph/9508027',
    paper_k_red: '핵심 환원',
    paper_v_red: '소인수분해 & 이산 로그 -> 양자 푸리에 변환(QFT) 주기 찾기',
    paper_k_comp: '양자 복잡도',
    paper_v_comp: 'O((log N)^3) 게이트 다항 시간 (고전 준지수 시간 대비)',
    paper_k_qubits: '256비트 ECDLP 자원',
    paper_v_qubits: '2,330 논리 큐비트 (Roetteler, Naehrig, Svore, Lauter · ASIACRYPT 2017)',
    paper_k_gas: 'EVM 검증 비용',
    paper_v_gas: 'WOTS+C 약 468 B / ~73k 가스 vs ML-DSA-65 (FIPS 204) ~5.25M 가스',

    red_kicker: '§3 · 주기 붕괴 · 노출 EOA에서 퇴역 영수증까지 5단계 환원',
    red_title: '실시간 스캔 증명 영수증과 승인 취소 콜데이터를 포함한 5단계 환원.',
    red_sub: '자산 및 승인 전수 조사, 브라우저 로컬 WOTS 키 트리 파생, 자산 이전, approve(spender, 0) 승인 취소, 실시간 퇴역 증명서 발급까지 전체 경로를 처리합니다.',
    step1_short: '노출 확인',
    step2_short: '자산 조사',
    step3_short: 'Merkle-WOTS',
    step4_short: '승인 취소',
    step5_short: '증명서',
    step1_t: 'I. 공개키 노출 확인',
    step1_d: 'Robinhood Chain 논스를 조회하여 ecrecover로 Q = d · G가 영구 노출되었는지 확인합니다.',
    step2_t: 'II. 자산 및 승인 전수 조사',
    step2_d: 'ETH, 주식 토큰(NVDA, SPY, TSLA, WETH, USDG) 및 살아 있는 모든 ERC-20 승인 한도를 수집합니다.',
    step3_t: 'III. Merkle-WOTS 파생',
    step3_d: '브라우저 메모리에서만 24단어 시드로 1,024개 키 Merkle-WOTS 루트를 생성합니다. 컨트랙트가 온체인 nextLeafIndex를 강제합니다.',
    step4_t: 'IV. 이전 및 Approve(0) 취소',
    step4_d: '독립형 Merkle-WOTS 계정으로 잔액을 이동한 뒤 노출된 모든 승인에 approve(spender, 0)를 실행합니다.',
    step5_t: 'V. 실시간 스캔 증명 영수증',
    step5_d: '/cert/<구주소> 발행. 잔액과 승인이 0일 때 EXPOSURE RETIRED, 재사용 시 즉시 RE-EXPOSED로 전환됩니다.',
    sheet_kicker: '주석 처리된 마이그레이션 증명 · 단계별 필드 추적',
    sheet_hint: '위 환원 단계를 선택해 온체인 상태 전이와 QFT 천구의 반응을 확인하세요.',
    mig_sign_kicker: 'STEP IV · 마이그레이션 서명 (문맥적 연결)',
    mig_sign_title: '스캔된 자산을 실제로 이전할 준비가 되었을 때만 연결하세요.',
    mig_sign_await: '스캔 결과 대기 중',
    mig_sign_scanned: '스캔 결과 확인 완료',
    mig_sign_ready: '승인된 이전 서명 준비 완료',
    mig_sign_explain: '주소 스캔, /proof 조회, /cert 확인은 지갑 연결을 절대 요구하지 않습니다. 여기에서의 연결은 사용자가 직접 승인한 이전만 자산당 1회 확인으로 서명하며 그 외 어떤 작업도 수행하지 않습니다.',
    mig_sign_empty: '먼저 위에서 읽기 전용 주소 스캔을 실행해 노출된 잔액과 승인을 확인해야 지갑 연결 단계가 표시됩니다.',
    mig_go_scan: '읽기 전용 스캔 먼저 실행',
    mig_choose_move: '자산 이전 선택',
    mig_connect_btn: '이전 서명을 위해 지갑 연결',
    mig_signer_ready: '서명 지갑 연결됨',
    mig_disconnect_btn: '연결 해제',

    parts_kicker: '독립형 스마트 계정 · 소유자 없음',
    parts_title: '6개 구성 요소, 151줄의 Solidity.',
    parts_sub: 'ERC-4337 번들러 종속 없음. 업그레이드 프록시 없음. Robinhood Chain Blockscout에서 누구나 3분 안에 전체 코드를 읽을 수 있습니다.',
    parts_k_src: '컨트랙트 소스',
    parts_k_own: '관리자 인출',
    parts_v_own: '없음',
    parts_k_guard: '키 상태 가드',
    parts_read_sol: 'PostShorAccount.sol 읽기',
    p1_t: '노출 오라클',
    p1_d: 'Robinhood Chain 논스와 출금 서명을 대조해 숨겨진 Keccak 주소와 노출된 secp256k1 키를 구분합니다.',
    p2_t: '승인 취소기',
    p2_d: '기존 주소에 남아 있는 라우터 및 Pons 팩토리 승인에 대해 정확한 approve(spender, 0) 콜데이터를 생성합니다.',
    p3_t: '브라우저 로컬 WOTS+C',
    p3_d: '브라우저 메모리에서 24단어 시드로부터 67개 Keccak-256 해시 체인을 파생합니다. 시드는 기기 밖으로 나가지 않습니다.',
    p4_t: '온체인 nextLeafIndex',
    p4_d: '스토리지에 순차 리프 소비를 강제해 여러 브라우저에서도 일회성 키가 실수로 재사용되지 않게 합니다.',
    p5_t: '루트 회전 탈출구',
    p5_d: '1,024개 키 소진 전 rotateRoot(newRoot)를 지원해 장기 계정의 자산이 묶이지 않도록 보장합니다.',
    p6_t: '실시간 퇴역 증명서',
    p6_d: '공개 /cert/<주소> 경로가 매 방문마다 체인 상태를 다시 읽어 재사용 시 RE-EXPOSED로 즉시 전환합니다.',

    est_kicker: '마이그레이션 및 검증 가스 추정기 · 참고 벤치마크',
    est_chip: 'WOTS+C (~73K 가스) 대 ML-DSA-65 (~5.25M 가스)',
    est_l_tokens: '이전할 주식 토큰 수',
    est_l_approvals: '취소할 활성 승인 수 (approve 0)',
    est_l_spends: '향후 양자 내성 지출 횟수 (1년)',
    est_k_mig: '1회 마이그레이션 가스',
    est_k_wots: 'POSTSHOR WOTS+C 지출',
    est_k_mldsa: 'ML-DSA-65 환산 가스',
    est_k_ratio: '온체인 가스 절감 비율',

    lab_kicker: '인터랙티브 미니어처 · 로컬 브라우저 암호 연산 (자금 이동 없음)',
    lab_badge: 'SIMULATION · 로컬 브라우저 전용',
    lab_title: '24단어 Merkle-WOTS 트리 생성, 승인 취소 콜데이터 확인 및 1바이트 변조 테스트',
    lab_sub: 'WebCrypto SHA-256이 이 탭 내부에서만 실행됩니다. 시드는 네트워크로 전송되지 않습니다. 변조 버튼을 눌러 1바이트 변경 시 즉시 거절되는지 확인하세요.',
    lab_gen: '1. 24단어 WOTS 트리 파생',
    lab_sign: '2. 샘플 스캔 증명 발급',
    lab_tamper: '3. 1바이트 변조 후 재검증',
    lab_cert_link: '실시간 증명서 열기',
    lab_left_head: 'MERKLE-WOTS 트리 및 REVOKE(0) 콜데이터 (로컬 전용)',
    lab_right_head: '스캔 증명 영수증 검증기',
    lab_await: '증명 대기 중',

    pano_kicker: '도판 IV · 연속 환원 파노라마',
    pano_desc: '모듈러 링 a^x mod N -> 이중 슬릿 중첩 -> QFT 주파수 첨탑 -> 결정질 Merkle-WOTS 방패.',

    doors_kicker: '세 개의 문 · 하나의 검증 가능한 프로토콜',
    doors_title: '브라우저에서 확인하거나, 터미널에서 스크립트로 검증하거나, Solidity를 감사하세요.',
    door1_t: 'I. 브라우저 드라이런',
    door1_d: '설치나 지갑 연결 없이 Robinhood Chain RPC 인벤토리와 승인 취소 콜데이터를 확인합니다.',
    door2_t: 'II. 독립 터미널 검증',
    door2_d: '이 웹사이트를 신뢰하지 않고 NUMS 카나리아 곡선 수학과 /proof.json을 직접 검증합니다.',
    door3_t: 'III. 독립형 Solidity 컨트랙트',
    door3_d: '151줄의 Solidity 0.8.24. 소유자 없음, 프록시 없음, 온체인 nextLeafIndex 강제.',

    canary_kicker: '§4 · 이산 로그 챌린지 · 자오선 카나리아 (무신뢰 NUMS)',
    canary_title: '개인키가 단 한 번도 생성되지 않은 쇼어의 1994년 공개 문제.',
    canary_sub: '"POSTSHOR-CANARY-V1-ROBINHOOD-4663:0"에서 Nothing-Up-My-Sleeve(NUMS) 점으로 결정적 파생되었습니다. 제작자를 포함해 누구도 개인키를 갖지 못하며 오직 ECDLP 해독으로만 자금을 옮길 수 있습니다.',
    canary_cap: '도판 III · 자오선 카나리아 v1 · 인터랙티브 WebGL 부조 · NUMS 점',
    canary_refresh: 'RPC 새로고침',
    canary_verify_btn: '10줄 자가검증 코드 복사',

    bounds_kicker: '§5 · 공개 한계 및 가정 · 가장 약한 지점부터 공개',
    bounds_title: '토큰을 하나라도 옮기기 전에 모든 한계를 먼저 밝힙니다.',
    bounds_card_h: '라이브 vs 예정 · 명시적 한계',
    faq1_q: 'PostShorAccount WOTS 컨트랙트는 외부 감사를 받았나요?',
    faq1_a: '아니요. 아직 독립 제3자 보안 감사를 받지 않았습니다. 누구나 3분 안에 읽을 수 있도록 151줄의 최소 Solidity 0.8.24(owner 없음, 관리자 인출 없음, 프록시 없음)로 작성되었으며 감사 전까지는 소액만 사용하시기 바랍니다.',
    faq2_q: '마이그레이션하면 기존 ECDSA 공개키가 지워지나요?',
    faq2_a: '아니요. 출금 이력이 있는 주소의 secp256k1 공개키는 온체인에 영구 남습니다. 마이그레이션은 잔액을 비우고 모든 ERC-20 승인을 취소하여 노출 위험을 실질적으로 종료시킵니다.',
    faq3_q: 'L2 가스비 결제도 양자 내성인가요?',
    faq3_a: '아니요, 투명하게 공개합니다. 소액 ETH만 담은 ECDSA 보조 지갑이 execute() 가스비를 지불할 수 있으며, 지출 권한은 오직 양자 내성 WOTS 서명과 온체인 nextLeafIndex에만 귀속됩니다.',
    faq4_q: 'Q-Day가 당장 내일인가요? 패닉해야 하나요?',
    faq4_a: '아닙니다. 전문가 합의는 암호 해독용 양자컴퓨터 도래 시점을 2030년대 후반~2040년대(중앙값 ~2040년)로 봅니다. POSTSHOR는 차분한 공학적 대비와 검증 가능한 증명입니다.',

    footer_tagline: 'Robinhood Chain (4663) 양자 내성 마이그레이션 및 실시간 퇴역 증명.',
    footer_col1: '프로토콜',
    footer_col2: '검증',
    footer_col3: '레지스트리',
    footer_note: 'POSTSHOR · Robinhood Chain (4663) · 공식 사이트 1개 · 공식 CA 1개 · 선 DM 없음.',
    footer_disc: 'Robinhood Markets, Pons 또는 Peter W. Shor와 공식 제휴 관계가 아닙니다. 오픈 유틸리티 프로토콜이며 투자 조언이 아닙니다.',

    proof_eyebrow: '증명 문화 · 무신뢰 원칙 · ROBINHOOD CHAIN (4663)',
    proof_h1: '모든 주장은 누구나 직접 확인할 수 있는 증거 옆에 놓입니다.',
    proof_sub: '페이지 로드 시마다 /proof.json에서 실시간 생성됩니다. 미출시 또는 연결 불가 항목은 흐리지 않고 그대로 표시합니다.',
    proof_k1: '현재 라이브 주장',
    proof_k2: 'PostShorAccount.sol 코드 줄 수',
    proof_k3: '자오선 카나리아 상태',
    proof_k4: '기록된 마이그레이션 증명서',
    proof_refresh: '실시간 검사 새로고침',
    proof_term_eyebrow: '이 페이지를 믿지 말고 직접 확인하세요',
    proof_term_h2: '독립 터미널 검증 명령어',

    cert_eyebrow: '핵심 아티팩트 · 실시간 검증 스캔 증명서 · ROBINHOOD CHAIN (4663)',
    cert_h1: '노출 퇴역 증명서',
    cert_sub: '매 로드마다 Robinhood Chain을 실시간 조회하며 잔액 0과 추적 승인 0일 때만 EXPOSURE RETIRED 상태를 유지합니다.',
    cert_recheck: 'RPC 재검증',
    cert_download: 'PNG 카드 다운로드',
    cert_copy_url: '증명서 링크 복사',
    cert_share_x: 'X에 공유',
    cert_canvas_kicker: '클라이언트 렌더링 공유 카드 (CANVAS PNG)',

    contracts_eyebrow: '공식 주소 레지스트리 · ROBINHOOD CHAIN (4663)',
    contracts_h1: '컨트랙트 및 공식 레지스트리',
    contracts_sub: '이 페이지에 없는 주소는 우리 주소가 아닙니다. 공식 사이트 1개, 공식 CA 1개. 모든 항목은 서버 설정에서 실시간 반영됩니다.',
    contracts_changelog_h2: '공개 파라미터 변경 이력',
  },

  ja: {
    skip_main: '本文へスキップ',
    nav_abstract: '要旨',
    nav_oracle: 'AIオラクル',
    nav_paper: '1994論文',
    nav_reductions: '5つの帰着',
    nav_canary: '離散対数',
    nav_docs: 'ドキュメント',
    nav_proof: '検証証明',
    nav_contracts: 'コントラクト',
    btn_connect: '接続',
    btn_copy: 'CAコピー',
    btn_menu: 'メニュー',

    hero_eyebrow: 'FOCS 1994 · ベル研究所 · ROBINHOOD CHAIN 4663',
    hero_title: 'ショアは1994年にECDSAを破った。周期の外へ移せ。',
    hero_sub: '公開鍵が露出したRobinhood Chainの株式トークンを管理者不在のMerkle-WOTSアカウントへ移行し、残存Approvalを失効させ、ライブスキャン証明書を発行します。',
    scan_label: 'Robinhood Chainアドレスをドライランスキャン（読取専用・接続不要）',
    scan_placeholder: '0x... Robinhood Chainアドレスを貼り付け',
    scan_btn: 'スキャン証明を実行',
    scan_sim_btn: '標本データを読み込む (SIMULATION)',
    scan_use_wallet: '接続済みウォレットを使用',
    scan_k_status: 'ステータス',
    scan_k_scope: '検査対象',
    scan_v_scope: 'ETH, NVDA, SPY, TSLA, USDG + 承認枠',

    tab_scan_mode: 'スキャン証明 (0x)',
    tab_ai_mode: 'ショアAIに質問',
    ai_hero_lead: 'ショア1994年論文、ECDSA公開鍵露出、Merkle-WOTS移行について直接質問できます。',
    ai_placeholder: 'ショアのQFT、secp256k1露出、WOTS+Cガス代などを質問...',
    ai_ask_btn: 'AIに質問',
    ai_q1: '自分のウォレットは露出？',
    ai_q2: 'WOTS+C vs ML-DSA-65 ガス',
    ai_q3: '子午線カナリアの仕組み',
    ai_q4: 'ショア1994 QFTを解説',
    ai_sec_kicker: 'インタラクティブ研究オラクル · サーバー中継API (/API/AI/ASK)',
    ai_sec_title: 'ショア観測所へ直接質問する。',
    ai_sec_sub: '1994年FOCS定理、secp256k1露出、Merkle-WOTSコールデータについて対話できます。秘密鍵やシードフレーズは絶対に入力しないでください。',
    ai_clear: '履歴をクリア',
    ai_connect_admin: 'API設定',
    ai_welcome: 'ショアの1994年離散対数アルゴリズム、Robinhood Chain上のECDSA露出、Merkle-WOTS+C移行について何でも質問してください。',

    qft_badge_exposed: 'QFT周期ロック',
    qft_badge_retired: 'WOTSハッシュ格子',
    qft_pause: '停止',
    qft_resume: '再開',
    qft_period_label: '周期 r:',

    receipt_kicker: 'スキャン証明レシート',
    receipt_open_cert: 'ライブ証明書を開く',
    receipt_all_proofs: '全ライブ証明 (/proof)',
    receipt_empty_chip: '待機中',
    receipt_empty_status: '0xアドレスを入力するか標本を読み込んでください。',
    ca_prelaunch: 'ローンチ前 · ローンチ時にCA公開',

    shor_kicker: 'マレーヒル · 1994年11月20日-22日 · ベル研究所',
    shor_quote: '「量子コンピュータはモジュラー指数関数の周期を多項式時間で突き止め、あらゆる離散対数はその瞬間に崩壊する。」',
    shor_body: 'Robinhood Chainへ送信されたすべてのsecp256k1署名は、公開点 Q = d · G をチェーン上に永久露出させます。POSTSHORは株式トークンをその周期群から無管理ハッシュ口座へ移し、失効証明を刻みます。',
    shor_cta_paper: '1994年論文を読む',
    shor_cta_proof: '/proof 台帳を確認',

    paper_kicker: '§2 · 1994年原論文（中核アーティファクト） · ベル研究所',
    paper_title: '量子計算のためのアルゴリズム：離散対数と素因数分解。',
    paper_lead: '1994年11月の第35回IEEE FOCS（サンタフェ）にて発表され、1997年SIAM J. Comput. 26(5)に拡張掲載。POSTSHORの全機構はこの定理から直接導かれています。',
    paper_plate1_cap: '図版 I · 光学ベンチ設計図 · 楕円曲線 -> ビームスプリッタ -> メルクハッシュ行列',
    paper_plate2_cap: '図版 II · 左：ショアのQFTが突く周期的干渉。右：非周期の二分Merkle-WOTSハッシュ木。',
    paper_tab_dl: '§4 離散対数',
    paper_tab_fac: '§5 素因数分解',
    paper_tab_ec: '§6 secp256k1',
    paper_tab_wots: '§7 WOTS+C',
    paper_cite: '一次原典 · P. W. Shor, FOCS 1994, pp. 124-134 · SIAM J. Comput. 26(5), 1997 · arXiv:quant-ph/9508027',
    paper_k_red: '中核帰着',
    paper_v_red: '素因数分解・離散対数 -> 量子フーリエ変換（QFT）による周期発見',
    paper_k_comp: '量子計算量',
    paper_v_comp: 'O((log N)^3) ゲート多項式時間（古典準指数時間に対して）',
    paper_k_qubits: '256bit ECDLP資源',
    paper_v_qubits: '2,330論理量子ビット（Roetteler, Naehrig, Svore, Lauter · ASIACRYPT 2017）',
    paper_k_gas: 'EVMオンチェーン検証費',
    paper_v_gas: 'WOTS+C 約468 B / ~73k gas 対 ML-DSA-65 (FIPS 204) ~5.25M gas',

    red_kicker: '§3 · 周期崩壊 · 露出EOAから失効レシートへの5段階帰着',
    red_title: 'ライブ証明レシートとApproval失効コールデータ付きの5段階帰着。',
    red_sub: '資産と承認の棚卸し、ブラウザ内WOTS鍵木導出、資産移転、approve(spender, 0)失効、ライブ証明書発行まで移行の全工程を完結させます。',
    step1_short: '露出確認',
    step2_short: '棚卸し',
    step3_short: 'Merkle-WOTS',
    step4_short: '失効(0)',
    step5_short: '証明書',
    step1_t: 'I. 公開鍵露出チェック',
    step1_d: 'Robinhood Chainのnonceを照会し、ecrecoverにより Q = d · G が永久露出済みか確認します。',
    step2_t: 'II. 資産および承認の全数調査',
    step2_d: 'ETH、株式トークン（NVDA, SPY, TSLA, WETH, USDG）および有効な全ERC-20承認枠を列挙します。',
    step3_t: 'III. Merkle-WOTS導出',
    step3_d: 'ブラウザメモリ内のみで24語シードから1,024鍵Merkle-WOTSルートを生成。コントラクトがオンチェーンnextLeafIndexを強制します。',
    step4_t: 'IV. 資産移転およびApprove(0)失効',
    step4_d: '独立型Merkle-WOTSアカウントへ残高を移し、露出した全承認に対してapprove(spender, 0)を実行します。',
    step5_t: 'V. ライブスキャン証明レシート',
    step5_d: '/cert/<旧アドレス>を発行。残高・承認が0の間EXPOSURE RETIRED、再利用されれば即座にRE-EXPOSEDへ反転します。',
    sheet_kicker: '注釈付き移行証明 · ステップ別フィールド追跡',
    sheet_hint: '上の帰着段階を選択すると、オンチェーン状態遷移とQFTアストロラーベの反応を確認できます。',
    mig_sign_kicker: 'STEP IV · 移行署名（移行ステップ限定）',
    mig_sign_title: 'スキャン済み資産を実際に移動する段階でのみ接続します。',
    mig_sign_await: 'スキャン結果待ち',
    mig_sign_scanned: 'スキャン結果確認済み',
    mig_sign_ready: '承認済み移動の署名準備完了',
    mig_sign_explain: 'アドレスのスキャン、/proof の閲覧、/cert の検証ではウォレット接続を一切求めません。ここでの接続は、あなたが承認した移動のみを資産ごとに1回ずつ確認して署名するだけで、それ以外の操作は行いません。',
    mig_sign_empty: 'まず上部で読み取り専用アドレススキャンを実行し、残高と承認を確認すると接続操作が表示されます。',
    mig_go_scan: 'まず読み取り専用スキャンを実行',
    mig_choose_move: '資産の移動を選択',
    mig_connect_btn: '移動署名のためウォレット接続',
    mig_signer_ready: '署名ウォレット接続済み',
    mig_disconnect_btn: '切断',

    parts_kicker: '独立型スマートアカウント · 管理者不在',
    parts_title: '6つの部品、151行のSolidity。',
    parts_sub: 'ERC-4337バンドラー依存なし。アップグレードプロキシなし。Robinhood Chain Blockscoutで誰でも3分で全文監査できます。',
    parts_k_src: 'コントラクトソース',
    parts_k_own: '管理者引出権限',
    parts_v_own: 'なし',
    parts_k_guard: '鍵状態ガード',
    parts_read_sol: 'PostShorAccount.sol を読む',
    p1_t: '露出オラクル',
    p1_d: 'Robinhood Chainのnonceと送金署名を検証し、秘匿Keccakアドレスと露出済みsecp256k1鍵を判別します。',
    p2_t: '承認リボーカー',
    p2_d: '旧アドレス上のルーターおよびPonsファクトリー承認枠ごとに正確なapprove(spender, 0)コールデータを生成します。',
    p3_t: 'ブラウザ内WOTS+C',
    p3_d: '24語シードから67本のKeccak-256ハッシュ連鎖をブラウザ内で導出。シードは端末外へ一切送信されません。',
    p4_t: 'オンチェーン nextLeafIndex',
    p4_d: 'ストレージ上で厳密な順次消費を強制し、複数ブラウザ間でもワンタイム鍵の誤再利用を防ぎます。',
    p5_t: 'ルート回転ハッチ',
    p5_d: '1,024鍵を使い切る前にrotateRoot(newRoot)を実行でき、長期運用口座の資産凍結を防ぎます。',
    p6_t: 'ライブ退任証明書',
    p6_d: '公開/cert/<アドレス>が訪問のたびチェーン状態を再取得し、再利用されればRE-EXPOSEDへ反転させます。',

    est_kicker: '移行・検証ガス試算ツール · 参考ベンチマーク',
    est_chip: 'WOTS+C (~73K gas) 対 ML-DSA-65 (~5.25M gas)',
    est_l_tokens: '移行する株式トークン数',
    est_l_approvals: '失効させる有効承認数 (approve 0)',
    est_l_spends: '今後の耐量子送金回数（1年間）',
    est_k_mig: '初回移行ガス合計',
    est_k_wots: 'POSTSHOR WOTS+C 検証ガス',
    est_k_mldsa: 'ML-DSA-65 換算ガス',
    est_k_ratio: 'オンチェーンガス比率',

    lab_kicker: 'インタラクティブ実験室 · ローカルブラウザ暗号処理（資金移動なし）',
    lab_badge: 'SIMULATION · ローカルブラウザ限定',
    lab_title: '24語Merkle-WOTS木を導出し、失効コールデータと1バイト改ざん検証を試す',
    lab_sub: 'WebCrypto SHA-256はこのタブ内のみで動作します。シードは一切外部送信されません。改ざんボタンで1バイト変更すると検証が即座に拒否されます。',
    lab_gen: '1. 24語WOTS木を導出',
    lab_sign: '2. サンプルスキャン証明を発行',
    lab_tamper: '3. 1バイト改ざんして再検証',
    lab_cert_link: 'ライブ証明書を開く',
    lab_left_head: 'MERKLE-WOTS木 ＆ REVOKE(0)コールデータ（ローカル専用）',
    lab_right_head: 'スキャン証明レシート検証器',
    lab_await: '証明待機中',

    pano_kicker: '図版 IV · 連続帰着パノラマ絵巻',
    pano_desc: 'モジュラー環 a^x mod N -> 二重スリット重ね合わせ -> QFT周波数尖塔 -> 結晶Merkle-WOTS盾。',

    doors_kicker: '3つの入口 · 背後にある単一の検証可能プロトコル',
    doors_title: 'ブラウザで確認し、端末からスクリプト検証し、Solidityを監査する。',
    door1_t: 'I. ブラウザドライラン',
    door1_d: 'インストール不要・ウォレット接続不要。Robinhood Chain RPC棚卸しと失効コールデータを即時確認。',
    door2_t: 'II. 独立ターミナル検証',
    door2_d: 'このサイトを信用せず、NUMSカナリア曲線計算と/proof.jsonを直接検証できます。',
    door3_t: 'III. 独立型Solidityコントラクト',
    door3_d: '151行のSolidity 0.8.24。管理者不在、プロキシなし、オンチェーンnextLeafIndex強制。',

    canary_kicker: '§4 · 離散対数チャレンジ · 子午線カナリア（トラストレスNUMS）',
    canary_title: '秘密鍵が一度も生成されていない、ショア1994年問題の公開インスタンス。',
    canary_sub: '"POSTSHOR-CANARY-V1-ROBINHOOD-4663:0"からsecp256k1上のNUMS点として決定的に導出。開発者を含め誰も秘密鍵を保有せず、ECDLP解読のみが資金を動かせます。',
    canary_cap: '図版 III · 子午線カナリア v1 · インタラクティブWebGL浮彫 · NUMS点',
    canary_refresh: 'RPC再読込',
    canary_verify_btn: '10行の自己検証コードをコピー',

    bounds_kicker: '§5 · 公開制約と前提 · 最弱点から開示',
    bounds_title: '1トークンでも動かす前に、すべての制約を明示します。',
    bounds_card_h: '稼働中 vs 予定 · 明記された制約',
    faq1_q: 'PostShorAccount WOTSコントラクトは外部監査済みですか？',
    faq1_a: 'いいえ。独立した第三者監査はまだ完了していません。誰でも3分で読めるよう151行の最小Solidity 0.8.24（管理者なし・管理者引出なし・プロキシなし）に抑えていますが、監査までは少額でご利用ください。',
    faq2_q: '移行すれば旧ECDSA公開鍵は消えますか？',
    faq2_a: 'いいえ。一度送信したアドレスのsecp256k1公開鍵はオンチェーンに永久残存します。移行は残高を空にし全ERC-20承認を失効させることで実質的な露出を終了させます。',
    faq3_q: 'L2のガス代支払いも耐量子ですか？',
    faq3_a: 'いいえ、率直に開示します。少額ETHを持つECDSA補助ウォレットがexecute()のガスを支払えますが、資産支出権限は厳密にWOTS署名とオンチェーンnextLeafIndexのみに属します。',
    faq4_q: 'Q-Dayは明日来ますか？慌てるべきですか？',
    faq4_a: 'いいえ。専門家の合意は2030年代後半〜2040年代（中央値〜2040年）です。POSTSHORは冷静な工学的備えと検証可能な証明です。',

    footer_tagline: 'Robinhood Chain (4663) 上の耐量子移行およびライブ退任証明。',
    footer_col1: 'プロトコル',
    footer_col2: '検証',
    footer_col3: '台帳',
    footer_note: 'POSTSHOR · Robinhood Chain (4663) · 公式サイト1つ · 公式CA1つ · 先にDMしません。',
    footer_disc: 'Robinhood Markets、Pons、またはPeter W. Shorと公式提携していません。オープンユーティリティであり投資助言ではありません。',

    proof_eyebrow: '検証文化 · ゼロトラスト前提 · ROBINHOOD CHAIN (4663)',
    proof_h1: 'すべての主張の隣に、誰でも確認できる証拠を置く。',
    proof_sub: '読込ごとに/proof.jsonからライブ構築されます。未公開または到達不能な項目は曖昧にせずそのまま表示します。',
    proof_k1: '稼働中の検証主張',
    proof_k2: 'PostShorAccount.sol 行数',
    proof_k3: '子午線カナリア状態',
    proof_k4: '記録済み移行証明書',
    proof_refresh: 'ライブ検証を更新',
    proof_term_eyebrow: 'このページを信じずに直接検証する',
    proof_term_h2: '独立ターミナル検証コマンド',

    cert_eyebrow: '中核アーティファクト · ライブ検証スキャン証明書 · ROBINHOOD CHAIN (4663)',
    cert_h1: '露出退任証明書',
    cert_sub: '読込ごとにRobinhood Chainをライブ照会します。残高と追跡ERC-20承認がともに0の間だけEXPOSURE RETIREDを維持します。',
    cert_recheck: 'RPC再検証',
    cert_download: 'PNGカードを保存',
    cert_copy_url: '証明書リンクをコピー',
    cert_share_x: 'Xで共有',
    cert_canvas_kicker: 'クライアント描画シェアカード (CANVAS PNG)',

    contracts_eyebrow: '公式アドレス台帳 · ROBINHOOD CHAIN (4663)',
    contracts_h1: 'コントラクト＆公式台帳',
    contracts_sub: 'このページに記載のないアドレスは当方のものではありません。公式サイト1つ、公式CA1つ。全項目がサーバー設定からライブ反映されます。',
    contracts_changelog_h2: '公開パラメータ変更履歴',
  },

  'zh-HK': {
    skip_main: '跳至主要內容',
    nav_abstract: '摘要',
    nav_oracle: 'AI 問答',
    nav_paper: '1994論文',
    nav_reductions: '五步歸約',
    nav_canary: '離散對數',
    nav_docs: '技術文檔',
    nav_proof: '實時證明',
    nav_contracts: '官方合約',
    btn_connect: '連接錢包',
    btn_copy: '複製 CA',
    btn_menu: '選單',

    hero_eyebrow: 'FOCS 1994 · 貝爾實驗室 · ROBINHOOD CHAIN 4663',
    hero_title: 'Shor 喺 1994 年已破解 ECDSA。立即脫離週期。',
    hero_sub: '將已暴露公鑰嘅 Robinhood Chain 股票代幣轉移去無管理員 Merkle-WOTS 帳戶，撤銷所有殘餘授權，並簽發實時驗證掃描證書。',
    scan_label: '對任何 Robinhood Chain 地址執行模擬掃描（唯讀，無需連接錢包）',
    scan_placeholder: '0x... 貼上任何 Robinhood Chain 地址',
    scan_btn: '執行掃描證明',
    scan_sim_btn: '載入樣本 (SIMULATION)',
    scan_use_wallet: '使用已連接錢包',
    scan_k_status: '狀態',
    scan_k_scope: '檢查範圍',
    scan_v_scope: 'ETH, NVDA, SPY, TSLA, USDG + 授權額度',

    tab_scan_mode: '掃描證明 (0x)',
    tab_ai_mode: '問 Shor AI 顧問',
    ai_hero_lead: '直接向 POSTSHOR 研究顧問查詢 Shor 1994 演算法、ECDSA 公鑰暴露或 Merkle-WOTS 遷移。',
    ai_placeholder: '查詢 Shor QFT、secp256k1 暴露或 WOTS+C Gas 費用...',
    ai_ask_btn: '向 AI 發問',
    ai_q1: '我個錢包有冇暴露？',
    ai_q2: 'WOTS+C vs ML-DSA-65 Gas',
    ai_q3: '子午線金絲雀點運作？',
    ai_q4: '解釋 Shor 1994 QFT',
    ai_sec_kicker: '互動研究顧問 · 伺服器代理 API (/API/AI/ASK)',
    ai_sec_title: '直接向 Shor 觀測站發問。',
    ai_sec_sub: '查詢 Peter Shor 1994 FOCS 定理、secp256k1 暴露機制或 Merkle-WOTS 調用數據。回答建基於本站核實資料，切勿輸入私鑰或助記詞。',
    ai_clear: '清除對話',
    ai_connect_admin: '設定 API',
    ai_welcome: '歡迎查詢 Shor 1994 離散對數演算法、Robinhood Chain 錢包公鑰暴露或 Merkle-WOTS+C 退役證明。',

    qft_badge_exposed: 'QFT 週期已鎖定',
    qft_badge_retired: 'WOTS 雜湊格點',
    qft_pause: '暫停',
    qft_resume: '繼續',
    qft_period_label: '週期 r:',

    receipt_kicker: '掃描證明收據',
    receipt_open_cert: '開啟實時證書',
    receipt_all_proofs: '全部實時證明 (/proof)',
    receipt_empty_chip: '就緒',
    receipt_empty_status: '貼上任何 0x 地址或載入樣本數據。',
    ca_prelaunch: '發佈前 · 上線時公佈 CA',

    shor_kicker: '默里山 · 1994 年 11 月 20 至 22 日 · 貝爾實驗室',
    shor_quote: '「量子電腦可以喺多項式時間內搵出模指數函數嘅週期，所有離散對數都會隨之瓦解。」',
    shor_body: '喺 Robinhood Chain 廣播嘅每一次 secp256k1 簽名都會令公鑰點 Q = d · G 永久留喺鏈上。POSTSHOR 將你嘅股票代幣移出週期群，轉入無管理員雜湊帳戶並封存退役證明。',
    shor_cta_paper: '查閱 1994 年原論文',
    shor_cta_proof: '瀏覽 /proof 總帳',

    paper_kicker: '§2 · 1994 年原論文（核心文物） · 貝爾實驗室',
    paper_title: '量子計算演算法：離散對數與整數分解。',
    paper_lead: '1994 年 11 月發表於聖達菲第 35 屆 IEEE FOCS，1997 年擴充刊載於 SIAM J. Comput. 26(5)。POSTSHOR 嘅每項設計均直接源於論文定理。',
    paper_plate1_cap: '圖版 I · 光學實驗台藍圖 · 橢圓曲線 -> 分光鏡 -> 默克爾雜湊矩陣',
    paper_plate2_cap: '圖版 II · 左：Shor QFT 捕捉嘅週期干涉。右：非週期二元 Merkle-WOTS 雜湊樹。',
    paper_tab_dl: '§4 離散對數',
    paper_tab_fac: '§5 整數分解',
    paper_tab_ec: '§6 secp256k1',
    paper_tab_wots: '§7 WOTS+C',
    paper_cite: '核心文獻 · P. W. Shor, FOCS 1994, pp. 124-134 · SIAM J. Comput. 26(5), 1997 · arXiv:quant-ph/9508027',
    paper_k_red: '核心歸約',
    paper_v_red: '整數分解與離散對數 -> 透過量子傅立葉變換（QFT）求階',
    paper_k_comp: '量子複雜度',
    paper_v_comp: 'O((log N)^3) 邏輯閘多項式時間（對比經典次指數時間）',
    paper_k_qubits: '256-bit ECDLP 資源',
    paper_v_qubits: '2,330 邏輯量子位元（Roetteler, Naehrig, Svore, Lauter · ASIACRYPT 2017）',
    paper_k_gas: 'EVM 鏈上驗證成本',
    paper_v_gas: 'WOTS+C 約 468 B / ~73k gas 對比 ML-DSA-65 (FIPS 204) ~5.25M gas',

    red_kicker: '§3 · 週期崩塌 · 由暴露地址至退役收據五步歸約',
    red_title: '附帶實時掃描收據與授權撤銷數據嘅五步可驗證歸約。',
    red_sub: '完整處理遷移流程：資產及授權盤點、瀏覽器本地派生 WOTS 密鑰樹、資產轉移、approve(spender, 0) 撤銷授權，以及實時檢查退役證書。',
    step1_short: '公鑰暴露',
    step2_short: '資產盤點',
    step3_short: 'Merkle-WOTS',
    step4_short: '撤銷授權',
    step5_short: '實時收據',
    step1_t: 'I. 公鑰暴露檢查',
    step1_d: '查詢 Robinhood Chain nonce，核實 ecrecover 係咪已經將 Q = d · G 永久暴露喺鏈上。',
    step2_t: 'II. 資產與授權全盤點',
    step2_d: '列出 ETH、股票代幣（NVDA, SPY, TSLA, WETH, USDG）以及每一項未撤銷嘅 ERC-20 授權額度。',
    step3_t: 'III. Merkle-WOTS 派生',
    step3_d: '嚴格喺瀏覽器記憶體產生 24 字助記詞並派生 1,024 鍵 Merkle-WOTS 樹根。合約喺鏈上強制執行 nextLeafIndex。',
    step4_t: 'IV. 轉移及撤銷 Approve(0)',
    step4_d: '將餘額轉移去獨立 Merkle-WOTS 帳戶，並對每一項已暴露授權執行 approve(spender, 0)。',
    step5_t: 'V. 實時掃描證明收據',
    step5_d: '發佈 /cert/<舊地址>。餘額及授權全為 0 時維持 EXPOSURE RETIRED，重用即刻轉為 RE-EXPOSED。',
    sheet_kicker: '附註遷移證明 · 逐步欄位追蹤',
    sheet_hint: '揀選上方任何歸約步驟，檢視鏈上狀態轉移及 QFT 星盤即時變化。',
    mig_sign_kicker: 'STEP IV · 遷移簽署（僅於此步驟出現）',
    mig_sign_title: '僅於你準備轉移已掃描資產時先需要連接錢包。',
    mig_sign_await: '等待掃描結果',
    mig_sign_scanned: '已檢視掃描結果',
    mig_sign_ready: '準備簽署已核准轉移',
    mig_sign_explain: '掃描地址、查閱 /proof 及核驗 /cert 永遠唔會要求連接錢包。喺此處連接只會簽署你明確核准嘅轉移操作，每項資產逐一確認，除此之外唔會執行任何其他動作。',
    mig_sign_empty: '請先喺上方執行唯讀地址掃描，檢視暴露餘額同授權後先會顯示錢包連接選項。',
    mig_go_scan: '先執行唯讀掃描',
    mig_choose_move: '選擇轉移資產',
    mig_connect_btn: '連接錢包以簽署轉移',
    mig_signer_ready: '簽署錢包已連接',
    mig_disconnect_btn: '斷開連接',

    parts_kicker: '獨立智能帳戶 · 零管理員',
    parts_title: '六大組件，151 行 Solidity。',
    parts_sub: '唔綁定 ERC-4337 bundler，冇升級代理合約。任何人都可以喺 Robinhood Chain Blockscout 三分鐘內讀完整份源碼。',
    parts_k_src: '合約源碼',
    parts_k_own: '管理員提款權',
    parts_v_own: '無',
    parts_k_guard: '密鑰狀態保護',
    parts_read_sol: '查閱 PostShorAccount.sol',
    p1_t: '暴露預言機',
    p1_d: '核對 Robinhood Chain nonce 同轉出簽名，區分隱藏 Keccak 地址同已暴露 secp256k1 公鑰。',
    p2_t: '授權撤銷器',
    p2_d: '為舊地址上每一項生效嘅 Router 同 Pons Factory 授權生成準確 approve(spender, 0) 調用數據。',
    p3_t: '瀏覽器本地 WOTS+C',
    p3_d: '由 24 字助記詞喺瀏覽器記憶體確定性派生 67 條 Keccak-256 雜湊鏈，零字節離開你嘅裝置。',
    p4_t: '鏈上 nextLeafIndex',
    p4_d: '喺合約儲存嚴格順序遞增葉節點索引，杜絕跨瀏覽器意外重用一次性密鑰。',
    p5_t: '樹根輪換逃生口',
    p5_d: '支援喺 1,024 把密鑰耗盡前呼叫 rotateRoot(newRoot)，確保長期帳戶資金永唔鎖死。',
    p6_t: '實時退役證書',
    p6_d: '公開 /cert/<地址> 每次瀏覽即時重讀鏈上狀態，一旦重用立即由 EXPOSURE RETIRED 翻轉為 RE-EXPOSED。',

    est_kicker: '遷移與驗證 Gas 估算器 · 參考基準',
    est_chip: 'WOTS+C (~73K GAS) 對比 ML-DSA-65 (~5.25M GAS)',
    est_l_tokens: '需要轉移嘅股票代幣數量',
    est_l_approvals: '需要撤銷嘅生效授權數 (approve 0)',
    est_l_spends: '未來一年後量子交易次數',
    est_k_mig: '一次性遷移 Gas',
    est_k_wots: 'POSTSHOR WOTS+C 總消耗',
    est_k_mldsa: 'ML-DSA-65 等效消耗',
    est_k_ratio: '鏈上 Gas 節省倍數',

    lab_kicker: '互動實驗室 · 瀏覽器本地密碼運算（唔移動資金）',
    lab_badge: 'SIMULATION · 僅限本地瀏覽器',
    lab_title: '派生 24 字 Merkle-WOTS 樹、檢視撤銷數據及測試 1 字節竄改驗證',
    lab_sub: 'WebCrypto SHA-256 只喺呢個分頁內部運算，助記詞絕唔會上傳。按竄改掣改動 1 字節，即時見證規範摘要驗證拒絕。',
    lab_gen: '1. 派生 24 字 WOTS 密鑰樹',
    lab_sign: '2. 簽發樣本掃描證明',
    lab_tamper: '3. 竄改 1 字節並重新驗證',
    lab_cert_link: '開啟實時證書',
    lab_left_head: 'MERKLE-WOTS 樹與 REVOKE(0) 數據（僅限本地）',
    lab_right_head: '掃描證明收據驗證器',
    lab_await: '等待證明',

    pano_kicker: '圖版 IV · 連續歸約長卷',
    pano_desc: '模算術環 a^x mod N -> 雙縫疊加態 -> QFT 頻率尖峰 -> 晶體 Merkle-WOTS 護盾。',

    doors_kicker: '三道入口 · 背後係同一個可驗證協議',
    doors_title: '喺瀏覽器檢查、用終端腳本核對，或者直接審計 Solidity。',
    door1_t: 'I. 瀏覽器模擬檢查',
    door1_d: '無需安裝，無需連錢包。即時查詢 Robinhood Chain RPC 資產清單同撤銷數據。',
    door2_t: 'II. 獨立終端驗證',
    door2_d: '唔使信任呢個網站，直接核對 NUMS 金絲雀曲線數學同 /proof.json。',
    door3_t: 'III. 獨立 Solidity 合約',
    door3_d: '151 行 Solidity 0.8.24。零管理員、零代理、鏈上強制 nextLeafIndex。',

    canary_kicker: '§4 · 離散對數挑戰 · 子午線金絲雀（免信任 NUMS）',
    canary_title: '從未生成私鑰嘅 Shor 1994 年公開數學實例。',
    canary_sub: '由 "POSTSHOR-CANARY-V1-ROBINHOOD-4663:0" 喺 secp256k1 上確定性派生為 NUMS 點。包括作者在內任何人都冇私鑰，只有破解 ECDLP 先可以動用資金。',
    canary_cap: '圖版 III · 子午線金絲雀 v1 · 互動 WebGL 浮雕 · NUMS 點',
    canary_refresh: '刷新 RPC',
    canary_verify_btn: '複製 10 行自查腳本',

    bounds_kicker: '§5 · 公開邊界與假設 · 先講最弱環節',
    bounds_title: '移動任何一枚代幣前，所有限制全部坦白列明。',
    bounds_card_h: '已上線 vs 計劃中 · 明文限制',
    faq1_q: 'PostShorAccount WOTS 合約經過外部審計未？',
    faq1_a: '未。合約暫時未經過獨立第三方審計，因此刻意保持極簡（151 行 Solidity 0.8.24，零管理員、零管理員提款、零代理），任何人三分鐘即可讀完。審計前請只用小額測試。',
    faq2_q: '遷移之後舊 ECDSA 公鑰會唔會從鏈上消失？',
    faq2_a: '唔會。地址只要發過一次轉出交易，secp256k1 公鑰就會永久留喺鏈上。遷移透過清空餘額及撤銷所有 ERC-20 授權，徹底終結舊地址風險。',
    faq3_q: 'L2 嘅 Gas 費支付係咪後量子安全？',
    faq3_a: '唔係，我哋公開披露呢一點。任何只放少量 ETH 嘅 ECDSA 輔助錢包都可以代付 execute() Gas，但資金支配權嚴格屬於 WOTS 簽名同鏈上 nextLeafIndex。',
    faq4_q: 'Q-Day 係咪聽日就到？需要恐慌嗎？',
    faq4_a: '唔需要。學界共識認為具密碼威脅嘅量子電腦大約喺 2030 年代末至 2040 年代出現（中位數約 2040 年）。POSTSHOR 提供冷靜嘅工程預備同可驗證證明。',

    footer_tagline: 'Robinhood Chain (4663) 後量子遷移及實時退役證明協議。',
    footer_col1: '協議',
    footer_col2: '驗證',
    footer_col3: '名冊',
    footer_note: 'POSTSHOR · Robinhood Chain (4663) · 唯一官網 · 唯一 CA · 絕不主動私訊。',
    footer_disc: '與 Robinhood Markets、Pons 或 Peter W. Shor 並無官方關聯。開源工具協議，並非投資建議。',

    proof_eyebrow: '證明文化 · 零信任前提 · ROBINHOOD CHAIN (4663)',
    proof_h1: '每一項聲明，旁邊都附上任何人可以核實嘅證據。',
    proof_sub: '每次載入由 /proof.json 即時生成。未推出或無法連線嘅項目全部如實標示，絕唔含糊亦絕唔造假。',
    proof_k1: '實時生效聲明',
    proof_k2: 'PostShorAccount.sol 行數',
    proof_k3: '子午線金絲雀狀態',
    proof_k4: '已記錄遷移證書',
    proof_refresh: '刷新實時檢查',
    proof_term_eyebrow: '唔使信任呢個網頁，直接自己核對',
    proof_term_h2: '獨立終端驗證指令',

    cert_eyebrow: '核心文物 · 實時驗證掃描證書 · ROBINHOOD CHAIN (4663)',
    cert_h1: '風險退役證明書',
    cert_sub: '每次開啟都會即時查詢 Robinhood Chain。只有餘額及追蹤授權全部歸零時，先會維持 EXPOSURE RETIRED 狀態。',
    cert_recheck: '重新核對 RPC',
    cert_download: '下載 PNG 分享卡',
    cert_copy_url: '複製證書連結',
    cert_share_x: '分享到 X',
    cert_canvas_kicker: '瀏覽器繪製分享卡 (CANVAS PNG)',

    contracts_eyebrow: '官方地址名冊 · ROBINHOOD CHAIN (4663)',
    contracts_h1: '官方合約與地址名冊',
    contracts_sub: '唔喺呢頁列出嘅地址全部唔係我哋。唯一官網，唯一 CA。以下每個欄位均即時讀取伺服器配置。',
    contracts_changelog_h2: '公開參數變更記錄',
  },
};

const STORAGE_KEY = 'postshor_lang';
const GLYPHS = '∑∂λπΩ⊕⊗≡§Φ';
let activeLang = 'en';
let morphToken = 0;

export function getLang() {
  return activeLang;
}

export function t(key) {
  return (DICT[activeLang] && DICT[activeLang][key]) || DICT.en[key] || key;
}

function getOrCreateVeil() {
  let veil = document.getElementById('langVeil');
  if (!veil) {
    veil = document.createElement('div');
    veil.id = 'langVeil';
    veil.className = 'lang-veil';
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
  }
  return veil;
}

function syncSwitcherUI(code) {
  const cur = LANGS.find((l) => l.code === code) || LANGS[0];
  document.querySelectorAll('.lang-sw').forEach((box) => {
    const full = box.querySelector('.lang-trigger .l-full');
    const shortEl = box.querySelector('.lang-trigger .l-short');
    if (full) full.textContent = cur.label;
    if (shortEl) shortEl.textContent = cur.short;
    box.querySelectorAll('.lang-option').forEach((btn) => {
      const on = btn.dataset.lang === cur.code;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });
  });
}

function morphElement(el, targetText, token) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect = el.getBoundingClientRect();
  const inView = rect.bottom > -80 && rect.top < window.innerHeight + 120;
  if (reduced || !inView) {
    el.textContent = targetText;
    return;
  }
  const len = targetText.length;
  const start = performance.now();
  const dur = Math.min(340, 170 + len * 2.2);

  function frame(now) {
    if (token !== morphToken) return;
    const p = Math.min(1, (now - start) / dur);
    const revealed = Math.floor(p * len);
    let out = targetText.slice(0, revealed);
    const tail = Math.min(len, revealed + 6);
    for (let i = revealed; i < tail; i++) {
      const ch = targetText[i];
      out += /\s/.test(ch) ? ch : GLYPHS[(i + Math.floor(now / 28)) % GLYPHS.length];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(frame);
    else el.textContent = targetText;
  }
  requestAnimationFrame(frame);
}

export function applyLanguage(code, opts = {}) {
  const { animate = false } = opts;
  const idx = LANGS.findIndex((l) => l.code === code);
  const next = idx >= 0 ? LANGS[idx].code : 'en';
  const changed = next !== activeLang;
  activeLang = next;
  document.documentElement.lang = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch {}

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const token = ++morphToken;

  if (animate && changed && !reduced) {
    const veil = getOrCreateVeil();
    veil.classList.remove('sweep');
    void veil.offsetWidth;
    veil.classList.add('sweep');
    setTimeout(() => veil.classList.remove('sweep'), 460);
  }

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const val = t(el.dataset.i18n);
    const isHeroOrHeading = el.matches('h1, h2, blockquote, .hero-subline');
    if (animate && changed && !reduced && isHeroOrHeading) {
      morphElement(el, val, token);
    } else {
      el.textContent = val;
      if (animate && changed && !reduced) {
        el.classList.remove('i18n-fade-in');
        void el.offsetWidth;
        el.classList.add('i18n-fade-in');
      }
    }
  });

  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.setAttribute('placeholder', t(el.dataset.i18nPh));
  });

  syncSwitcherUI(next);

  window.dispatchEvent(new CustomEvent('postshor:lang', { detail: { lang: next, index: Math.max(0, idx), animate: animate && changed } }));
}

export function mountLangSwitcher(selector) {
  const box = typeof selector === 'string' ? document.querySelector(selector) : selector;
  if (!box) return;

  const saved = (() => {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  })();
  const initial = LANGS.some((l) => l.code === saved) ? saved : 'en';
  const cur = LANGS.find((l) => l.code === initial) || LANGS[0];

  box.innerHTML = `
    <button class="lang-trigger" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Change language">
      <svg class="lang-globe" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
        <circle cx="8" cy="8" r="6.2"/>
        <ellipse cx="8" cy="8" rx="3" ry="6.2"/>
        <path d="M2 8h12M3.2 4.6h9.6M3.2 11.4h9.6"/>
      </svg>
      <span class="l-full">${cur.label}</span>
      <span class="l-short">${cur.short}</span>
      <svg class="lang-chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M2.5 4.5L6 8l3.5-3.5"/>
      </svg>
    </button>
    <div class="lang-menu" role="menu" aria-label="Language options">
      ${LANGS.map((l) => `
        <button class="lang-option" type="button" role="menuitemradio" aria-checked="false" data-lang="${l.code}">
          <span>${l.code === 'en' ? 'English' : l.label}</span>
          <span class="opt-meta"><span>${l.short}</span><i class="opt-dot" aria-hidden="true"></i></span>
        </button>`).join('')}
    </div>`;

  const trigger = box.querySelector('.lang-trigger');
  const menu = box.querySelector('.lang-menu');

  const closeMenu = (restoreFocus = false) => {
    if (!menu.classList.contains('open')) return;
    menu.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
  };

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(open));
  });

  menu.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-lang]');
    if (!btn) return;
    applyLanguage(btn.dataset.lang, { animate: true });
    closeMenu(true);
  });

  document.addEventListener('click', (e) => {
    if (!box.contains(e.target)) closeMenu(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      e.preventDefault();
      closeMenu(true);
    }
  });

  applyLanguage(initial, { animate: false });
}
