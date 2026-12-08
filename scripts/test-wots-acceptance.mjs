import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  WOTS_PARAMS,
  CONTRACT_SELECTORS,
  POSTSHOR_ACCOUNT_CREATION_CODE,
  keccak256Hex,
  deriveMerkleWotsTree,
  signDigestWots,
  computeExecuteCallHash,
  predictAccountCreate2,
  encodeCreateAccountCalldata,
} from '../public/js/wots-browser.js';

const require = createRequire(import.meta.url);
const solc = require('solc');
const { ethers } = require('ethers');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function report(name, ok, detail) {
  if (ok) {
    passed++;
    console.log(`PASS | ${name} :: ${detail}`);
  } else {
    failed++;
    console.error(`FAIL | ${name} :: ${detail}`);
  }
}

// Independent faithful port of contracts/PostShorAccount.sol::_verifyWotsAndMerkle
// implemented solely from ethers primitives (keccak256 + solidityPacked) to avoid any shared code with wots-browser.js.
function verifyContractPort(merkleRoot, digest, leafIdx, wotsSig, merkleProof, params) {
  const { W, MSG_CHAINS, CHK_CHAINS, TOTAL_CHAINS } = params;
  const maxNibble = W - 1;
  const digestBytes = ethers.getBytes(digest);
  if (digestBytes.length !== 32) throw new Error('digest must be 32 bytes');
  if (wotsSig.length !== TOTAL_CHAINS) throw new Error('InvalidSignatureLength');

  let checksum = 0;
  const pk = new Array(TOTAL_CHAINS);

  // 1. Complete hash chains for the 64 message nibbles
  for (let i = 0; i < MSG_CHAINS; i++) {
    const byteVal = digestBytes[i >> 1];
    const d = (i & 1) === 0 ? (byteVal >> 4) : (byteVal & 0x0f);
    checksum += maxNibble - d;
    let cur = wotsSig[i];
    const steps = maxNibble - d;
    for (let s = 0; s < steps; s++) {
      cur = ethers.keccak256(
        ethers.solidityPacked(['bytes32', 'uint16', 'uint8'], [cur, i, d + s + 1])
      );
    }
    pk[i] = cur;
  }

  // 2. Complete hash chains for the 3 checksum nibbles
  for (let j = 0; j < CHK_CHAINS; j++) {
    const shift = (CHK_CHAINS - 1 - j) * 4;
    const d = (checksum >> shift) & 0x0f;
    const chainIdx = MSG_CHAINS + j;
    let cur = wotsSig[chainIdx];
    const steps = maxNibble - d;
    for (let s = 0; s < steps; s++) {
      cur = ethers.keccak256(
        ethers.solidityPacked(['bytes32', 'uint16', 'uint8'], [cur, chainIdx, d + s + 1])
      );
    }
    pk[chainIdx] = cur;
  }

  // 3. Leaf hash and Merkle proof verification
  let node = ethers.keccak256(ethers.solidityPacked(new Array(TOTAL_CHAINS).fill('bytes32'), pk));
  let idx = leafIdx;
  for (let h = 0; h < merkleProof.length; h++) {
    node = (idx & 1) === 0
      ? ethers.keccak256(ethers.solidityPacked(['bytes32', 'bytes32'], [node, merkleProof[h]]))
      : ethers.keccak256(ethers.solidityPacked(['bytes32', 'bytes32'], [merkleProof[h], node]));
    idx >>>= 1;
  }

  return {
    ok: node.toLowerCase() === merkleRoot.toLowerCase(),
    computedRoot: node.toLowerCase(),
    checksum,
  };
}

