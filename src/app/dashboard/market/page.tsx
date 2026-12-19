
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Stock {
  symbol: string;
  name?: string;
  exchange?: string;
  price?: number;
  change?: number;
  percentChange?: number;
  currency?: string;
  timestamp?: string;
  error?: string;
  stale?: boolean;
}

export default function MarketPage() {
  const router = useRouter();

  const [market, setMarket] = useState<"US" | "INDIA">("US");
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);
  const [lastRefreshed, setLastRefreshed] = useState("");

  useEffect(() => {
    let active = true;

    const fetchStocks = async () => {
      const hasExistingStocks = stocks.length > 0;

      try {
        if (active) {
          setError("");

          if (hasExistingStocks) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }
        }

        const response = await fetch(
          `/api/stocks?market=${market}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Unable to load stocks.");
        }

        if (active) {
          setStocks((previousStocks) => {
            return data.stocks.map((newStock: Stock) => {
              const oldStock = previousStocks.find(
                (old) => old.symbol === newStock.symbol
              );

              // Keep the previous valid price if the new
              // request returns an error for that stock.
              if (
                newStock.error &&
                oldStock?.price !== undefined
              ) {
                return {
                  ...oldStock,
                  stale: true,
                };
              }

              return {
                ...newStock,
                stale: false,
              };
            });
          });

          setLastRefreshed(new Date().toLocaleTimeString());
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchStocks();

    const interval = window.setInterval(fetchStocks, 60000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [market, refreshCount]);

  const formatPrice = (price?: number, currency?: string) => {
    if (price === undefined || !Number.isFinite(price)) {
      return "Unavailable";
    }

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || (market === "INDIA" ? "INR" : "USD"),
      maximumFractionDigits: 2,
    }).format(price);
  };

  const indianStockNames: Record<string, string> = {
    "RELIANCE:NSE": "Reliance Industries Ltd.",
    "TCS:NSE": "Tata Consultancy Services Ltd.",
    "INFY:NSE": "Infosys Ltd.",
    "HDFCBANK:NSE": "HDFC Bank Limited",
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-400 hover:text-white mb-8"
        >
          ← Back to Dashboard
        </button>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold">
              Stock Market
            </h1>

            <p className="text-gray-400 mt-2">
              Explore Indian and US stock market prices.
            </p>
          </div>

          <button
            onClick={() => setRefreshCount((count) => count + 1)}
            disabled={loading || refreshing}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-5 py-3 rounded-lg font-semibold"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh Prices"}
          </button>
        </div>

        <div className="flex gap-3 mb-8">
          <button
            onClick={() => setMarket("US")}
            className={`px-6 py-3 rounded-lg font-semibold ${
              market === "US" ? "bg-blue-600" : "bg-gray-800"
            }`}
          >
            🇺🇸 US Market
          </button>

          <button
            onClick={() => setMarket("INDIA")}
            className={`px-6 py-3 rounded-lg font-semibold ${
              market === "INDIA" ? "bg-blue-600" : "bg-gray-800"
            }`}
          >
            🇮🇳 Indian Market
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-5 text-sm text-gray-400">
          <span>Last refreshed:</span>

          <span className="text-green-400 font-semibold">
            {lastRefreshed || "Not refreshed yet"}
          </span>

          <span>•</span>

          <span>Automatic refresh every 60 seconds</span>
        </div>

        {loading && (
          <p className="text-gray-400 mb-5">
            Loading stock prices...
          </p>
        )}

        {refreshing && (
          <p className="text-blue-400 mb-4">
            Updating prices. Your previous prices will remain visible.
          </p>
        )}

        {error && (
          <p className="text-red-400 mb-4">
            {error} Previous prices have been kept if available.
          </p>
        )}

        {!loading && (
          <>
            {market === "INDIA" && (
              <p className="text-sm text-gray-400 mb-5">
                Some Indian stock prices may be restricted by your current API plan.
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {stocks.map((stock) => (
                <div
                  key={stock.symbol}
                  className="bg-gray-800 border border-gray-700 rounded-xl p-6"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-bold">
                        {stock.symbol}
                      </h2>

                      <p className="text-gray-400 text-sm mt-1">
                        {stock.name ||
                          (market === "INDIA"
                            ? indianStockNames[stock.symbol]
                            : stock.exchange) ||
                          "Stock"}
                      </p>
                    </div>

                    <span className="text-xs text-gray-400">
                      {stock.exchange || market}
                    </span>
                  </div>

                  {stock.price !== undefined &&
                  Number.isFinite(stock.price) ? (
                    <>
                      <p className="text-3xl font-bold mt-5">
                        {formatPrice(stock.price, stock.currency)}
                      </p>

                      <p className={`mt-2 text-sm font-semibold ${
                        (stock.change || 0) >= 0
                          ? "text-green-400"
                          : "text-red-400"
                      }`}>
                        {(stock.change || 0) >= 0 ? "+" : ""}
                        {stock.change?.toFixed(2)} (
                        {stock.percentChange?.toFixed(2)}%)
                      </p>

                      <p className="text-xs text-gray-500 mt-4">
                        Last update: {stock.timestamp || "Unavailable"}
                      </p>

                      {stock.stale && (
                        <p className="text-yellow-400 text-xs mt-2">
                          Showing previously fetched price. Latest refresh failed.
                        </p>
                      )}
                    </>
                  ) : stock.error ? (
                    <div className="mt-5">
                      <p className="text-gray-300 font-semibold">
                        Price unavailable
                      </p>

                      <p className="text-yellow-400 text-sm mt-2">
                        Not included in your current API plan.
                      </p>
                    </div>
                  ) : (
                    <p className="text-gray-400 mt-5">
                      Price unavailable
                    </p>
                  )}
                </div>
              ))}

            </div>
          </>
        )}

      </div>
    </div>
  );
}
