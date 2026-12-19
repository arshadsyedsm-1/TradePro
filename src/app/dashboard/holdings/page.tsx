
"use client";

import { useEffect, useState } from "react";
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

interface StockQuote {
  symbol: string;
  price?: number;
  currency?: string;
  error?: string;
}

const normalizeSymbol = (symbol: string) =>
  symbol.trim().toUpperCase().replace(/:NSE$/, "");

export default function HoldingsPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [cashBalance, setCashBalance] = useState(0);
  const [investedAmount, setInvestedAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [marketPrices, setMarketPrices] = useState<
    Record<string, number>
  >({});

  const [simulatedPrices, setSimulatedPrices] = useState<
    Record<string, number>
  >({});

  const [priceLoading, setPriceLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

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

  // Real-time Firestore portfolio updates
  useEffect(() => {
    if (!userId) return;

    const holdingsRef = collection(
      db,
      "users",
      userId,
      "holdings"
    );

    const portfolioRef = doc(
      db,
      "users",
      userId,
      "portfolio",
      "summary"
    );

    const unsubscribeHoldings = onSnapshot(
      holdingsRef,
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Holding[];

        setHoldings(data);
        setLoading(false);
      },
      (error) => {
        console.error("Holdings loading failed:", error);
        setLoading(false);
      }
    );

    const unsubscribePortfolio = onSnapshot(
      portfolioRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();

          setCashBalance(Number(data.cashBalance || 0));
          setInvestedAmount(Number(data.investedAmount || 0));
        }
      }
    );

    return () => {
      unsubscribeHoldings();
      unsubscribePortfolio();
    };
  }, [userId]);

  // Initialize simulated prices for holdings without a live quote
  useEffect(() => {
    if (holdings.length === 0) {
      setSimulatedPrices({});
      setMarketPrices({});
      return;
    }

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

  // Fetch live Indian market prices every 60 seconds
  useEffect(() => {
    if (holdings.length === 0) return;

    let active = true;

    const fetchPrices = async () => {
      try {
        if (active) setPriceLoading(true);

        const response = await fetch(
          "/api/stocks?market=INDIA",
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || "Unable to fetch market prices."
          );
        }

        if (!active) return;

        const newPrices: Record<string, number> = {};

        (data.stocks as StockQuote[]).forEach((stock) => {
          const key = normalizeSymbol(stock.symbol);

          if (
            !stock.error &&
            typeof stock.price === "number" &&
            Number.isFinite(stock.price) &&
            stock.price > 0
          ) {
            newPrices[key] = stock.price;
          }
        });

        // Preserve the last valid live price if a later request fails
        setMarketPrices((previous) => ({
          ...previous,
          ...newPrices,
        }));

        setLastUpdated(new Date().toLocaleTimeString());
      } catch (error) {
        if (active) {
          console.error(
            "Portfolio price update failed:",
            error
          );
        }
      } finally {
        if (active) setPriceLoading(false);
      }
    };

    fetchPrices();

    const interval = window.setInterval(fetchPrices, 60000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [holdings]);

  // Simulated fallback prices fluctuate every 3 seconds
  useEffect(() => {
    if (holdings.length === 0) return;

    const interval = window.setInterval(() => {
      setSimulatedPrices((previous) => {
        const updated = { ...previous };

        holdings.forEach((holding) => {
          const key = normalizeSymbol(holding.symbol);

          // Live prices always take priority over simulated prices
          if (marketPrices[key] !== undefined) return;

          const averagePrice = Number(holding.averagePrice);

          if (
            !Number.isFinite(averagePrice) ||
            averagePrice <= 0
          ) {
            return;
          }

          const currentPrice =
            updated[key] ?? averagePrice;

          // Small random movement between approximately -0.35% and +0.35%
          const movement = (Math.random() - 0.5) * 0.007;

          const nextPrice = currentPrice * (1 + movement);

          // Keep the simulated price within 5% of average cost
          const minimumPrice = averagePrice * 0.95;
          const maximumPrice = averagePrice * 1.05;

          updated[key] = Math.min(
            maximumPrice,
            Math.max(minimumPrice, nextPrice)
          );
        });

        return updated;
      });
    }, 3000);

    return () => window.clearInterval(interval);
  }, [holdings, marketPrices]);

  const formatMoney = (amount: number) =>
    `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Calculate portfolio values
  const pricedHoldings = holdings.map((holding) => {
    const key = normalizeSymbol(holding.symbol);

    const livePrice = marketPrices[key];
    const simulatedPrice = simulatedPrices[key];

    const hasLivePrice =
      livePrice !== undefined &&
      Number.isFinite(livePrice) &&
      livePrice > 0;

    const hasSimulatedPrice =
      simulatedPrice !== undefined &&
      Number.isFinite(simulatedPrice) &&
      simulatedPrice > 0;

    const currentPrice = hasLivePrice
      ? livePrice
      : hasSimulatedPrice
        ? simulatedPrice
        : null;

    const priceSource = hasLivePrice
      ? "Live"
      : hasSimulatedPrice
        ? "Simulated"
        : "Unavailable";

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
      priceSource,
    };
  });

  const pricedHoldingsValue = pricedHoldings.reduce(
    (total, holding) =>
      total + (holding.marketValue ?? 0),
    0
  );

  const unrealizedProfitLoss = pricedHoldings.reduce(
    (total, holding) =>
      total + (holding.profitLoss ?? 0),
    0
  );

  const unpricedCount = pricedHoldings.filter(
    (holding) => holding.marketValue === null
  ).length;

  const allPricesAvailable =
    holdings.length > 0 && unpricedCount === 0;

  const totalPortfolioValue = allPricesAvailable
    ? cashBalance + pricedHoldingsValue
    : null;

  // Asset allocation
  const allocationTotal =
    cashBalance + pricedHoldingsValue;

  const cashPercentage =
    allocationTotal > 0
      ? (cashBalance / allocationTotal) * 100
      : 0;

  const getAllocation = (value: number) =>
    allocationTotal > 0
      ? (value / allocationTotal) * 100
      : 0;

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
            My Portfolio
          </h1>

          <p className="text-gray-400 mt-2">
            Track your investments, market values and profit/loss.
          </p>
        </div>

        {/* Portfolio Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">
              Virtual Cash Balance
            </p>

            <h2 className="text-2xl font-bold text-green-400 mt-2">
              {formatMoney(cashBalance)}
            </h2>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">
              Invested Amount
            </p>

            <h2 className="text-2xl font-bold mt-2">
              {formatMoney(investedAmount)}
            </h2>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">
              Priced Holdings Value
            </p>

            <h2 className="text-2xl font-bold text-blue-400 mt-2">
              {formatMoney(pricedHoldingsValue)}
            </h2>

            <p className="text-xs text-gray-500 mt-2">
              {holdings.length - unpricedCount} of {holdings.length} holdings priced
            </p>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">
              Total Portfolio Value
            </p>

            <h2 className="text-2xl font-bold text-blue-400 mt-2">
              {totalPortfolioValue !== null
                ? formatMoney(totalPortfolioValue)
                : "Incomplete"}
            </h2>

            <p className="text-xs text-gray-500 mt-2">
              {totalPortfolioValue !== null
                ? "All holdings have a price"
                : "Some holding prices unavailable"}
            </p>
          </div>

        </div>

        {/* Unrealized Profit / Loss */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mb-8">
          <p className="text-gray-400 text-sm">
            Unrealized Profit / Loss
          </p>

          <h2
            className={`text-3xl font-bold mt-2 ${
              unrealizedProfitLoss >= 0
                ? "text-green-400"
                : "text-red-400"
            }`}
          >
            {unrealizedProfitLoss >= 0 ? "+" : ""}
            {formatMoney(unrealizedProfitLoss)}
          </h2>

          <p className="text-xs text-gray-500 mt-2">
            Calculated using available live or simulated prices and purchase cost including brokerage.
          </p>
        </div>

        {/* Holdings Table */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">

          <div className="p-5 border-b border-gray-700 flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                Your Holdings
              </h2>

              <p className="text-xs text-gray-500 mt-1">
                {priceLoading
                  ? "Updating market prices..."
                  : `Last price update: ${lastUpdated || "Not updated yet"}`}
              </p>
            </div>

            <span className="text-sm text-gray-400">
              {holdings.length} Stocks
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-gray-400">
              Loading your holdings...
            </div>
          ) : holdings.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-400">
               You haven&apos;t purchased any stocks yet.
              </p>

              <button
                onClick={() => router.push("/dashboard/buy")}
                className="mt-4 bg-blue-600 hover:bg-blue-700 px-5 py-2 rounded-lg"
              >
                Buy Your First Stock
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[1050px]">
                <thead className="bg-gray-900 text-gray-400 text-sm">
                  <tr>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Quantity</th>
                    <th className="p-4">Average Cost</th>
                    <th className="p-4">Current Price</th>
                    <th className="p-4">Price Type</th>
                    <th className="p-4">Invested Amount</th>
                    <th className="p-4">Market Value</th>
                    <th className="p-4">Profit / Loss</th>
                  </tr>
                </thead>

                <tbody>
                  {pricedHoldings.map((holding) => (
                    <tr
                      key={holding.id}
                      className="border-t border-gray-700"
                    >
                      <td className="p-4 font-semibold">
                        {holding.symbol}
                      </td>

                      <td className="p-4">
                        {holding.quantity}
                      </td>

                      <td className="p-4">
                        {formatMoney(holding.averagePrice)}
                      </td>

                      <td className="p-4">
                        {holding.currentPrice !== null
                          ? formatMoney(holding.currentPrice)
                          : (
                            <span className="text-yellow-400 text-sm">
                              Unavailable
                            </span>
                          )}
                      </td>

                      <td className="p-4">
                        {holding.priceSource === "Live" ? (
                          <span className="text-green-400 text-xs font-semibold">
                            LIVE
                          </span>
                        ) : holding.priceSource === "Simulated" ? (
                          <span className="text-yellow-400 text-xs font-semibold">
                            SIMULATED
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">
                            UNAVAILABLE
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-blue-400">
                        {formatMoney(holding.investedAmount)}
                      </td>

                      <td className="p-4">
                        {holding.marketValue !== null
                          ? formatMoney(holding.marketValue)
                          : "—"}
                      </td>

                      <td
                        className={`p-4 font-semibold ${
                          holding.profitLoss === null
                            ? "text-yellow-400"
                            : holding.profitLoss >= 0
                              ? "text-green-400"
                              : "text-red-400"
                        }`}
                      >
                        {holding.profitLoss !== null
                          ? `${holding.profitLoss >= 0 ? "+" : ""}${formatMoney(holding.profitLoss)}`
                          : "Unavailable"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>

        {/* Asset Allocation */}
        {holdings.length > 0 && (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 mt-8">

            <h2 className="text-xl font-semibold mb-2">
              Asset Allocation
            </h2>

            <p className="text-xs text-gray-500 mb-6">
              Based on virtual cash and available live or simulated holding prices.
            </p>

            <div className="mb-5">
              <div className="flex justify-between text-sm mb-2">
                <span>Virtual Cash</span>
                <span>{cashPercentage.toFixed(1)}%</span>
              </div>

              <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-green-500 h-3 rounded-full"
                  style={{ width: `${cashPercentage}%` }}
                />
              </div>
            </div>

            {pricedHoldings
              .filter((holding) => holding.marketValue !== null)
              .map((holding) => {
                const percentage = getAllocation(
                  holding.marketValue!
                );

                return (
                  <div key={holding.id} className="mb-5">
                    <div className="flex justify-between text-sm mb-2">
                      <span>{holding.symbol}</span>
                      <span>{percentage.toFixed(1)}%</span>
                    </div>

                    <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-blue-500 h-3 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

            <p className="text-xs text-yellow-400 mt-4">
              Simulated prices are for educational purposes only. They are not actual exchange prices.
            </p>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={() => router.push("/dashboard/buy")}
            className="bg-blue-600 hover:bg-blue-700 px-5 py-3 rounded-lg font-semibold"
          >
            + Buy Stock
          </button>

          <button
            onClick={() => router.push("/dashboard/sell")}
            className="bg-red-600 hover:bg-red-700 px-5 py-3 rounded-lg font-semibold"
          >
            Sell Stock
          </button>
        </div>

        <p className="text-gray-500 text-xs mt-6">
          Live market prices are fetched from Twelve Data and refreshed every 60 seconds.
          Simulated fallback prices fluctuate every 3 seconds.
          Portfolio calculations are for educational simulation only.
        </p>

      </div>
    </div>
  );
}
