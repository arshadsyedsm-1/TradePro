
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Search,
  TrendingUp,
  ShieldCheck,
  Wallet,
  Info,
} from "lucide-react";
import { useRouter } from "next/navigation";

const funds = [
  {
    name: "HDFC Top 100 Fund",
    category: "Large Cap",
    risk: "High",
    return: "12.5%",
    nav: "₹985.40",
    description: "A large-cap equity fund investing in established companies.",
  },
  {
    name: "SBI Small Cap Fund",
    category: "Small Cap",
    risk: "Very High",
    return: "16.8%",
    nav: "₹182.65",
    description: "A small-cap fund focused on long-term growth opportunities.",
  },
  {
    name: "Parag Parikh Flexi Cap",
    category: "Flexi Cap",
    risk: "High",
    return: "14.2%",
    nav: "₹78.90",
    description: "A diversified fund investing across different market sizes.",
  },
  {
    name: "ICICI Prudential Bluechip",
    category: "Large Cap",
    risk: "High",
    return: "11.7%",
    nav: "₹105.30",
    description: "An equity fund focused on established large companies.",
  },
  {
    name: "HDFC Balanced Advantage",
    category: "Hybrid",
    risk: "Moderate",
    return: "10.4%",
    nav: "₹512.20",
    description: "A hybrid fund combining equity and debt investments.",
  },
  {
    name: "Axis Liquid Fund",
    category: "Debt",
    risk: "Low",
    return: "6.2%",
    nav: "₹2,450.10",
    description: "A short-term debt fund designed for liquidity.",
  },
];

const categories = [
  "All",
  "Large Cap",
  "Small Cap",
  "Flexi Cap",
  "Hybrid",
  "Debt",
];

export default function MutualFundsPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const filteredFunds = funds.filter((fund) => {
    const matchesCategory =
      activeCategory === "All" || fund.category === activeCategory;

    const matchesSearch = fund.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <main className="min-h-screen bg-[#080d1b] text-white">
      <div className="mx-auto max-w-7xl px-5 py-8">
        <button
          onClick={() => router.push("/dashboard")}
          className="mb-8 flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            TradePro Investment Centre
          </p>

          <h1 className="text-3xl font-bold md:text-4xl">
            Mutual Funds
          </h1>

          <p className="mt-3 max-w-2xl text-gray-400">
            Explore different mutual fund categories, understand risk levels,
            and learn how fund investments work.
          </p>
        </div>

        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-gray-800 bg-[#111a2e] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Fund Categories</span>
              <Wallet className="text-blue-400" />
            </div>
            <h2 className="text-3xl font-bold">06</h2>
            <p className="mt-2 text-xs text-gray-500">
              Available in this demo
            </p>
          </div>

          <div className="rounded-2xl border border-gray-800 bg-[#111a2e] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Funds Listed</span>
              <TrendingUp className="text-green-400" />
            </div>
            <h2 className="text-3xl font-bold">{funds.length}</h2>
            <p className="mt-2 text-xs text-gray-500">
              Example fund profiles
            </p>
          </div>

          <div className="rounded-2xl border border-gray-800 bg-[#111a2e] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-gray-400">Investment Mode</span>
              <ShieldCheck className="text-purple-400" />
            </div>
            <h2 className="text-2xl font-bold">Learning</h2>
            <p className="mt-2 text-xs text-gray-500">
              No real money involved
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold">Explore Funds</h2>
            <p className="mt-1 text-sm text-gray-400">
              Browse funds by investment category.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-gray-700 bg-[#111a2e] px-4 py-3 md:w-80">
            <Search size={18} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search mutual funds..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
            />
          </div>
        </div>

        <div className="mb-7 flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap rounded-full px-5 py-2 text-sm transition ${
                activeCategory === category
                  ? "bg-blue-600 text-white"
                  : "border border-gray-700 bg-[#111a2e] text-gray-400 hover:border-blue-500 hover:text-white"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredFunds.map((fund, index) => (
            <motion.div
              key={fund.name}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="rounded-2xl border border-gray-800 bg-[#111a2e] p-6 transition hover:-translate-y-1 hover:border-blue-500"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-400">
                    {fund.category}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{fund.name}</h3>
                </div>
                <TrendingUp className="shrink-0 text-green-400" />
              </div>

              <p className="mb-5 min-h-10 text-sm leading-6 text-gray-400">
                {fund.description}
              </p>

              <div className="grid grid-cols-2 gap-4 border-t border-gray-800 pt-4">
                <div>
                  <p className="text-xs text-gray-500">Demo NAV</p>
                  <p className="mt-1 font-semibold">{fund.nav}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Illustrative return</p>
                  <p className="mt-1 font-semibold text-green-400">
                    {fund.return}
                  </p>
                </div>

                <div className="col-span-2">
                  <p className="text-xs text-gray-500">Risk Level</p>
                  <p className="mt-1 text-sm font-medium text-orange-300">
                    {fund.risk}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredFunds.length === 0 && (
          <div className="rounded-2xl border border-gray-800 bg-[#111a2e] py-12 text-center">
            <Search className="mx-auto mb-3 text-gray-500" size={30} />
            <p className="text-gray-300">No funds found.</p>
            <p className="mt-1 text-sm text-gray-500">
              Try another search or category.
            </p>
          </div>
        )}

        <div className="mt-8 flex gap-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
          <Info className="mt-0.5 shrink-0 text-yellow-400" size={20} />
          <p className="text-sm leading-6 text-gray-400">
            Educational demo only. Fund NAVs and returns shown here are
            illustrative sample values, not verified current market data or
            actual historical performance. This page does not execute
            investments.
          </p>
        </div>
      </div>
    </main>
  );
}
