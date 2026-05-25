// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RefGraph {
    struct Node {
        address addr;
        address referrer;
        uint256 directRefs;
        uint256 totalNetwork;
        uint256 joinedAt;
    }

    mapping(address => Node) public nodes;
    mapping(address => address[]) public directReferrals;
    mapping(address => bool) public registered;
    address[] public allUsers;
    uint256 public joinReward;
    uint256 public referralReward;
    uint256 public poolBalance;
    address public owner;

    constructor() {
        owner = msg.sender;
        joinReward = 0.0005 ether;
        referralReward = 0.0005 ether;
    }

    function deposit() external payable { poolBalance += msg.value; }

    function join(address referrer) external {
        require(!registered[msg.sender], "Already joined");
        registered[msg.sender] = true;
        nodes[msg.sender] = Node(msg.sender, referrer, 0, 0, block.timestamp);
        allUsers.push(msg.sender);
        if (referrer != address(0) && registered[referrer]) {
            directReferrals[referrer].push(msg.sender);
            nodes[referrer].directRefs++;
            address cur = referrer;
            while (cur != address(0)) { nodes[cur].totalNetwork++; cur = nodes[cur].referrer; }
            if (poolBalance >= referralReward) {
                poolBalance -= referralReward;
                payable(referrer).transfer(referralReward);
            }
        }
        if (poolBalance >= joinReward) {
            poolBalance -= joinReward;
            payable(msg.sender).transfer(joinReward);
        }
    }

    function getNetwork(address addr) external view returns (address[] memory) { return directReferrals[addr]; }
    function getNode(address addr) external view returns (Node memory) { return nodes[addr]; }
    function totalUsers() external view returns (uint256) { return allUsers.length; }
}
