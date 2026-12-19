
"use client";
import TechnicalAnalytics from "./TechnicalAnalytics";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  onSnapshot,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

interface Holding {
  id: string;
  symbol: string;
  quantity: number;
  averagePrice: number;
  investedAmount: number;
}

interface Transaction {
  type: string;
  realizedProfitLoss?: number;
  createdAt?: {
    seconds?: number;
  };
}

const INITIAL_BALANCE = 100000;

const normalizeSymbol = (symbol: string) =>
  symbol.trim().toUpperCase().replace(/:NSE$/, "");

const formatMoney = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function AnalyticsPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loading, setLoading] = useState(true);

  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [cashBalance, setCashBalance] = useState(0);
  const [initialBalance, setInitialBalance] =
    useState(INITIAL_BALANCE);
  const [realizedProfitLoss, setRealizedProfitLoss] =
    useState(0);

  const [transactions, setTransactions] =
    useState<Transaction[]>([]);

  const [marketPrices, setMarketPrices] =
    useState<Record<string, number>>({});

  const [simulatedPrices, setSimulatedPrices] =
    useState<Record<string, number>>({});

  // Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/login");
      } else {
        setUserId(user.uid);
        setCheckingAuth(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  // Subscribe to portfolio, holdings and transactions
  useEffect(() => {
    if (!userId) return;

    const portfolioRef = doc(
      db,
      "users",
      userId,
      "portfolio",
      "summary"
    );

    const holdingsRef = collection(
      db,
      "users",
      userId,
      "holdings"
    );

    const transactionsRef = collection(
      db,
      "users",
      userId,
      "transactions"
    );

    const unsubscribePortfolio = onSnapshot(
      portfolioRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();

          setCashBalance(Number(data.cashBalance || 0));

          setInitialBalance(
            Number(data.initialBalance) > 0
              ? Number(data.initialBalance)
              : INITIAL_BALANCE
          );

          setRealizedProfitLoss(
            Number(data.realizedProfitLoss || 0)
          );
        }

        setLoading(false);
      },
      (error) => {
        console.error("Portfolio error:", error);
        setLoading(false);
      }
    );

    const unsubscribeHoldings = onSnapshot(
      holdingsRef,
      (snapshot) => {
        setHoldings(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as Holding[]
        );
      }
    );

    const unsubscribeTransactions = onSnapshot(
      transactionsRef,
      (snapshot) => {
        setTransactions(
          snapshot.docs.map((item) => ({
            ...item.data(),
          })) as Transaction[]
        );
      }
    );

    return () => {
      unsubscribePortfolio();
      unsubscribeHoldings();
      unsubscribeTransactions();
    };
  }, [userId]);

  // Initialize fallback prices
  useEffect(() => {
    setSimulatedPrices((previous) => {
      const updated = { ...previous };

      holdings.forEach((holding) => {
        const key = normalizeSymbol(holding.symbol);
        const averagePrice = Number(holding.averagePrice);

        if (
          updated[key] === undefined &&
          Number.isFinite(averagePrice) &&
          averagePrice > 0
        ) {
          updated[key] = averagePrice;
        }
      });

      return updated;
    });
  }, [holdings]);

  // Fetch live Indian market prices
  useEffect(() => {
    if (holdings.length === 0) return;

    let active = true;

    const fetchPrices = async () => {
      try {
        const response = await fetch(
          "/api/stocks?market=INDIA",
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success || !active) {
          return;
        }

        const prices: Record<string, number> = {};

        data.stocks.forEach(
          (stock: {
            symbol: string;
            price?: number;
            error?: string;
          }) => {
            const key = normalizeSymbol(stock.symbol);

            if (
              !stock.error &&
              Number.isFinite(stock.price) &&
              Number(stock.price) > 0
            ) {
              prices[key] = Number(stock.price);
            }
          }
        );

        if (active) {
          setMarketPrices((previous) => ({
            ...previous,
            ...prices,
          }));
        }
      } catch (error) {
        console.error("Analytics price error:", error);
      }
    };

    fetchPrices();

    const interval = window.setInterval(
      fetchPrices,
      60000
    );

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [holdings]);

  // Simulated fallback price movement
  useEffect(() => {
    if (holdings.length === 0) return;

    const interval = window.setInterval(() => {
      setSimulatedPrices((previous) => {
        const updated = { ...previous };

        holdings.forEach((holding) => {
          const key = normalizeSymbol(holding.symbol);

          if (marketPrices[key] !== undefined) return;

          const averagePrice = Number(holding.averagePrice);
          const currentPrice =
            updated[key] ?? averagePrice;

          if (
            !Number.isFinite(currentPrice) ||
            currentPrice <= 0
          ) {
            return;
          }

          const movement =
            (Math.random() - 0.5) * 0.007;

          updated[key] = Math.min(
            averagePrice * 1.05,
            Math.max(
              averagePrice * 0.95,
              currentPrice * (1 + movement)
            )
          );
        });

        return updated;
      });
    }, 3000);

    return () => window.clearInterval(interval);
  }, [holdings, marketPrices]);

  // Calculate analytics
  const analytics = useMemo(() => {
    const holdingDetails = holdings.map((holding) => {
      const key = normalizeSymbol(holding.symbol);

      const livePrice = marketPrices[key];
      const fallbackPrice = simulatedPrices[key];

      const currentPrice =
        livePrice !== undefined
          ? livePrice
          : fallbackPrice ?? null;

      const marketValue =
        currentPrice !== null
          ? holding.quantity * currentPrice
          : null;

      const profitLoss =
        marketValue !== null
          ? marketValue - holding.investedAmount
          : null;

      return {
        ...holding,
        currentPrice,
        marketValue,
        profitLoss,
        priceSource:
          livePrice !== undefined ? "Live" : "Simulated",
      };
    });

    const pricedValue = holdingDetails.reduce(
      (total, holding) =>
        total + (holding.marketValue ?? 0),
      0
    );

    const unrealized = holdingDetails.reduce(
      (total, holding) =>
        total + (holding.profitLoss ?? 0),
      0
    );

    const unpricedCount = holdingDetails.filter(
      (holding) => holding.marketValue === null
    ).length;

    const complete = unpricedCount === 0;

    const totalValue = complete
      ? cashBalance + pricedValue
      : null;

    const totalProfitLoss =
      totalValue !== null
        ? realizedProfitLoss + unrealized
        : null;

    const returnPercentage =
      totalProfitLoss !== null && initialBalance > 0
        ? (totalProfitLoss / initialBalance) * 100
        : null;

    return {
      holdingDetails,
      pricedValue,
      unrealized,
      unpricedCount,
      totalValue,
      totalProfitLoss,
      returnPercentage,
      complete,
    };
  }, [
    holdings,
    marketPrices,
    simulatedPrices,
    cashBalance,
    realizedProfitLoss,
    initialBalance,
  ]);

  const buyCount = transactions.filter(
    (item) => item.type === "BUY"
  ).length;

  const sellCount = transactions.filter(
    (item) => item.type === "SELL"
  ).length;

  // Allocation uses only priced holdings
  const allocationTotal =
    cashBalance + analytics.pricedValue;

  const cashPercentage =
    allocationTotal > 0
      ? (cashBalance / allocationTotal) * 100
      : 0;

  const holdingAllocations =
    analytics.holdingDetails.map((holding) => ({
      symbol: holding.symbol,
      value: holding.marketValue ?? 0,
      percentage:
        allocationTotal > 0
          ? ((holding.marketValue ?? 0) /
              allocationTotal) *
            100
          : 0,
    }));

  // SVG doughnut chart
  const colors = [
    "#3B82F6",
    "#A855F7",
    "#F59E0B",
    "#EC4899",
    "#06B6D4",
    "#84CC16",
  ];

  const chartSegments = [
    {
      label: "Virtual Cash",
      value: cashPercentage,
      color: "#22C55E",
    },
    ...holdingAllocations.map((holding, index) => ({
      label: holding.symbol,
      value: holding.percentage,
      color: colors[index % colors.length],
    })),
  ];

  let accumulated = 0;

  const gradient = chartSegments
    .filter((segment) => segment.value > 0)
    .map((segment) => {
      const start = accumulated;
      accumulated += segment.value;

      return `${segment.color} ${start}% ${accumulated}%`;
    })
    .join(", ");

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        Checking authentication...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-400 hover:text-white mb-8"
        >
          ← Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Portfolio Analytics
          </h1>

          <p className="text-gray-400 mt-2">
            Understand your investment performance and portfolio allocation.
          </p>
        </div>

        {loading ? (
          <div className="bg-gray-800 rounded-xl p-8 text-center text-gray-400">
            Loading portfolio analytics...
          </div>
        ) : (
          <>
            {/* Main Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

              <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
                <p className="text-gray-400 text-sm">
                  Realized Profit / Loss
                </p>

                <h2 className={`text-2xl font-bold mt-2 ${
                  realizedProfitLoss >= 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {realizedProfitLoss >= 0 ? "+" : ""}
                  {formatMoney(realizedProfitLoss)}
                </h2>
              </div>

              <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
                <p className="text-gray-400 text-sm">
                  Unrealized Profit / Loss
                </p>

                <h2 className={`text-2xl font-bold mt-2 ${
                  analytics.unrealized >= 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {analytics.unrealized >= 0 ? "+" : ""}
                  {formatMoney(analytics.unrealized)}
                </h2>
              </div>

              <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
                <p className="text-gray-400 text-sm">
                  Total Profit / Loss
                </p>

                <h2 className={`text-2xl font-bold mt-2 ${
                  (analytics.totalProfitLoss ?? 0) >= 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {analytics.totalProfitLoss !== null
                    ? `${analytics.totalProfitLoss >= 0 ? "+" : ""}${formatMoney(analytics.totalProfitLoss)}`
                    : "Incomplete"}
                </h2>
              </div>

              <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
                <p className="text-gray-400 text-sm">
                  Overall Return
                </p>

                <h2 className={`text-2xl font-bold mt-2 ${
                  (analytics.returnPercentage ?? 0) >= 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}>
                  {analytics.returnPercentage !== null
                    ? `${analytics.returnPercentage >= 0 ? "+" : ""}${analytics.returnPercentage.toFixed(2)}%`
                    : "Incomplete"}
                </h2>
              </div>

            </div>

            {/* Portfolio Value */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-8">
              <p className="text-gray-400 text-sm">
                Total Portfolio Value
              </p>

              <h2 className="text-3xl font-bold text-blue-400 mt-2">
                {analytics.totalValue !== null
                  ? formatMoney(analytics.totalValue)
                  : "Incomplete"}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div>
                  <p className="text-gray-400 text-sm">
                    Starting Balance
                  </p>
                  <p className="font-semibold mt-1">
                    {formatMoney(initialBalance)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 text-sm">
                    Current Cash
                  </p>
                  <p className="font-semibold mt-1">
                    {formatMoney(cashBalance)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 text-sm">
                    Holdings Market Value
                  </p>
                  <p className="font-semibold mt-1">
                    {formatMoney(analytics.pricedValue)}
                  </p>
                </div>
              </div>

              {!analytics.complete && (
                <p className="text-yellow-400 text-sm mt-4">
                  Some holdings have unavailable prices. Total return is not calculated until all holdings are priced.
                </p>
              )}
            </div>

            {/* Asset Allocation */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-8">
              <h2 className="text-xl font-semibold mb-2">
                Asset Allocation
              </h2>

              <p className="text-gray-400 text-sm mb-6">
                Distribution of your virtual cash and priced holdings.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">

                <div className="flex justify-center">
                  <div
                    className="w-64 h-64 rounded-full flex items-center justify-center"
                    style={{
                      background:
                        allocationTotal > 0
                          ? `conic-gradient(${gradient})`
                          : "#374151",
                    }}
                  >
                    <div className="w-36 h-36 bg-gray-800 rounded-full flex flex-col items-center justify-center">
                      <span className="text-xs text-gray-400">
                        Known Assets
                      </span>
                      <span className="text-lg font-bold">
                        {formatMoney(allocationTotal)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  {chartSegments.map((segment) => (
                    <div
                      key={segment.label}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3 h-3 rounded-sm"
                          style={{
                            backgroundColor: segment.color,
                          }}
                        />
                        <span className="text-sm">
                          {segment.label}
                        </span>
                      </div>

                      <span className="text-sm font-semibold">
                        {segment.value.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>

              </div>

              <p className="text-xs text-yellow-400 mt-6">
                Simulated prices are estimates for educational purposes, not actual exchange prices.
              </p>
            </div>

            {/* Holdings Performance */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-8">
              <h2 className="text-xl font-semibold mb-5">
                Holdings Performance
              </h2>

              {analytics.holdingDetails.length === 0 ? (
                <p className="text-gray-400">
                  No current holdings.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left">
                    <thead className="text-gray-400 text-sm border-b border-gray-700">
                      <tr>
                        <th className="p-3">Stock</th>
                        <th className="p-3">Quantity</th>
                        <th className="p-3">Market Value</th>
                        <th className="p-3">Profit / Loss</th>
                        <th className="p-3">Price Type</th>
                      </tr>
                    </thead>

                    <tbody>
                      {analytics.holdingDetails.map((holding) => (
                        <tr
                          key={holding.id}
                          className="border-b border-gray-700"
                        >
                          <td className="p-3 font-semibold">
                            {holding.symbol}
                          </td>

                          <td className="p-3">
                            {holding.quantity}
                          </td>

                          <td className="p-3">
                            {holding.marketValue !== null
                              ? formatMoney(holding.marketValue)
                              : "Unavailable"}
                          </td>

                          <td className={`p-3 font-semibold ${
                            holding.profitLoss === null
                              ? "text-gray-400"
                              : holding.profitLoss >= 0
                                ? "text-green-400"
                                : "text-red-400"
                          }`}>
                            {holding.profitLoss !== null
                              ? `${holding.profitLoss >= 0 ? "+" : ""}${formatMoney(holding.profitLoss)}`
                              : "Unavailable"}
                          </td>

                          <td className="p-3">
                            <span className={
                              holding.priceSource === "Live"
                                ? "text-green-400 text-xs"
                                : "text-yellow-400 text-xs"
                            }>
                              {holding.priceSource.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Trading Activity */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-8">
              <h2 className="text-xl font-semibold mb-5">
                Trading Activity
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">
                    Total Transactions
                  </p>
                  <p className="text-2xl font-bold mt-2">
                    {transactions.length}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 text-sm">
                    Buy Orders
                  </p>
                  <p className="text-2xl font-bold text-blue-400 mt-2">
                    {buyCount}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 text-sm">
                    Sell Orders
                  </p>
                  <p className="text-2xl font-bold text-purple-400 mt-2">
                    {sellCount}
                  </p>
                </div>
              </div>
            </div>
            <TechnicalAnalytics />
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => router.push("/dashboard/holdings")}
                className="bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-lg font-semibold"
              >
                View Portfolio
              </button>

              <button
                onClick={() => router.push("/dashboard/transactions")}
                className="bg-gray-700 hover:bg-gray-600 px-5 py-3 rounded-lg font-semibold"
              >
                Transaction History
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
