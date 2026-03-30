// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const ABI = [
  "function mintCredit(address to, uint amount) external",
  "function transferCredit(address to, uint amount) external",
  "function retireCredit(uint amount) external",
  "function claimDemoCredits() external",
  "function balanceOf(address user) external view returns (uint)",
  "function totalSupply() external view returns (uint)",
  "function owner() external view returns (address)",
  "function hasClaimedDemo(address) external view returns (bool)",
  "event CreditsMinted(address indexed to, uint amount)",
  "event CreditsTransferred(address indexed from, address indexed to, uint amount)",
  "event CreditsRetired(address indexed by, uint amount)",
  "event DemoClaimed(address indexed by, uint amount)"
];

// ─── STATE ────────────────────────────────────────────────────────────────────
let provider, signer, contract, userAddress;

// ─── WALLET ───────────────────────────────────────────────────────────────────
async function connectWallet() {
  if (!window.ethereum) {
    showStatus("MetaMask not detected. Please install MetaMask.", "error");
    return;
  }

  const btn = document.getElementById("connectBtn");
  setButtonLoading(btn, true, "Connecting...");

  try {
    await window.ethereum.request({ method: "eth_requestAccounts" });
    provider = new ethers.providers.Web3Provider(window.ethereum);

    const network = await provider.getNetwork();
    if (network.chainId !== 31337) {
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x7a69" }]
        });
      } catch (switchErr) {
        if (switchErr.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: "0x7a69",
              chainName: "Hardhat Local",
              nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
              rpcUrls: ["http://127.0.0.1:8545"]
            }]
          });
        } else {
          throw switchErr;
        }
      }
      provider = new ethers.providers.Web3Provider(window.ethereum);
    }

    signer = provider.getSigner();
    userAddress = await signer.getAddress();
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

    btn.textContent = userAddress.slice(0, 6) + "..." + userAddress.slice(-4);
    btn.disabled = false;

    ["dashboard", "transferSection", "retireSection"].forEach(id => {
      document.getElementById(id).style.display = "block";
    });

    // Show mint section only for contract owner
    const owner = await contract.owner();
    if (owner.toLowerCase() === userAddress.toLowerCase()) {
      document.getElementById("mintSection").style.display = "block";
    }

    await refreshDashboard();
    await checkAndClaimDemo();
    showStatus("Wallet connected successfully.", "success");

    window.ethereum.on("accountsChanged", () => location.reload());
    window.ethereum.on("chainChanged", () => location.reload());
  } catch (err) {
    showStatus("Connection failed: " + err.message, "error");
    setButtonLoading(btn, false, "Connect Wallet");
  }
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
async function refreshDashboard() {
  try {
    const [balance, supply] = await Promise.all([
      contract.balanceOf(userAddress),
      contract.totalSupply()
    ]);
    document.getElementById("walletAddress").textContent = userAddress;
    document.getElementById("balance").textContent = balance.toString();
    document.getElementById("totalSupply").textContent = supply.toString();
  } catch (err) {
    console.error("Dashboard refresh error:", err);
  }
}

// ─── DEMO MODE ────────────────────────────────────────────────────────────────
async function checkAndClaimDemo() {
  try {
    const [balance, claimed] = await Promise.all([
      contract.balanceOf(userAddress),
      contract.hasClaimedDemo(userAddress)
    ]);

    if (balance.toNumber() === 0 && !claimed) {
      showStatus("🎁 Demo mode: claiming 50 free credits for testing...", "pending");
      const tx = await contract.claimDemoCredits();
      await tx.wait();
      await refreshDashboard();
      showDemoBanner();
      showStatus("✅ 50 demo credits added to your wallet for testing.", "success");
    } else if (claimed) {
      showDemoBanner();
    }
  } catch (err) {
    // Demo claim is optional — don't block the app if it fails
    console.warn("Demo claim skipped:", err.message);
  }
}

function showDemoBanner() {
  const existing = document.getElementById("demoBanner");
  if (existing) return;
  const banner = document.createElement("div");
  banner.id = "demoBanner";
  banner.className = "demo-banner";
  banner.textContent = "🧪 Demo credits provided for testing — not real carbon offsets.";
  document.querySelector("main").prepend(banner);
}


