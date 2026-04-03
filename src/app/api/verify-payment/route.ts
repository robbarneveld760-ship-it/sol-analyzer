import { NextRequest, NextResponse } from "next/server";

const RPC_URL = "https://api.mainnet-beta.solana.com";
const RECIPIENT = "6Rx5arD2bowuE4rWhd8KWnaD7kVvixU93aQistJABAGq";
const MIN_PAYMENT_LAMPORTS = 1_000_000; // 0.001 SOL

async function rpcCall(method: string, params: unknown[]) {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  return (await res.json()).result;
}

export async function GET(request: NextRequest) {
  const sender = request.nextUrl.searchParams.get("sender");
  if (!sender) {
    return NextResponse.json({ error: "sender address required" }, { status: 400 });
  }

  try {
    // Get recent transactions from sender
    const signatures = await rpcCall("getSignaturesForAddress", [sender, { limit: 10 }]);

    for (const sig of signatures || []) {
      // Check if this transaction was to our wallet within last hour
      const tx = await rpcCall("getTransaction", [
        sig.signature,
        { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 },
      ]);

      if (!tx?.meta || tx.meta.err) continue;

      const blockTime = tx.blockTime || 0;
      const now = Math.floor(Date.now() / 1000);
      if (now - blockTime > 3600) continue; // Only last hour

      // Check for SOL transfer to our wallet
      const preBalances = tx.meta.preBalances || [];
      const postBalances = tx.meta.postBalances || [];
      const accounts = tx.transaction?.message?.accountKeys || [];

      for (let i = 0; i < accounts.length; i++) {
        const pubkey = typeof accounts[i] === "string" ? accounts[i] : accounts[i]?.pubkey;
        if (pubkey === RECIPIENT) {
          const received = (postBalances[i] || 0) - (preBalances[i] || 0);
          if (received >= MIN_PAYMENT_LAMPORTS) {
            return NextResponse.json({
              verified: true,
              amount: received / 1e9,
              signature: sig.signature,
              message: "Payment verified! You can now analyze wallets.",
            });
          }
        }
      }
    }

    return NextResponse.json({
      verified: false,
      message: "No payment found. Send at least 0.001 SOL to unlock.",
      recipient: RECIPIENT,
      amount: "0.001 SOL",
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Verification failed" },
      { status: 500 }
    );
  }
}
