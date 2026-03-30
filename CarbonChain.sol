// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract CarbonChain {
    address public owner;
    uint public totalSupply;
    mapping(address => uint) public balances;
    mapping(address => bool) public hasClaimedDemo; // track demo claims

    uint public constant DEMO_AMOUNT = 50;

    event CreditsMinted(address indexed to, uint amount);
    event CreditsTransferred(address indexed from, address indexed to, uint amount);
    event CreditsRetired(address indexed by, uint amount);
    event DemoClaimed(address indexed by, uint amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can mint credits");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    // Owner-only mint — unchanged
    function mintCredit(address to, uint amount) external onlyOwner {
        require(to != address(0), "Invalid address");
        require(amount > 0, "Amount must be greater than 0");
        balances[to] += amount;
        totalSupply += amount;
        emit CreditsMinted(to, amount);
    }

    // Anyone can claim demo credits once, only if balance is zero
    function claimDemoCredits() external {
        require(!hasClaimedDemo[msg.sender], "Demo credits already claimed");
        require(balances[msg.sender] == 0, "You already have credits");
        hasClaimedDemo[msg.sender] = true;
        balances[msg.sender] += DEMO_AMOUNT;
        totalSupply += DEMO_AMOUNT;
        emit DemoClaimed(msg.sender, DEMO_AMOUNT);
    }

    function transferCredit(address to, uint amount) external {
        require(to != address(0), "Invalid address");
        require(amount > 0, "Amount must be greater than 0");
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        balances[to] += amount;
        emit CreditsTransferred(msg.sender, to, amount);
    }

    function retireCredit(uint amount) external {
        require(amount > 0, "Amount must be greater than 0");
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        totalSupply -= amount;
        emit CreditsRetired(msg.sender, amount);
    }

    function balanceOf(address user) external view returns (uint) {
        return balances[user];
    }
}
