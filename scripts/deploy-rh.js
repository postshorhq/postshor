'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { ethers } = require('ethers');

const CHAIN_ID = 4663n;
const RPC_URL = process.env.RH_RPC_URL || 'https://rpc.mainnet.chain.robinhood.com';
const EXPLORER_URL = 'https://robinhoodchain.blockscout.com';
const MERIDIAN_CANARY = '0x9bd1aba9f1c719739da6a73e707d128ecb66510a';

const ROOT_DIR = path.resolve(__dirname, '..');
const ARTIFACTS_DIR = path.join(ROOT_DIR, 'artifacts');

function loadArtifact(name) {
  const fp = path.join(ARTIFACTS_DIR, `${name}.json`);
  if (!fs.existsSync(fp)) {
    throw new Error(`Missing artifact ${fp}. Run "npm run compile" first.`);
  }
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

async function main() {
  const broadcastFlag = process.argv.includes('--broadcast');
  const rawPrivKey = process.env.DEPLOYER_PRIVATE_KEY ? String(process.env.DEPLOYER_PRIVATE_KEY).trim() : '';

  if (broadcastFlag && !rawPrivKey) {
    console.error('Error: --broadcast requested, but DEPLOYER_PRIVATE_KEY environment variable is not set.');
    process.exit(1);
  }

  const isBroadcast = broadcastFlag && Boolean(rawPrivKey);
  console.log(`=== POSTSHOR Robinhood Chain Deployment Script ===`);
  console.log(`Mode: ${isBroadcast ? 'LIVE BROADCAST' : 'DRY-RUN ONLY (simulation & gas estimation, NO broadcast)'}`);
  console.log(`RPC:  ${RPC_URL}`);

  const factoryArt = loadArtifact('PostShorAccountFactory');
  const accountArt = loadArtifact('PostShorAccount');

  const provider = new ethers.JsonRpcProvider(RPC_URL, Number(CHAIN_ID), { staticNetwork: true });
  const network = await provider.getNetwork();
  if (network.chainId !== CHAIN_ID) {
    throw new Error(`Chain ID mismatch: expected ${CHAIN_ID}, got ${network.chainId}`);
  }

  const [blockNumber, feeData] = await Promise.all([
    provider.getBlockNumber(),
    provider.getFeeData(),
  ]);

  const effectiveGasPrice = feeData.gasPrice ?? feeData.maxFeePerGas ?? 0n;
  console.log(`Chain ID: ${network.chainId} | Block: #${blockNumber}`);
  console.log(`Gas Price: ${effectiveGasPrice.toString()} wei (${ethers.formatUnits(effectiveGasPrice, 'gwei')} Gwei)`);
  if (feeData.maxFeePerGas != null) {
    console.log(`FeeData: maxFeePerGas=${ethers.formatUnits(feeData.maxFeePerGas, 'gwei')} Gwei, maxPriorityFeePerGas=${ethers.formatUnits(feeData.maxPriorityFeePerGas ?? 0n, 'gwei')} Gwei`);
  }

  // Deterministic constructor args for the reference PostShorAccount instance
  const initialRoot = ethers.keccak256(ethers.toUtf8Bytes('POSTSHOR-REFERENCE-ACCOUNT-V1-ROBINHOOD-4663:ROOT'));
  const treeHeight = 10;
  const originMigratedFrom = ethers.zeroPadValue(MERIDIAN_CANARY, 32);

  console.log('\n--- Deployment Targets & Constructor Arguments ---');
  console.log('1. PostShorAccountFactory (contracts.accountFactory):');
  console.log('   constructor args: []');
  console.log('2. PostShorAccount (contracts.referenceAccount):');
  console.log(`   _initialRoot:        ${initialRoot}`);
  console.log(`   _treeHeight:         ${treeHeight} (1,024 one-time WOTS leaves)`);
  console.log(`   _originMigratedFrom: ${originMigratedFrom}`);

  const factoryFactory = new ethers.ContractFactory(factoryArt.abi, factoryArt.bytecode);
  const accountFactory = new ethers.ContractFactory(accountArt.abi, accountArt.bytecode);

  const factoryTx = await factoryFactory.getDeployTransaction();
  const accountTx = await accountFactory.getDeployTransaction(initialRoot, treeHeight, originMigratedFrom);

  if (!isBroadcast) {
    console.log('\n--- Dry-Run Simulation (eth_call) ---');
    const simFrom = process.env.DEPLOYER_ADDRESS && ethers.isAddress(process.env.DEPLOYER_ADDRESS)
      ? process.env.DEPLOYER_ADDRESS
      : undefined;

    for (const [label, tx, art] of [
      ['PostShorAccountFactory', factoryTx, factoryArt],
      ['PostShorAccount', accountTx, accountArt],
    ]) {
      const callReq = simFrom ? { from: simFrom, data: tx.data } : { data: tx.data };
      const returnedRuntime = await provider.call(callReq);
      const returnedBytes = returnedRuntime && returnedRuntime !== '0x' ? (returnedRuntime.length - 2) / 2 : 0;
      const expectedBytes = art.deployedBytecode && art.deployedBytecode !== '0x' ? (art.deployedBytecode.length - 2) / 2 : 0;
      if (returnedBytes === 0) {
        throw new Error(`eth_call simulation returned empty runtime bytecode for ${label}`);
      }
      console.log(`${label}: eth_call OK | returnedRuntime=${returnedBytes} B (compiled deployedBytecode=${expectedBytes} B)`);
    }

    console.log('\n--- Gas Estimation (eth_estimateGas) ---');
    const estimateOne = async (label, tx) => {
      try {
        return await provider.estimateGas(simFrom ? { from: simFrom, data: tx.data } : { data: tx.data });
      } catch (firstErr) {
        const fallbackFrom = '0x0000000000000000000000000000000000000001';
        try {
          console.log(`${label}: estimateGas without 'from' failed (${firstErr.shortMessage || firstErr.message}); retrying with fallback sender ${fallbackFrom}`);
          return await provider.estimateGas({ from: fallbackFrom, data: tx.data });
        } catch (secondErr) {
          throw new Error(`${label} estimateGas failed: ${secondErr.shortMessage || secondErr.message}`);
        }
      }
    };

    const factoryGas = await estimateOne('PostShorAccountFactory', factoryTx);
    const accountGas = await estimateOne('PostShorAccount', accountTx);
    const totalGas = factoryGas + accountGas;
    const estimatedCostWei = totalGas * effectiveGasPrice;
    const bufferedCostWei = (estimatedCostWei * 120n) / 100n;

    console.log(`PostShorAccountFactory gas: ${factoryGas.toString()}`);
    console.log(`PostShorAccount gas:        ${accountGas.toString()}`);
    console.log(`Total estimated gas:        ${totalGas.toString()}`);
    console.log(`Estimated total cost:       ${ethers.formatEther(estimatedCostWei)} ETH (${estimatedCostWei.toString()} wei)`);
    console.log(`Recommended (+20% buffer):  ${ethers.formatEther(bufferedCostWei)} ETH`);

    let predictedFactory = '<DEPLOYED_FACTORY_ADDRESS>';
    let predictedRef = '<DEPLOYED_REFERENCE_ACCOUNT_ADDRESS>';
    if (simFrom) {
      const nonce = await provider.getTransactionCount(simFrom);
      predictedFactory = ethers.getCreateAddress({ from: simFrom, nonce });
      predictedRef = ethers.getCreateAddress({ from: simFrom, nonce: nonce + 1 });
      console.log(`\nPredicted CREATE addresses for DEPLOYER_ADDRESS=${simFrom} (nonce=${nonce}):`);
      console.log(`  accountFactory:   ${predictedFactory}`);
      console.log(`  referenceAccount: ${predictedRef}`);
    }

    console.log('\n--- Target config.json Shape ---');
    console.log(JSON.stringify({
      contracts: {
        accountFactory: predictedFactory,
        referenceAccount: predictedRef,
      },
    }, null, 2));
    console.log('\nDry-run completed with 0 transactions broadcast.');
    return;
  }

  // LIVE BROADCAST MODE (only reached when both --broadcast and DEPLOYER_PRIVATE_KEY are supplied)
  const normalizedKey = rawPrivKey.startsWith('0x') ? rawPrivKey : `0x${rawPrivKey}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(normalizedKey)) {
    throw new Error('Invalid DEPLOYER_PRIVATE_KEY format (expected 32-byte hex key).');
  }
  const wallet = new ethers.Wallet(normalizedKey, provider);
  const deployerAddress = await wallet.getAddress();
  const balanceWei = await provider.getBalance(deployerAddress);

  const factoryGas = await provider.estimateGas({ from: deployerAddress, data: factoryTx.data });
  const accountGas = await provider.estimateGas({ from: deployerAddress, data: accountTx.data });
  const totalGas = factoryGas + accountGas;
  const requiredWei = (totalGas * effectiveGasPrice * 120n) / 100n;

  console.log(`\nDeployer: ${deployerAddress}`);
  console.log(`Balance:  ${ethers.formatEther(balanceWei)} ETH`);
  console.log(`Required: ${ethers.formatEther(requiredWei)} ETH (incl. 20% buffer)`);
  if (balanceWei < requiredWei) {
    throw new Error('Insufficient deployer ETH balance for deployment + 20% buffer.');
  }

  console.log('\nDeploying PostShorAccountFactory...');
  const factoryContract = await factoryFactory.connect(wallet).deploy();
  const factoryDeployTx = factoryContract.deploymentTransaction();
  await factoryContract.waitForDeployment();
  const deployedFactoryAddress = await factoryContract.getAddress();
  console.log(`PostShorAccountFactory deployed: ${deployedFactoryAddress}`);
  console.log(`Tx: ${EXPLORER_URL}/tx/${factoryDeployTx.hash}`);

  console.log('\nDeploying PostShorAccount (referenceAccount)...');
  const refContract = await accountFactory.connect(wallet).deploy(initialRoot, treeHeight, originMigratedFrom);
  const refDeployTx = refContract.deploymentTransaction();
  await refContract.waitForDeployment();
  const deployedRefAddress = await refContract.getAddress();
  console.log(`PostShorAccount deployed: ${deployedRefAddress}`);
  console.log(`Tx: ${EXPLORER_URL}/tx/${refDeployTx.hash}`);

  const [onChainRoot, onChainHeight, onChainLeafIdx, onChainRemaining] = await Promise.all([
    refContract.merkleRoot(),
    refContract.treeHeight(),
    refContract.nextLeafIndex(),
    refContract.remainingSignatures(),
  ]);
  console.log('\nOn-chain referenceAccount verification:');
  console.log(`  merkleRoot:          ${onChainRoot}`);
  console.log(`  treeHeight:          ${onChainHeight}`);
  console.log(`  nextLeafIndex:       ${onChainLeafIdx}`);
  console.log(`  remainingSignatures: ${onChainRemaining}`);

  console.log('\n--- config.json Patch ---');
  console.log(JSON.stringify({
    contracts: {
      accountFactory: deployedFactoryAddress,
      referenceAccount: deployedRefAddress,
    },
  }, null, 2));
}

main().catch((err) => {
  console.error('Deployment script failed:', err.message || err);
  process.exit(1);
});