async function main() {
  console.log('=== POSTSHOR WOTS+C & CREATE2 Acceptance Test ===');

  // CHECK 1: Compile contracts fresh and verify JS parameters equal Solidity contract constants & ABI
  const accountSource = fs.readFileSync(path.join(ROOT, 'contracts', 'PostShorAccount.sol'), 'utf8');
  const factorySource = fs.readFileSync(path.join(ROOT, 'contracts', 'PostShorAccountFactory.sol'), 'utf8');
  const solcInput = {
    language: 'Solidity',
    sources: {
      'PostShorAccount.sol': { content: accountSource },
      'PostShorAccountFactory.sol': { content: factorySource },
    },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: 'paris',
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
    },
  };
  const compiled = JSON.parse(solc.compile(JSON.stringify(solcInput)));
  const compileErrors = (compiled.errors || []).filter((e) => e.severity === 'error');
  const accOut = compiled.contracts?.['PostShorAccount.sol']?.PostShorAccount;
  const facOut = compiled.contracts?.['PostShorAccountFactory.sol']?.PostShorAccountFactory;
  const compiledBytecode = accOut ? '0x' + accOut.evm.bytecode.object : '0x';

  const parseConst = (name) => Number(accountSource.match(new RegExp(`uint256\\s+public\\s+constant\\s+${name}\\s*=\\s*(\\d+)`))[1]);
  const solW = parseConst('W');
  const solMsg = parseConst('MSG_CHAINS');
  const solChk = parseConst('CHK_CHAINS');
  const solTotal = solMsg + solChk;
  const solMaxH = Number(accountSource.match(/_treeHeight\s*==\s*0\s*\|\|\s*_treeHeight\s*>\s*(\d+)/)[1]);

  const facIface = new ethers.Interface(facOut.abi);
  const accIface = new ethers.Interface(accOut.abi);

  const paramsMatch =
    compileErrors.length === 0 &&
    WOTS_PARAMS.W === solW &&
    WOTS_PARAMS.MSG_CHAINS === solMsg &&
    WOTS_PARAMS.CHK_CHAINS === solChk &&
    WOTS_PARAMS.TOTAL_CHAINS === solTotal &&
    WOTS_PARAMS.MAX_TREE_HEIGHT === solMaxH &&
    WOTS_PARAMS.DEFAULT_TREE_HEIGHT === 10 &&
    POSTSHOR_ACCOUNT_CREATION_CODE.toLowerCase() === compiledBytecode.toLowerCase() &&
    CONTRACT_SELECTORS.createAccount === facIface.getFunction('createAccount').selector &&
    CONTRACT_SELECTORS.predictAccount === facIface.getFunction('predictAccount').selector &&
    CONTRACT_SELECTORS.execute === accIface.getFunction('execute').selector &&
    CONTRACT_SELECTORS.rotateRoot === accIface.getFunction('rotateRoot').selector;

  report(
    'CHECK 1 (Compile & Contract Constant Sync)',
    paramsMatch,
    `W=${WOTS_PARAMS.W}==${solW}, MSG=${WOTS_PARAMS.MSG_CHAINS}==${solMsg}, CHK=${WOTS_PARAMS.CHK_CHAINS}==${solChk}, TOTAL=${WOTS_PARAMS.TOTAL_CHAINS}==${solTotal}, MAX_H=${WOTS_PARAMS.MAX_TREE_HEIGHT}==${solMaxH}, creationCode=${(compiledBytecode.length - 2) / 2}B`
  );

  // CHECK 2: Pure-JS Keccak-256 matches ethers.keccak256 across edge lengths
  const testLengths = [0, 1, 32, 35, 64, 135, 136, 137, 272, 2144];
  let keccakOk = true;
  for (const len of testLengths) {
    const buf = new Uint8Array(len);
    for (let i = 0; i < len; i++) buf[i] = (i * 73 + 19) & 0xff;
    const got = keccak256Hex(buf);
    const exp = ethers.keccak256(buf);
    if (got !== exp) {
      keccakOk = false;
      console.error(`  Keccak mismatch at len=${len}: got=${got} exp=${exp}`);
    }
  }
  report('CHECK 2 (Keccak-256 Equivalence)', keccakOk, `verified ${testLengths.length} boundary lengths (0..2144 bytes)`);

  // CHECK 3: Full height-10 (1,024 leaves x 67 Keccak-256 chains) tree derivation
  const testMnemonic = 'abelian algebra archive axiom basis bell binary bound bridge canary chain cipher closure cobalt compact congruent coset curve cycle datum degree delta derive digest';
  const testFactory = '0x1111111111111111111111111111111111111111';
  const testOldEoa = '0x71c94f82e3b6a0124d58c901f23ab4567890abcd';
  const tree = await deriveMerkleWotsTree(testMnemonic, {
    treeHeight: 10,
    factoryAddress: testFactory,
    originMigratedFrom: testOldEoa,
  });
  const treeOk =
    tree.treeHeight === 10 &&
    tree.totalKeys === 1024 &&
    tree.levels.length === 11 &&
    /^0x[0-9a-f]{64}$/.test(tree.merkleRoot) &&
    /^0x[0-9a-f]{40}$/.test(tree.predictedAccount || '');
  report(
    'CHECK 3 (Height-10 1,024-Leaf Keccak Tree)',
    treeOk,
    `leaves=${tree.totalKeys}, height=${tree.treeHeight}, root=${tree.merkleRoot.slice(0, 18)}..., time=${tree.durationMs}ms`
  );

  // CHECK 4: Sign execute() callHash with leaf 0 (+ leaves 7 & 1023) and verify against faithful contract port
  const chainId = 4663;
  const target = '0xcaf681a66d020601342297493863e78c959e5cb2';
  const value = 123456789000000n;
  const calldata = '0x095ea7b3' + '0'.repeat(24) + target.slice(2) + '0'.repeat(64);

  const abiCoder = ethers.AbiCoder.defaultAbiCoder();
  const expectedCallHash0 = ethers.keccak256(
    abiCoder.encode(
      ['uint256', 'address', 'uint32', 'uint8', 'address', 'uint256', 'bytes32'],
      [chainId, tree.predictedAccount, 0, 0, target, value, ethers.keccak256(calldata)]
    )
  );
  const browserCallHash0 = computeExecuteCallHash(chainId, tree.predictedAccount, 0, target, value, calldata);
  const signed0 = signDigestWots(testMnemonic, tree, 0, browserCallHash0);
  const portCheck0 = verifyContractPort(tree.merkleRoot, expectedCallHash0, 0, signed0.wotsSig, signed0.merkleProof, {
    W: solW,
    MSG_CHAINS: solMsg,
    CHK_CHAINS: solChk,
    TOTAL_CHAINS: solTotal,
  });

  // Also test odd/last leaves 7 and 1023
  const callHash7 = computeExecuteCallHash(chainId, tree.predictedAccount, 7, target, 0n, '0x');
  const signed7 = signDigestWots(testMnemonic, tree, 7, callHash7);
  const portCheck7 = verifyContractPort(tree.merkleRoot, callHash7, 7, signed7.wotsSig, signed7.merkleProof, {
    W: solW, MSG_CHAINS: solMsg, CHK_CHAINS: solChk, TOTAL_CHAINS: solTotal,
  });

  const callHash1023 = computeExecuteCallHash(chainId, tree.predictedAccount, 1023, target, 0n, '0x');
  const signed1023 = signDigestWots(testMnemonic, tree, 1023, callHash1023);
  const portCheck1023 = verifyContractPort(tree.merkleRoot, callHash1023, 1023, signed1023.wotsSig, signed1023.merkleProof, {
    W: solW, MSG_CHAINS: solMsg, CHK_CHAINS: solChk, TOTAL_CHAINS: solTotal,
  });

  // Negative checks: tamper 1 bit in callHash, sig[0], proof[0], wrong leafIdx
  const tamperedHash = expectedCallHash0.slice(0, -1) + (expectedCallHash0.endsWith('0') ? '1' : '0');
  const badHash = verifyContractPort(tree.merkleRoot, tamperedHash, 0, signed0.wotsSig, signed0.merkleProof, {
    W: solW, MSG_CHAINS: solMsg, CHK_CHAINS: solChk, TOTAL_CHAINS: solTotal,
  });
  const badSig = [...signed0.wotsSig];
  badSig[0] = badSig[0].slice(0, -1) + (badSig[0].endsWith('0') ? '1' : '0');
  const badSigCheck = verifyContractPort(tree.merkleRoot, expectedCallHash0, 0, badSig, signed0.merkleProof, {
    W: solW, MSG_CHAINS: solMsg, CHK_CHAINS: solChk, TOTAL_CHAINS: solTotal,
  });
  const badLeafCheck = verifyContractPort(tree.merkleRoot, expectedCallHash0, 1, signed0.wotsSig, signed0.merkleProof, {
    W: solW, MSG_CHAINS: solMsg, CHK_CHAINS: solChk, TOTAL_CHAINS: solTotal,
  });

  const sigOk =
    browserCallHash0 === expectedCallHash0 &&
    portCheck0.ok &&
    portCheck7.ok &&
    portCheck1023.ok &&
    !badHash.ok &&
    !badSigCheck.ok &&
    !badLeafCheck.ok;

  report(
    'CHECK 4 (Leaf 0 Sign & Contract Verification Port)',
    sigOk,
    `leaf0=${portCheck0.ok} (checksum=${portCheck0.checksum}), leaf7=${portCheck7.ok}, leaf1023=${portCheck1023.ok}, tamperRejected=${!badHash.ok && !badSigCheck.ok && !badLeafCheck.ok}`
  );

  // CHECK 5: CREATE2 address prediction & createAccount calldata match PostShorAccountFactory
  const ctorEncoded = abiCoder.encode(['bytes32', 'uint32', 'bytes32'], [tree.merkleRoot, 10, tree.originMigratedFrom]);
  const expectedInitCodeHash = ethers.keccak256(ethers.concat([compiledBytecode, ctorEncoded]));
  const expectedCreate2 = ethers.getCreate2Address(testFactory, tree.salt, expectedInitCodeHash).toLowerCase();

  const browserPredict = predictAccountCreate2({
    factoryAddress: testFactory,
    initialRoot: tree.merkleRoot,
    treeHeight: 10,
    originMigratedFrom: tree.originMigratedFrom,
    salt: tree.salt,
  });
  const createCd = encodeCreateAccountCalldata({
    initialRoot: tree.merkleRoot,
    treeHeight: 10,
    originMigratedFrom: tree.originMigratedFrom,
    salt: tree.salt,
  });
  const decodedCreate = facIface.decodeFunctionData('createAccount', createCd);
  const decodedPredict = facIface.decodeFunctionData('predictAccount', browserPredict.predictCalldata);

  const create2Ok =
    browserPredict.initCodeHash === expectedInitCodeHash &&
    browserPredict.predictedAccount === expectedCreate2 &&
    tree.predictedAccount === expectedCreate2 &&
    decodedCreate[0].toLowerCase() === tree.merkleRoot &&
    Number(decodedCreate[1]) === 10 &&
    decodedCreate[2].toLowerCase() === tree.originMigratedFrom &&
    decodedCreate[3].toLowerCase() === tree.salt &&
    decodedPredict[0].toLowerCase() === tree.merkleRoot;

  report(
    'CHECK 5 (CREATE2 & Factory Calldata)',
    create2Ok,
    `predicted=${browserPredict.predictedAccount}, matchesEthersCreate2=${browserPredict.predictedAccount === expectedCreate2}`
  );

  console.log(`\nSUMMARY: passed=${passed}, failed=${failed}`);
  console.log(`OVERALL: ${failed === 0 ? 'PASS' : 'FAIL'}`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('FAIL | Unhandled test error:', err);
  console.log('OVERALL: FAIL');
  process.exit(1);
});