async function mintCredits() {
  const to = document.getElementById("mintTo").value.trim();
  const amount = parseInt(document.getElementById("mintAmount").value);
  const btn = document.getElementById("mintBtn");

  if (!ethers.utils.isAddress(to)) {
    showStatus("Invalid recipient address.", "error");
    return;
  }
  if (!amount || amount <= 0) {
    showStatus("Amount must be greater than 0.", "error");
    return;
  }

  setButtonLoading(btn, true, "Minting...");
  showStatus("Waiting for MetaMask confirmation...", "pending");

  try {
    const tx = await contract.mintCredit(to, amount);
    showStatus("Transaction submitted. Waiting for confirmation...", "pending");
    await tx.wait();
    await refreshDashboard();
    document.getElementById("mintTo").value = "";
    document.getElementById("mintAmount").value = "";
    showStatus(`✅ Minted ${amount} credit(s) to ${shortAddr(to)}`, "success");
  } catch (err) {
    showStatus("Mint failed: " + (err.reason || err.message), "error");
  } finally {
    setButtonLoading(btn, false, "Mint Credits");
  }
}

// ─── TRANSFER ─────────────────────────────────────────────────────────────────
async function transferCredits() {
  const to = document.getElementById("transferTo").value.trim();
  const amount = parseInt(document.getElementById("transferAmount").value);
  const btn = document.getElementById("transferBtn");

  if (!ethers.utils.isAddress(to)) {
    showStatus("Invalid recipient address.", "error");
    return;
  }
  if (to.toLowerCase() === userAddress.toLowerCase()) {
    showStatus("Cannot transfer credits to yourself.", "error");
    return;
  }
  if (!amount || amount <= 0) {
    showStatus("Amount must be greater than 0.", "error");
    return;
  }

  const currentBalance = parseInt(document.getElementById("balance").textContent);
  if (amount > currentBalance) {
    showStatus(`Insufficient balance. You have ${currentBalance} credit(s).`, "error");
    return;
  }

  setButtonLoading(btn, true, "Transferring...");
  showStatus("Waiting for MetaMask confirmation...", "pending");

  try {
    const tx = await contract.transferCredit(to, amount);
    showStatus("Transaction submitted. Waiting for confirmation...", "pending");
    await tx.wait();
    await refreshDashboard();
    document.getElementById("transferTo").value = "";
    document.getElementById("transferAmount").value = "";
    showStatus(`✅ Transferred ${amount} credit(s) to ${shortAddr(to)}`, "success");
  } catch (err) {
    showStatus("Transfer failed: " + (err.reason || err.message), "error");
  } finally {
    setButtonLoading(btn, false, "Transfer Credits");
  }
}

// ─── RETIRE ───────────────────────────────────────────────────────────────────
async function retireCredits() {
  const amount = parseInt(document.getElementById("retireAmount").value);
  const btn = document.getElementById("retireBtn");

  if (!amount || amount <= 0) {
    showStatus("Amount must be greater than 0.", "error");
    return;
  }

  const currentBalance = parseInt(document.getElementById("balance").textContent);
  if (amount > currentBalance) {
    showStatus(`Insufficient balance. You have ${currentBalance} credit(s).`, "error");
    return;
  }

  setButtonLoading(btn, true, "Retiring...");
  showStatus("Waiting for MetaMask confirmation...", "pending");

  try {
    const tx = await contract.retireCredit(amount);
    showStatus("Transaction submitted. Waiting for confirmation...", "pending");
    await tx.wait();
    await refreshDashboard();
    document.getElementById("retireAmount").value = "";
    showStatus(`✅ Retired ${amount} credit(s). Permanently removed from supply.`, "success");
  } catch (err) {
    showStatus("Retire failed: " + (err.reason || err.message), "error");
  } finally {
    setButtonLoading(btn, false, "Retire Credits");
  }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function setButtonLoading(btn, loading, label) {
  btn.disabled = loading;
  btn.textContent = loading ? "⏳ " + label : label;
}

function shortAddr(addr) {
  return addr.slice(0, 6) + "..." + addr.slice(-4);
}

function showStatus(message, type) {
  const el = document.getElementById("status");
  el.textContent = message;
  el.className = "status " + type;
  el.style.display = "block";
  if (type === "success") {
    setTimeout(() => { el.style.display = "none"; }, 5000);
  }
}
