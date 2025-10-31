// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title VulnerableUserRegistry - Demonstrates Security Risks
/// @notice This contract shows how dangerous it is WITHOUT proper user verification
/// @dev NEVER use this in production - it has critical security vulnerabilities
contract VulnerableUserRegistry {
    // CRITICAL VULNERABILITY 1: No input validation
    string[] public allNames;  // Public array - anyone can read everything
    
    // CRITICAL VULNERABILITY 2: No access control
    mapping(address => string) public names;  // Anyone can overwrite anyone's name
    
    // CRITICAL VULNERABILITY 3: No rate limiting or DoS protection
    mapping(address => uint256) public registrationCount;
    
    // CRITICAL VULNERABILITY 4: No event logging for security audits
    // (No events defined)
    
    // CRITICAL VULNERABILITY 5: No checks for empty/invalid inputs
    function register(string memory name) external {
        // No validation - accepts empty strings, special chars, etc.
        names[msg.sender] = name;
        allNames.push(name);
        registrationCount[msg.sender]++;
    }
    
    // CRITICAL VULNERABILITY 6: Anyone can register as anyone else
    function registerAs(address victim, string memory name) external {
        names[victim] = name;
        allNames.push(name);
        registrationCount[msg.sender]++;
    }
    
    // CRITICAL VULNERABILITY 7: No length limits (DoS risk)
    function registerBigName(string memory hugeName) external {
        names[msg.sender] = hugeName;
        allNames.push(hugeName);
        registrationCount[msg.sender]++;
    }
    
    // CRITICAL VULNERABILITY 8: Exposed internal state
    function getAllNames() external view returns (string[] memory) {
        return allNames;
    }
    
    // CRITICAL VULNERABILITY 9: No way to detect tampering
    function checkIfTampered(address /* user */) external pure returns (bool) {
        // Always returns false - no security checks
        return false;
    }
    
    // CRITICAL VULNERABILITY 10: No gas optimization
    function expensiveRegister(string[] memory manyNames) external {
        for (uint i = 0; i < manyNames.length; i++) {
            names[msg.sender] = manyNames[i];
            allNames.push(manyNames[i]);
        }
    }
}

