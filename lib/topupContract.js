import { ethers } from "ethers";

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_TOPUP_CONTRACT;

export async function getTopupContract() {
  if (!CONTRACT_ADDRESS) {
    throw new Error("NEXT_PUBLIC_TOPUP_CONTRACT is missing");
  }

  if (!window.ethereum) {
    throw new Error("MetaMask not found");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  return new ethers.Contract(
    CONTRACT_ADDRESS,
    [
      {
        "inputs": [],
        "name": "topup",
        "outputs": [],
        "stateMutability": "payable",
        "type": "function"
      }
    ],
    signer
  );
}
