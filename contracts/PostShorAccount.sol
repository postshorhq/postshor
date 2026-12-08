// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PostShorAccount
/// @notice Minimal, immutable, ownerless Merkle-WOTS smart account for Robinhood Chain (chainId 4663).
/// @dev Spending requires a valid one-time Winternitz (Keccak-256 chain) signature verified against a
///      leaf of `merkleRoot` at the strictly sequential on-chain `nextLeafIndex`.
///      - No owner role.
///      - No admin withdraw path.
///      - No upgradeable proxy.
///      - Gas may be paid by any small ECDSA relayer/helper wallet; authorization comes strictly from
///        the post-quantum hash signature + Merkle authentication path.
///      - SECURITY NOTE: This contract has NOT yet undergone an independent external security audit.
contract PostShorAccount {
    uint256 public constant W = 16;          // Winternitz parameter (4-bit nibbles, chain length 0..15)
    uint256 public constant MSG_CHAINS = 64; // 256-bit digest -> 64 nibbles
    uint256 public constant CHK_CHAINS = 3;  // 12-bit checksum -> 3 nibbles (max sum = 64 * 15 = 960 < 4096)
    uint256 public constant TOTAL_CHAINS = MSG_CHAINS + CHK_CHAINS; // 67 chains

    bytes32 public merkleRoot;
    uint32 public immutable treeHeight;
    uint32 public nextLeafIndex;
    bytes32 public immutable originMigratedFrom;

    event Executed(uint32 indexed leafIndex, address indexed target, uint256 value, bytes32 indexed callHash);
    event RootRotated(uint32 indexed leafIndex, bytes32 indexed oldRoot, bytes32 indexed newRoot);
    event Received(address indexed sender, uint256 amount);

    error InvalidTreeHeight();
    error TreeExhausted();
    error InvalidSignatureLength();
    error InvalidProofLength();
    error InvalidMerkleProof();
    error CallFailed(bytes revertData);

    constructor(bytes32 _initialRoot, uint32 _treeHeight, bytes32 _originMigratedFrom) {
        if (_treeHeight == 0 || _treeHeight > 20) revert InvalidTreeHeight();
        merkleRoot = _initialRoot;
        treeHeight = _treeHeight;
        originMigratedFrom = _originMigratedFrom;
    }

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    /// @notice Execute an arbitrary call authorized by the next sequential WOTS one-time key.
    function execute(
        address target,
        uint256 value,
        bytes calldata data,
        bytes32[TOTAL_CHAINS] calldata wotsSig,
        bytes32[] calldata merkleProof
    ) external returns (bytes memory result) {
        uint32 leafIdx = nextLeafIndex;
        if (leafIdx >= (uint32(1) << treeHeight)) revert TreeExhausted();
        if (merkleProof.length != treeHeight) revert InvalidProofLength();

        bytes32 callHash = keccak256(abi.encode(block.chainid, address(this), leafIdx, uint8(0), target, value, keccak256(data)));
        _verifyWotsAndMerkle(callHash, leafIdx, wotsSig, merkleProof);

        unchecked {
            nextLeafIndex = leafIdx + 1;
        }

        (bool ok, bytes memory ret) = target.call{value: value}(data);
        if (!ok) revert CallFailed(ret);

        emit Executed(leafIdx, target, value, callHash);
        return ret;
    }

    /// @notice Rotate to a fresh Merkle root before the current tree's one-time keys are exhausted.
    function rotateRoot(
        bytes32 newRoot,
        bytes32[TOTAL_CHAINS] calldata wotsSig,
        bytes32[] calldata merkleProof
    ) external {
        uint32 leafIdx = nextLeafIndex;
        if (leafIdx >= (uint32(1) << treeHeight)) revert TreeExhausted();
        if (merkleProof.length != treeHeight) revert InvalidProofLength();

        bytes32 digest = keccak256(abi.encode(block.chainid, address(this), leafIdx, uint8(1), newRoot));
        _verifyWotsAndMerkle(digest, leafIdx, wotsSig, merkleProof);

        bytes32 oldRoot = merkleRoot;
        merkleRoot = newRoot;
        nextLeafIndex = 0;

        emit RootRotated(leafIdx, oldRoot, newRoot);
    }

    function remainingSignatures() external view returns (uint256) {
        uint256 cap = uint256(1) << treeHeight;
        return nextLeafIndex >= cap ? 0 : cap - nextLeafIndex;
    }

    function _verifyWotsAndMerkle(
        bytes32 digest,
        uint32 leafIdx,
        bytes32[TOTAL_CHAINS] calldata sig,
        bytes32[] calldata proof
    ) internal view {
        uint256 checksum = 0;
        bytes32[] memory pk = new bytes32[](TOTAL_CHAINS);

        // 1. Complete hash chains for the 64 message nibbles
        for (uint256 i = 0; i < MSG_CHAINS; ) {
            uint8 byteVal = uint8(digest[i >> 1]);
            uint256 d = (i & 1) == 0 ? (byteVal >> 4) : (byteVal & 0x0f);
            checksum += (15 - d);
            bytes32 cur = sig[i];
            uint256 steps = 15 - d;
            for (uint256 s = 0; s < steps; ) {
                cur = keccak256(abi.encodePacked(cur, uint16(i), uint8(d + s + 1)));
                unchecked { ++s; }
            }
            pk[i] = cur;
            unchecked { ++i; }
        }

        // 2. Complete hash chains for the 3 checksum nibbles
        for (uint256 j = 0; j < CHK_CHAINS; ) {
            uint256 shift = (CHK_CHAINS - 1 - j) * 4;
            uint256 d = (checksum >> shift) & 0x0f;
            uint256 chainIdx = MSG_CHAINS + j;
            bytes32 cur = sig[chainIdx];
            uint256 steps = 15 - d;
            for (uint256 s = 0; s < steps; ) {
                cur = keccak256(abi.encodePacked(cur, uint16(chainIdx), uint8(d + s + 1)));
                unchecked { ++s; }
            }
            pk[chainIdx] = cur;
            unchecked { ++j; }
        }

        // 3. Leaf hash and Merkle proof verification
        bytes32 node = keccak256(abi.encodePacked(pk));
        uint32 idx = leafIdx;
        for (uint256 h = 0; h < proof.length; ) {
            node = (idx & 1) == 0
                ? keccak256(abi.encodePacked(node, proof[h]))
                : keccak256(abi.encodePacked(proof[h], node));
            idx >>= 1;
            unchecked { ++h; }
        }

        if (node != merkleRoot) revert InvalidMerkleProof();
    }
}
