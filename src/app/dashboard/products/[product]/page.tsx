
"use client";

import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BarChart2,
  TrendingUp,
  PieChart,
  DollarSign,
  Activity,
  Construction,
} from "lucide-react";

const productDetails: Record<string, {
  title: string;
  description: string;
  icon: any;
  features: string[];
}> = {
  "f-o": {
    title: "Futures & Options",
    description: "Explore derivatives trading and learn how futures and options work.",
    icon: BarChart2,
    features: [
      "Understand futures contracts",
      "Explore call and put options",
      "Learn about option strategies",
      "Practice with simulated trading",
    ],
  },
  ipo: {
    title: "IPO Center",
    description: "Explore initial public offerings and learn about IPO investing.",
    icon: DollarSign,
    features: [
      "Explore upcoming IPO opportunities",
      "Understand IPO application processes",
      "Learn about listing prices",
      "Track simulated IPO investments",
    ],
  },
  etfs: {
    title: "Exchange Traded Funds",
    description: "Learn about ETFs and explore diversified investment options.",
    icon: PieChart,
    features: [
      "Understand ETF investing",
      "Explore index-based funds",
      "Learn about diversification",
      "Compare ETF performance",
    ],
  },
  fds: {
    title: "Fixed Deposits",
    description: "Explore fixed deposits and understand interest returns.",
    icon: TrendingUp,
    features: [
      "Understand fixed deposit returns",
      "Explore interest calculations",
      "Compare investment periods",
      "Learn about compound interest",
    ],
  },
  "us-stocks": {
    title: "US Stock Market",
    description: "Learn about major US companies and the American stock market.",
    icon: Activity,
    features: [
      "Explore major US companies",
      "Learn about NASDAQ and NYSE",
      "Understand US market movements",
      "Explore simulated stock investing",
    ],
  },
};

function normalizeProduct(value: string) {
  const cleaned = decodeURIComponent(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const aliases: Record<string, string> = {
    fo: "f-o",
    "f-o": "f-o",
    "futures-options": "f-o",
    futures: "f-o",
    options: "f-o",
    ipo: "ipo",
    etf: "etfs",
    etfs: "etfs",
    fd: "fds",
    fds: "fds",
    "fixed-deposit": "fds",
    "fixed-deposits": "fds",
    "us-stock": "us-stocks",
    "us-stocks": "us-stocks",
  };

  return aliases[cleaned] || cleaned;
}

export default function ProductPage() {
  const pathname = usePathname();
  const router = useRouter();

  // Read the final segment of the current URL.
  const rawProduct = pathname.split("/").filter(Boolean).pop() || "";
  const product = normalizeProduct(rawProduct);
  const details = productDetails[product];

  if (!details) {
    return (
      <main className="min-h-screen bg-[#080d1a] p-8 text-white">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 flex items-center gap-2 text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold">Product Not Found</h1>

        <p className="mt-3 text-gray-400">
          The requested product is not available.
        </p>

        <p className="mt-2 text-sm text-gray-500">
          Received product: {rawProduct || "empty"}
        </p>
      </main>
    );
  }

  const Icon = details.icon;

  return (
    <main className="min-h-screen bg-[#080d1a] p-5 text-white md:p-10">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-10 flex items-center gap-2 text-gray-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#171e35] to-[#0d1425] p-7 md:p-12"
        >
          <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
            <Icon size={34} />
          </div>

          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-indigo-400">
            TRADEPRO PRODUCTS & TOOLS
          </p>

          <h1 className="text-3xl font-bold md:text-5xl">
            {details.title}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-gray-400 md:text-lg">
            {details.description}
          </p>

          <h2 className="mt-10 text-xl font-semibold">
            Explore Features
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {details.features.map((feature, index) => (
              <motion.div
                key={feature}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-400">
                  <Activity size={16} />
                </div>
                <span className="text-sm text-gray-200">{feature}</span>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
            <div className="flex items-center gap-3">
              <Construction className="text-amber-400" size={22} />
              <h2 className="font-semibold text-amber-300">
                Learning Module
              </h2>
            </div>

            <p className="mt-2 text-sm leading-6 text-gray-400">
              This section is currently an educational preview.
              Interactive tools and market data will be added in
              future development phases. No real trades or
              investments are made here.
            </p>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
