# 🔗 Real-Time Blockchain Integration Setup

## Current Status

The Security Audit page is now configured to fetch **real values from the blockchain**, but you need to deploy the contract first.

## What's Configured

✅ **Ethers.js installed** - Web3 library for blockchain connection  
✅ **Contract integration code** - Ready to call SecurityAuditor functions  
✅ **Real-time updates** - Refreshes every 30 seconds from blockchain  
✅ **Fallback system** - Uses static values if contract not deployed  

## Deployment Steps

### Step 1: Deploy SecurityAuditor Contract

```bash
cd f125-main/NewProject/smart-contracts
npx hardhat run scripts/deploy-auditor.ts --network sepolia
```

**Copy the deployed contract address** (e.g., `0x1234...5678`)

### Step 2: Update Contract Address in Code

Open: `f125-main/NewProject/f1-pitwall-react/src/pages/SecurityAudit.tsx`

Find line 32:
```typescript
const SECURITY_AUDITOR_ADDRESS = "0x0000000000000000000000000000000000000000";
```

Replace with your deployed address:
```typescript
const SECURITY_AUDITOR_ADDRESS = "0xYourDeployedAddressHere";
```

### Step 3: Update Infura API Key (Optional)

If you're using Infura, update the RPC provider:

Find line 48:
```typescript
const provider = new ethers.JsonRpcProvider("https://sepolia.infura.io/v3/YOUR_INFURA_KEY");
```

Replace `YOUR_INFURA_KEY` with your actual Infura API key.

Or use a free public RPC endpoint:
```typescript
const provider = new ethers.JsonRpcProvider("https://eth-sepolia.g.alchemy.com/v2/demo");
```

## How It Works

1. **On Page Load**: Tries to connect to the deployed SecurityAuditor contract
2. **Fetch Data**: Calls `auditUserRegistry()` and `auditVulnerableUserRegistry()` functions
3. **Display Results**: Shows real blockchain data (scores, levels, vulnerabilities)
4. **Auto Refresh**: Updates every 30 seconds automatically
5. **Fallback**: If contract not deployed, shows static demo data

## Testing Locally

### Option 1: Deploy to Sepolia Testnet (Recommended)

```bash
cd f125-main/NewProject/smart-contracts
npx hardhat run scripts/deploy-auditor.ts --network sepolia
```

### Option 2: Run Local Hardhat Node

Terminal 1 (Start local blockchain):
```bash
cd f125-main/NewProject/smart-contracts
npx hardhat node
```

Terminal 2 (Deploy to local network):
```bash
cd f125-main/NewProject/smart-contracts
npx hardhat run scripts/deploy-auditor.ts --network localhost
```

Update the provider in SecurityAudit.tsx:
```typescript
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
```

## Expected Results

When connected to blockchain:
- **UserRegistry.sol**: Shows 95% from contract
- **VulnerableUserRegistry.sol**: Shows 15% from contract
- **Security Gap**: Calculated as 80 points
- **Auto Updates**: Every 30 seconds

When not connected:
- Shows static values
- Console warning: "Could not connect to blockchain contract"

## Verification

Check browser console for connection status:
- ✅ **"Contract connected"** = Real data from blockchain
- ⚠️ **"Could not connect..."** = Using fallback static data

## Troubleshooting

### "Could not connect to blockchain contract"
- Check if contract is deployed
- Verify contract address is correct
- Check RPC URL is accessible
- Look in browser console for specific error

### "Invalid ABI"
- Make sure SecurityAuditor contract has the exact function signatures
- Check that contract is compiled with same Solidity version

### No updates happening
- Check browser console for errors
- Verify setInterval is running (check Network tab)
- Make sure the contract functions don't revert

---

**Once deployed, your Security Audit page will show REAL values that update automatically every 30 seconds!**


