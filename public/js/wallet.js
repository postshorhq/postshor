// EIP-6963 multi-wallet connector for Robinhood Chain (chainId 4663).
const providers = new Map();
window.addEventListener('eip6963:announceProvider', (e) => {
  const d = e.detail;
  if (d && d.info && d.provider) providers.set(d.info.rdns || d.info.uuid || d.info.name, d);
});
window.dispatchEvent(new Event('eip6963:requestProvider'));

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

  const chainHex = '0x' + (4663).toString(16);
  try {
    const cur = await provider.request({ method: 'eth_chainId' });
    if (parseInt(cur, 16) !== 4663) {
      try {
        await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainHex }] });
      } catch (err) {
        if (err && err.code === 4902) {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: chainHex,
              chainName: 'Robinhood Chain',
              nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
              rpcUrls: ['https://rpc.mainnet.chain.robinhood.com'],
              blockExplorerUrls: ['https://robinhoodchain.blockscout.com'],
            }],
          });
        }
      }
    }
  } catch {}

  return { provider, address };
}
