// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract GameTopup {
    address public owner;

    event Topup(address indexed player, uint256 amountWei);

    constructor() {
        owner = msg.sender;
    }

    function topup() external payable {
        require(msg.value > 0, "Must send ETH");
        emit Topup(msg.sender, msg.value);
    }

    function withdraw() external {
        require(msg.sender == owner, "Not owner");
        payable(owner).transfer(address(this).balance);
    }
}
