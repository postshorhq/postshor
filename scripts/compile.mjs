import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { keccak256 } from '../lib/nums-canary.mjs';

const require = createRequire(import.meta.url);
const solc = require('solc');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONTRACTS_DIR = path.join(ROOT, 'contracts');
const ARTIFACTS_DIR = path.join(ROOT, 'artifacts');
const GENERATED_JS_PATH = path.join(ROOT, 'public', 'js', 'contract-params.generated.js');

const accountPath = path.join(CONTRACTS_DIR, 'PostShorAccount.sol');
const factoryPath = path.join(CONTRACTS_DIR, 'PostShorAccountFactory.sol');

const accountSource = fs.readFileSync(accountPath, 'utf8');
const factorySource = fs.readFileSync(factoryPath, 'utf8');

const input = {
  language: 'Solidity',
  sources: {
    'PostShorAccount.sol': { content: accountSource },
    'PostShorAccountFactory.sol': { content: factorySource },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'paris',
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'metadata'],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

const errors = Array.isArray(output.errors) ? output.errors : [];
let hasFatal = false;
for (const err of errors) {
  const prefix = err.severity === 'error' ? '[ERROR]' : `[${(err.severity || 'warn').toUpperCase()}]`;
  console.log(`${prefix} ${err.formattedMessage || err.message}`);
  if (err.severity === 'error') hasFatal = true;
}
if (hasFatal) {
  process.exit(1);
}

fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
fs.writeFileSync(path.join(ARTIFACTS_DIR, 'standard-input.json'), JSON.stringify(input, null, 2));

const accountSha256 = crypto.createHash('sha256').update(accountSource).digest('hex');
const accountSplitLines = accountSource.split(/\r?\n/).length;
const accountCodeLines = accountSource.endsWith('\n') ? accountSplitLines - 1 : accountSplitLines;

const targets = [
  { file: 'PostShorAccount.sol', name: 'PostShorAccount', source: accountSource },
  { file: 'PostShorAccountFactory.sol', name: 'PostShorAccountFactory', source: factorySource },
];

const compiledArtifacts = {};
for (const t of targets) {
  const compiled = output.contracts?.[t.file]?.[t.name];
  if (!compiled) {
    console.error(`Missing compiled output for ${t.file}:${t.name}`);
    process.exit(1);
  }
  const bytecode = compiled.evm?.bytecode?.object ? '0x' + compiled.evm.bytecode.object : '0x';
  const deployedBytecode = compiled.evm?.deployedBytecode?.object ? '0x' + compiled.evm.deployedBytecode.object : '0x';
  const srcLines = t.source.split(/\r?\n/).length;
  const srcSha256 = crypto.createHash('sha256').update(t.source).digest('hex');

  const artifact = {
    contractName: t.name,
    sourceName: t.file,
    solcVersion: solc.version(),
    evmVersion: input.settings.evmVersion,
    optimizer: input.settings.optimizer,
    abi: compiled.abi,
    bytecode,
    deployedBytecode,
    metadata: compiled.metadata,
    sourceSha256: srcSha256,
    sourceLines: srcLines,
  };

  compiledArtifacts[t.name] = artifact;
  fs.writeFileSync(path.join(ARTIFACTS_DIR, `${t.name}.json`), JSON.stringify(artifact, null, 2));

  const initBytes = (bytecode.length - 2) / 2;
  const runtimeBytes = (deployedBytecode.length - 2) / 2;
  console.log(`Compiled ${t.name} (${t.file}): init=${initBytes} B, runtime=${runtimeBytes} B, sha256=${srcSha256.slice(0, 16)}...`);
}

function parseSolUintConstant(source, name) {
  const re = new RegExp(`uint256\\s+public\\s+constant\\s+${name}\\s*=\\s*(\\d+)\\s*;`);
  const m = source.match(re);
  if (!m) {
    console.error(`Missing Solidity constant ${name} in PostShorAccount.sol`);
    process.exit(1);
  }
  return Number(m[1]);
}

const W = parseSolUintConstant(accountSource, 'W');
const MSG_CHAINS = parseSolUintConstant(accountSource, 'MSG_CHAINS');
const CHK_CHAINS = parseSolUintConstant(accountSource, 'CHK_CHAINS');
if (!/uint256\s+public\s+constant\s+TOTAL_CHAINS\s*=\s*MSG_CHAINS\s*\+\s*CHK_CHAINS\s*;/.test(accountSource)) {
  console.error('Missing or unexpected TOTAL_CHAINS definition in PostShorAccount.sol');
  process.exit(1);
}
const TOTAL_CHAINS = MSG_CHAINS + CHK_CHAINS;
const maxHeightMatch = accountSource.match(/_treeHeight\s*==\s*0\s*\|\|\s*_treeHeight\s*>\s*(\d+)/);
if (!maxHeightMatch) {
  console.error('Missing MAX_TREE_HEIGHT guard (_treeHeight > N) in PostShorAccount.sol');
  process.exit(1);
}
const MAX_TREE_HEIGHT = Number(maxHeightMatch[1]);
const DEFAULT_TREE_HEIGHT = 10;
if (DEFAULT_TREE_HEIGHT < 1 || DEFAULT_TREE_HEIGHT > MAX_TREE_HEIGHT) {
  console.error(`DEFAULT_TREE_HEIGHT=${DEFAULT_TREE_HEIGHT} out of bounds [1, ${MAX_TREE_HEIGHT}]`);
  process.exit(1);
}

function abiParamType(p) {
  if (p.type === 'tuple') {
    return `(${p.components.map(abiParamType).join(',')})`;
  }
  if (p.type.startsWith('tuple[')) {
    const suffix = p.type.slice('tuple'.length);
    return `(${p.components.map(abiParamType).join(',')})${suffix}`;
  }
  return p.type;
}

function selectorFromAbi(abi, fnName) {
  const fn = abi.find((item) => item.type === 'function' && item.name === fnName);
  if (!fn) {
    console.error(`Missing function ${fnName} in compiled ABI`);
    process.exit(1);
  }
  const sig = `${fn.name}(${(fn.inputs || []).map(abiParamType).join(',')})`;
  return '0x' + keccak256(sig).subarray(0, 4).toString('hex');
}

const selectorFromSig = (sig) => '0x' + keccak256(sig).subarray(0, 4).toString('hex');

const WOTS_PARAMS = {
  W,
  MSG_CHAINS,
  CHK_CHAINS,
  TOTAL_CHAINS,
  MAX_TREE_HEIGHT,
  DEFAULT_TREE_HEIGHT,
  ACCOUNT_SOURCE_SHA256: compiledArtifacts.PostShorAccount.sourceSha256,
  FACTORY_SOURCE_SHA256: compiledArtifacts.PostShorAccountFactory.sourceSha256,
  ACCOUNT_SOURCE_LINES: accountCodeLines,
};

const CONTRACT_SELECTORS = {
  createAccount: selectorFromAbi(compiledArtifacts.PostShorAccountFactory.abi, 'createAccount'),
  predictAccount: selectorFromAbi(compiledArtifacts.PostShorAccountFactory.abi, 'predictAccount'),
  execute: selectorFromAbi(compiledArtifacts.PostShorAccount.abi, 'execute'),
  rotateRoot: selectorFromAbi(compiledArtifacts.PostShorAccount.abi, 'rotateRoot'),
  erc20Transfer: selectorFromSig('transfer(address,uint256)'),
  erc20Approve: selectorFromSig('approve(address,uint256)'),
};

const generatedSource = [
  '// AUTO-GENERATED by scripts/compile.mjs from contracts/PostShorAccount.sol and contracts/PostShorAccountFactory.sol.',
  '// Do not edit manually; re-run `npm run compile` after any contract change.',
  `export const WOTS_PARAMS = Object.freeze(${JSON.stringify(WOTS_PARAMS, null, 2)});`,
  `export const CONTRACT_SELECTORS = Object.freeze(${JSON.stringify(CONTRACT_SELECTORS, null, 2)});`,
  `export const POSTSHOR_ACCOUNT_CREATION_CODE = ${JSON.stringify(compiledArtifacts.PostShorAccount.bytecode)};`,
  '',
].join('\n');

fs.mkdirSync(path.dirname(GENERATED_JS_PATH), { recursive: true });
fs.writeFileSync(GENERATED_JS_PATH, generatedSource);
console.log(`Generated ${path.relative(ROOT, GENERATED_JS_PATH)} (W=${W}, TOTAL_CHAINS=${TOTAL_CHAINS}, MAX_TREE_HEIGHT=${MAX_TREE_HEIGHT})`);

console.log(`solc version: ${solc.version()}`);
console.log(`PostShorAccount.sol lines: ${accountCodeLines} non-trailing lines (${accountSplitLines} via split(/\\r?\\n/), bytes=${Buffer.byteLength(accountSource)}, sha256=${accountSha256})`);
