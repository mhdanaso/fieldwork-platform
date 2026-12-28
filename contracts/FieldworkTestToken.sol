// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Freely claimed demonstration asset with NO monetary value.
contract FieldworkTestToken is ERC20 {
    mapping(address => bool) public claimed;
    constructor() ERC20("Fieldwork Test Token", "FIELDTEST") {}
    function claim() external {
        require(!claimed[msg.sender], "Already claimed");
        claimed[msg.sender] = true;
        _mint(msg.sender, 10_000 * 10 ** decimals());
    }
}
