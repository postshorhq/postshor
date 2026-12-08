// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PostShorAccount} from "./PostShorAccount.sol";

/// @title PostShorAccountFactory
/// @notice Minimal, immutable, ownerless CREATE2 factory for PostShorAccount instances on Robinhood Chain (4663).
/// @dev Zero owner, zero fee, zero upgradeability. Deterministic deployment via CREATE2.
contract PostShorAccountFactory {
    mapping(address => bool) public isAccount;
    uint256 public accountCount;

    event AccountCreated(
        address indexed account,
        bytes32 indexed initialRoot,
        uint32 treeHeight,
        bytes32 indexed originMigratedFrom,
        bytes32 salt
    );

    function createAccount(
        bytes32 initialRoot,
        uint32 treeHeight,
        bytes32 originMigratedFrom,
        bytes32 salt
    ) external returns (address account) {
        PostShorAccount deployed = new PostShorAccount{salt: salt}(initialRoot, treeHeight, originMigratedFrom);
        account = address(deployed);
        isAccount[account] = true;
        unchecked {
            accountCount += 1;
        }
        emit AccountCreated(account, initialRoot, treeHeight, originMigratedFrom, salt);
    }

    function predictAccount(
        bytes32 initialRoot,
        uint32 treeHeight,
        bytes32 originMigratedFrom,
        bytes32 salt
    ) external view returns (address) {
        bytes memory creationCode = abi.encodePacked(
            type(PostShorAccount).creationCode,
            abi.encode(initialRoot, treeHeight, originMigratedFrom)
        );
        bytes32 hash = keccak256(abi.encodePacked(bytes1(0xff), address(this), salt, keccak256(creationCode)));
        return address(uint160(uint256(hash)));
    }
}
