"use client";

import { useState, useEffect } from "react";

interface TokenBalance {
  mint: string;
  amount: string;
  decimals: number;
  uiAmount: number;
}

interface WalletData {
  address: string;
  balanceSol: number;
  balanceUsd: number;
  solPrice: number;
  tokenAccounts: number;
  tokens: TokenBalance[];
  transactionCount: number;
  lastActivity: string;
}

const TIP_WALLET = "6Rx5arD2bowuE4rWhd8KWnaD7kVvixU93aQistJABAGq";
const PAYMENT_AMOUNT = "0.001";

export default function Home() {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<WalletData | null>(null);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);
  const [payerWallet, setPayerWallet] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [freeUses, setFreeUses] = useState(3);

  useEffect(() => {
    const stored = localStorage.getItem("sol-analyzer-free");
    if (stored) setFreeUses(parseInt(stored));
    const paidStatus = localStorage.getItem("sol-analyzer-paid");
    if (paidStatus === "true") setPaid(true);
  }, []);

  async function analyze() {
    if (!address.trim()) return;
    if (!paid && freeUses <= 0) return;

    setLoading(true);
    setError("");
    setData(null);

    try {
      const res = await fetch(`/api/analyze?address=${encodeURIComponent(address.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setData(json);

      if (!paid) {
        const remaining = freeUses - 1;
        setFreeUses(remaining);
        localStorage.setItem("sol-analyzer-free", String(remaining));
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  async function verifyPayment() {
    if (!payerWallet.trim()) return;
    setVerifying(true);
    try {
      const res = await fetch(`/api/verify-payment?sender=${encodeURIComponent(payerWallet)}`);
      const json = await res.json();
      if (json.verified) {
        setPaid(true);
        localStorage.setItem("sol-analyzer-paid", "true");
      } else {
        setError(json.message);
      }
    } catch {
      setError("Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  const needsPayment = !paid && freeUses <= 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 text-white">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            SOL Analyzer
          </h1>
          <p className="text-gray-400 text-lg">
            Instant Solana wallet analysis — balances, tokens, activity
          </p>
          {!paid && (
            <p className="text-yellow-500 text-sm mt-2">
              {freeUses > 0
                ? `${freeUses} free lookups remaining`
                : "Free lookups used — unlock unlimited for 0.001 SOL"}
            </p>
          )}
          {paid && (
            <p className="text-green-400 text-sm mt-2">✅ Unlimited access</p>
          )}
        </div>

        {needsPayment ? (
          <div className="p-8 rounded-2xl bg-gradient-to-r from-purple-900/30 to-cyan-900/30 border border-purple-800/30 text-center">
            <h2 className="text-2xl font-bold mb-4">🔓 Unlock Unlimited Access</h2>
            <p className="text-gray-300 mb-6">
              Send <strong>{PAYMENT_AMOUNT} SOL</strong> to unlock unlimited wallet lookups.
              One-time payment, no account needed.
            </p>

            <div className="mb-6 p-4 rounded-xl bg-gray-800/50 border border-gray-700">
              <p className="text-gray-400 text-sm mb-2">Send SOL to:</p>
              <p className="font-mono text-purple-300 break-all">{TIP_WALLET}</p>
            </div>

            <div className="flex gap-3 max-w-md mx-auto">
              <input
                type="text"
                value={payerWallet}
                onChange={(e) => setPayerWallet(e.target.value)}
                placeholder="Your wallet address (sender)"
                className="flex-1 px-4 py-3 rounded-xl bg-gray-800/50 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                onClick={verifyPayment}
                disabled={verifying}
                className="px-6 py-3 rounded-xl bg-green-600 font-semibold hover:bg-green-500 disabled:opacity-50"
              >
                {verifying ? "..." : "Verify"}
              </button>
            </div>
            <p className="text-gray-600 text-xs mt-3">
              After sending, enter your wallet address and click Verify
            </p>
          </div>
        ) : (
          <>
            <div className="flex gap-3 mb-8">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && analyze()}
                placeholder="Enter any Solana wallet address..."
                className="flex-1 px-4 py-3 rounded-xl bg-gray-800/50 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                onClick={analyze}
                disabled={loading}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 font-semibold hover:from-purple-500 hover:to-cyan-500 disabled:opacity-50"
              >
                {loading ? "..." : "Analyze"}
              </button>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-900/30 border border-red-800 text-red-300 mb-8">
                {error}
              </div>
            )}

            {data && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-6 rounded-xl bg-gray-800/50 border border-gray-700">
                    <div className="text-gray-400 text-sm mb-1">SOL Balance</div>
                    <div className="text-3xl font-bold">{data.balanceSol.toFixed(4)}</div>
                    <div className="text-gray-500 text-sm">${data.balanceUsd.toFixed(2)}</div>
                  </div>
                  <div className="p-6 rounded-xl bg-gray-800/50 border border-gray-700">
                    <div className="text-gray-400 text-sm mb-1">Tokens</div>
                    <div className="text-3xl font-bold">{data.tokenAccounts}</div>
                  </div>
                  <div className="p-6 rounded-xl bg-gray-800/50 border border-gray-700">
                    <div className="text-gray-400 text-sm mb-1">Transactions</div>
                    <div className="text-3xl font-bold">{data.transactionCount}</div>
                    <div className="text-gray-500 text-sm">Last: {data.lastActivity}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gray-800/30 border border-gray-700">
                  <div className="font-mono text-sm break-all text-purple-300">{data.address}</div>
                </div>

                {data.tokens.length > 0 && (
                  <div className="p-6 rounded-xl bg-gray-800/50 border border-gray-700">
                    <h3 className="text-lg font-semibold mb-4">Tokens</h3>
                    {data.tokens.map((t, i) => (
                      <div key={i} className="flex justify-between items-center p-3 rounded-lg bg-gray-900/50 mb-2">
                        <span className="font-mono text-sm text-gray-300 truncate max-w-[60%]">{t.mint}</span>
                        <span className="font-semibold">{t.uiAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        <div className="mt-12 text-center text-gray-600 text-sm">
          SOL Analyzer · 3 free lookups, then 0.001 SOL for unlimited · Solana mainnet
        </div>
      </div>
    </div>
  );
}
