import { NextRequest, NextResponse } from "next/server";

const RPC_URL = "https://api.mainnet-beta.solana.com";

async function rpcCall(method: string, params: unknown[]) {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.result;
}

async function getSolPrice(): Promise<number> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd",
      { next: { revalidate: 60 } }
    );
    const data = await res.json();
    return data.solana?.usd || 0;
  } catch {
    return 0;
  }
}

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address");

  if (!address || address.length < 32 || address.length > 44) {
    return NextResponse.json({ error: "Invalid Solana address" }, { status: 400 });
  }

  try {
    // Parallel fetch for speed
    const [balanceResult, tokenResult, signaturesResult, solPrice] = await Promise.all([
      rpcCall("getBalance", [address]),
      rpcCall("getTokenAccountsByOwner", [
        address,
        { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
        { encoding: "jsonParsed" },
      ]),
      rpcCall("getSignaturesForAddress", [address, { limit: 1 }]),
      getSolPrice(),
    ]);

    const balanceSol = (balanceResult?.value || 0) / 1e9;

    // Parse token accounts
    const tokenAccounts = tokenResult?.value || [];
    const tokens = tokenAccounts.map((acc: {
      account: {
        data: {
          parsed: {
            info: {
              mint: string;
              tokenAmount: {
                amount: string;
                decimals: number;
                uiAmount: number;
              };
            };
          };
        };
      };
    }) => {
      const info = acc.account.data.parsed.info;
      return {
        mint: info.mint,
        amount: info.tokenAmount.amount,
        decimals: info.tokenAmount.decimals,
        uiAmount: info.tokenAmount.uiAmount || 0,
      };
    }).filter((t: { uiAmount: number }) => t.uiAmount > 0);

    // Last activity
    const signatures = signaturesResult || [];
    let lastActivity = "";
    if (signatures.length > 0 && signatures[0].blockTime) {
      lastActivity = new Date(signatures[0].blockTime * 1000).toISOString().split("T")[0];
    }

    // Transaction count estimate
    const txCount = signatures.length > 0 ? "1000+" : "0";

    // Get actual signature count
    let transactionCount = 0;
    try {
      const allSigs = await rpcCall("getSignaturesForAddress", [address, { limit: 1000 }]);
      transactionCount = allSigs?.length || 0;
    } catch {
      transactionCount = signatures.length;
    }

    return NextResponse.json({
      address,
      balanceSol,
      balanceUsd: balanceSol * solPrice,
      solPrice,
      tokenAccounts: tokens.length,
      tokens: tokens.slice(0, 50), // Limit to 50 tokens
      transactionCount,
      lastActivity,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Failed to analyze wallet";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
