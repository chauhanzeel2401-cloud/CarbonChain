# 🌿 Carbon Chain

A decentralized application (dApp) for tracking carbon credits on the Ethereum blockchain.
Each credit represents **1 ton of CO₂ reduction**, uniquely tracked on-chain to prevent duplication and fraud.

---

## Features

- Mint carbon credits (contract owner only)
- Transfer credits between wallets
- Retire (burn) credits permanently — proving a carbon offset has been used
- Demo mode — new wallets automatically receive 50 test credits on connect
- MetaMask wallet integration
- Real-time balance and total supply updates after every transaction
- Clean dark-themed UI with transaction status feedback

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contract | Solidity 0.8.x |
| Dev Environment | Hardhat |
| Frontend | HTML, CSS, Vanilla JavaScript |
| Blockchain Library | Ethers.js v5 |
| Wallet | MetaMask |
| Local Network | Hardhat Node (Chain ID: 31337) |

---

## Project Structure

```
carbon-chain/
├── contracts/
│   └── CarbonChain.sol       # Solidity smart contract
├── scripts/
│   └── deploy.js             # Hardhat deployment script
├── frontend/
│   ├── index.html            # UI
│   ├── style.css             # Dark theme styles
│   └── app.js                # Ethers.js + MetaMask logic
├── hardhat.config.js
├── package.json
└── README.md
```

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Compile the smart contract

```bash
npm run compile
```

### 3. Start the local blockchain node

Open a terminal and run — keep it running:

```bash
npm run node
```

This starts a local Ethereum node at `http://127.0.0.1:8545` with 20 pre-funded test accounts (10,000 ETH each). The private keys are printed in the terminal.

### 4. Deploy the contract

Open a second terminal:

```bash
npm run deploy:local
```

Copy the printed contract address and paste it into `frontend/app.js`:

```js
const CONTRACT_ADDRESS = "0xYourDeployedAddressHere";
```

### 5. Start the frontend

```bash
npm run serve
```

### 6. Open in Chrome

```
http://localhost:3000
```

---

## MetaMask Setup

Add the Hardhat local network to MetaMask:

| Field | Value |
|---|---|
| Network Name | Hardhat Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency Symbol | `ETH` |

Import the owner account (account #0 from `npm run node` output):

```
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
Address:     0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

This account has 10,000 test ETH and is the contract owner — it can mint credits.

---

## How It Works

### Smart Contract

`mintCredit(address to, uint amount)` — owner only, creates new credits  
`transferCredit(address to, uint amount)` — sends credits to another wallet  
`retireCredit(uint amount)` — permanently burns credits, reduces total supply  
`claimDemoCredits()` — anyone can call once to receive 50 demo credits  
`balanceOf(address)` — returns credit balance of any address  

### Demo Mode

When a new wallet connects with zero balance, the app automatically calls `claimDemoCredits()` on the contract. This gives the user 50 test credits to explore the app without needing the admin to mint for them first. Each address can only claim once.

### Workflow Example

1. Admin mints 100 credits to a company wallet
2. Company transfers 30 credits to a partner
3. Partner retires 30 credits to offset emissions — permanently removed
4. `totalSupply` drops by 30, proving the offset is real and non-reusable

---

## Deploy to Sepolia Testnet

1. Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

2. Fill in your values:

```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_wallet_private_key
```

3. Deploy:

```bash
npm run deploy:sepolia
```

---

## Security Notes

- Never commit your `.env` file
- `mintCredit` is restricted to the contract deployer only
- All balance validation is enforced on-chain
- MetaMask signs every transaction — the app never touches your private key
- Retired credits are permanently destroyed and cannot be recovered
