// EIP-6963 multi-wallet connector & Robinhood Chain (chainId 4663) transaction helpers.
const providers = new Map();
window.addEventListener('eip6963:announceProvider', (e) => {
  const d = e.detail;
  if (d && d.info && d.provider) providers.set(d.info.rdns || d.info.uuid || d.info.name, d);
});
window.dispatchEvent(new Event('eip6963:requestProvider'));

export const ROBINHOOD_CHAIN_ID = 4663;
export const ROBINHOOD_CHAIN_HEX = '0x' + ROBINHOOD_CHAIN_ID.toString(16);

export function isUserRejection(err) {
  if (!err) return false;
  if (err.code === 4001 || err.code === 'ACTION_REJECTED') return true;
  if (err.cause && (err.cause.code === 4001 || err.cause.code === 'ACTION_REJECTED')) return true;
  return /user rejected|user denied|rejected the request|cancelled by user/i.test(String(err.message || ''));
}

export async function ensureRobinhoodChain(provider) {
  const cur = await provider.request({ method: 'eth_chainId' });
  if (parseInt(cur, 16) === ROBINHOOD_CHAIN_ID) return ROBINHOOD_CHAIN_ID;
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: ROBINHOOD_CHAIN_HEX }],
    });
  } catch (err) {
    if (err && err.code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: ROBINHOOD_CHAIN_HEX,
          chainName: 'Robinhood Chain',
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: ['https://rpc.mainnet.chain.robinhood.com'],
          blockExplorerUrls: ['https://robinhoodchain.blockscout.com'],
        }],
      });
    } else {
      throw err;
    }
  }
  const after = await provider.request({ method: 'eth_chainId' });
  const parsed = parseInt(after, 16);
  if (parsed !== ROBINHOOD_CHAIN_ID) {
    throw new Error(`Please switch your wallet network to Robinhood Chain (chainId ${ROBINHOOD_CHAIN_ID}, current ${parsed}).`);
  }
  return parsed;
}

export async function connectRobinhoodWallet() {
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  await new Promise((r) => setTimeout(r, 150));
  const list = [...providers.values()];
  const provider = list[0]?.provider || window.ethereum;
  if (!provider) {
    throw new Error('No EVM wallet detected. Install MetaMask, Rabby, or OKX Wallet to run live transactions.');
  }
  const accounts = await provider.request({ method: 'eth_requestAccounts' });
  const address = accounts && accounts[0] ? accounts[0].toLowerCase() : null;
  if (!address) throw new Error('Wallet returned no account.');

  await ensureRobinhoodChain(provider);
  return { provider, address };
}

export async function rpcRequest(provider, method, params = []) {
  return provider.request({ method, params });
}

export async function waitForTransactionReceipt(provider, txHash, { pollMs = 2000, timeoutMs = 120000 } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const receipt = await provider.request({
      method: 'eth_getTransactionReceipt',
      params: [txHash],
    });
    if (receipt && receipt.blockNumber) {
      return receipt;
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }
  throw new Error(`Timed out waiting for confirmation of ${txHash}`);
}

export async function sendAndConfirmTransaction(provider, txParams, { onSent = null } = {}) {
  await ensureRobinhoodChain(provider);
  const txHash = await provider.request({
    method: 'eth_sendTransaction',
    params: [txParams],
  });
  if (onSent) onSent(txHash);
  const receipt = await waitForTransactionReceipt(provider, txHash);
  if (receipt.status !== '0x1') {
    throw new Error(`Transaction reverted on-chain (${txHash})`);
  }
  return { txHash, receipt };
}
