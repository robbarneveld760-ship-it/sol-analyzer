import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SOL Analyzer — Free Solana Wallet Analysis",
  description:
    "Instantly analyze any Solana wallet — balances, token holdings, transaction history. Free, fast, no signup required.",
  keywords: ["solana", "wallet", "analyzer", "crypto", "blockchain", "SPL tokens", "portfolio"],
  openGraph: {
    title: "SOL Analyzer — Free Solana Wallet Analysis",
    description: "Instantly analyze any Solana wallet — balances, tokens, activity.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
