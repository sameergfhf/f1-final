# UserRegistry.sol Deployment Guide - Sepolia Testnet

## 📋 Prerequisites

1. **Wallet Setup**: MetaMask or any Ethereum wallet
2. **Sepolia ETH**: Get testnet ETH from a faucet:
   - https://sepoliafaucet.com/
   - https://faucet.quicknode.com/ethereum/sepolia
   - https://www.alchemy.com/faucets/ethereum-sepolia
3. **Infura/Alchemy Account**: For Sepolia RPC endpoint
   - Sign up at https://infura.io or https://alchemy.com
4. **Etherscan API Key**: For contract verification
   - Get from https://etherscan.io/apikey

## 🚀 Deployment Steps

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment

Create a `.env` file in the smart-contracts folder:

```bash
# Copy the example file
cp env.example .env
```

Edit `.env` with your values:
```
SEPOLIA_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_wallet_private_key_here_without_0x
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

**⚠️ IMPORTANT**: Never commit `.env` to Git!

### Step 3: Compile Contract
```bash
npm run compile
```

### Step 4: Deploy to Sepolia
```bash
npm run deploy:sepolia
```

You'll see output like:
```
🚀 Deploying UserRegistry contract...
✅ UserRegistry deployed to: 0x1234...5678

📝 To verify on Etherscan, run:
npx hardhat verify --network sepolia 0x1234...5678
```

### Step 5: Verify Contract (Optional but Recommended)
```bash
npx hardhat verify --network sepolia DEPLOYED_CONTRACT_ADDRESS
```

After verification, you can view it on Etherscan:
https://sepolia.etherscan.io/address/YOUR_CONTRACT_ADDRESS

## 📊 Contract Functions

### `register(string name)`
- Register your wallet with a display name
- One-time only per wallet
- Example: `register("F1Fan")`

### `setName(string name)`  
- Update your registered name
- Must be registered first

### `getProfile(address user)`
- View any user's profile (name + registration time)
- Returns: `(string name, uint256 registeredAt)`

### `isRegistered(address user)`
- Check if an address is registered
- Returns: `bool`

## 💰 Gas Costs (Estimated)
- Deployment: ~500k - 700k gas
- Register: ~80k - 100k gas  
- SetName: ~50k - 70k gas
- Views (getProfile, isRegistered): FREE (read-only)

## 🔗 Important Links
- Sepolia Faucet: https://sepoliafaucet.com/
- Sepolia Explorer: https://sepolia.etherscan.io/
- Contract Address: (Will be shown after deployment)

## ✅ Post-Deployment

After deploying, you can:
1. View the contract on Etherscan
2. Interact with it using Remix IDE
3. Connect your React app to read data
4. Test all functions on testnet

## 🐛 Troubleshooting

**Error: "insufficient funds"**
- Get more Sepolia ETH from a faucet

**Error: "nonce too low"**  
- Wait a few seconds and try again

**Error: "gas estimation failed"**
- Check you have enough ETH for gas
- Make sure you're connected to Sepolia network

**Deployment fails silently**
- Check your `.env` file has correct values
- Ensure `PRIVATE_KEY` doesn't start with `0x`
- Verify `SEPOLIA_URL` is working

---

Good luck with deployment! 🏎️🚀


