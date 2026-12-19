
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { sellStock } from "@/lib/trading";

interface Holding {
  id: string;
  symbol: string;
  quantity: number;
  averagePrice: number;
}

const MAX_SELL_PRICE = 10_000_000;

export default function SellStockPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loadingHoldings, setLoadingHoldings] = useState(true);

  const [symbol, setSymbol] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Check logged-in user
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/login");
        setCheckingAuth(false);
        return;
      }

      setUserId(user.uid);
      setCheckingAuth(false);
    });

    return () => unsubscribe();
  }, [router]);

  // Listen to the logged-in user's holdings
  useEffect(() => {
    if (!userId) return;

    setLoadingHoldings(true);
    setError("");

    const holdingsRef = collection(
      db,
      "users",
      userId,
      "holdings"
    );

    const unsubscribe = onSnapshot(
      holdingsRef,
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as Holding[];

        setHoldings(data);
        setLoadingHoldings(false);

        // Automatically select the first available holding
        if (data.length > 0) {
          setSymbol((currentSymbol) => {
            const stillExists = data.some(
              (holding) => holding.symbol === currentSymbol
            );

            return stillExists
              ? currentSymbol
              : data[0].symbol;
          });
        } else {
          setSymbol("");
        }
      },
      (firebaseError) => {
        console.error("Holdings loading error:", firebaseError);
        setError(
          `Unable to load holdings: ${firebaseError.message}`
        );
        setLoadingHoldings(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  const selectedHolding = holdings.find(
    (holding) => holding.symbol === symbol
  );

  const totalAmount = Number(quantity) * Number(price);

  // Handle stock selling
  const handleSell = async (e: React.FormEvent) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!symbol || !quantity.trim() || !price.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    const sellQuantity = Number(quantity);
    const sellPrice = Number(price);

    if (
      !Number.isSafeInteger(sellQuantity) ||
      sellQuantity <= 0
    ) {
      setError("Please enter a valid whole-number quantity.");
      return;
    }

    if (
      !Number.isFinite(sellPrice) ||
      sellPrice <= 0 ||
      sellPrice > MAX_SELL_PRICE
    ) {
      setError(
        "Selling price must be greater than zero and cannot exceed ₹1 crore per share."
      );
      return;
    }

    if (!selectedHolding) {
      setError("Please select a stock from your holdings.");
      return;
    }

    if (sellQuantity > selectedHolding.quantity) {
      setError("You cannot sell more shares than you own.");
      return;
    }

    const estimatedAmount = sellQuantity * sellPrice;

    if (!Number.isFinite(estimatedAmount)) {
      setError("Invalid transaction amount.");
      return;
    }

    try {
      setLoading(true);

      const result = await sellStock(
        userId,
        symbol,
        sellQuantity,
        sellPrice
      );

      setMessage(result.message);
      setQuantity("1");
      setPrice("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        Checking authentication...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-xl mx-auto">
        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-400 hover:text-white mb-8"
        >
          ← Back to Dashboard
        </button>

        <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-2">
            Sell Stock
          </h1>

          <p className="text-gray-400 text-sm mb-6">
            Sell shares from your virtual portfolio.
          </p>

          {loadingHoldings ? (
            <div className="bg-gray-900 rounded-lg p-5 text-center">
              <p className="text-gray-300">
                Loading your holdings...
              </p>
            </div>
          ) : holdings.length === 0 ? (
            <div className="bg-gray-900 rounded-lg p-5 text-center">
              {error ? (
                <p className="text-red-400 text-sm">
                  {error}
                </p>
              ) : (
                <p className="text-gray-300">
                  You don&apos;t own any stocks yet.
                </p>
              )}

              <button
                onClick={() => router.push("/dashboard/holdings")}
                className="text-blue-400 mt-3 hover:underline"
              >
                View My Portfolio
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <label className="block text-sm mb-2">
                  Your Holdings
                </label>

                <div className="space-y-2">
                  {holdings.map((holding) => (
                    <button
                      key={holding.id}
                      type="button"
                      onClick={() => {
                        setSymbol(holding.symbol);
                        setError("");
                        setMessage("");
                      }}
                      className={`w-full flex justify-between items-center p-3 rounded-lg border ${
                        symbol === holding.symbol
                          ? "border-blue-500 bg-blue-500/10"
                          : "border-gray-700 bg-gray-900"
                      }`}
                    >
                      <span className="font-semibold">
                        {holding.symbol}
                      </span>

                      <span className="text-gray-400 text-sm">
                        {holding.quantity} shares
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSell} className="space-y-5">
                <div>
                  <label className="block text-sm mb-2">
                    Stock Symbol
                  </label>

                  <input
                    type="text"
                    value={symbol}
                    readOnly
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 outline-none"
                  />
                </div>

                {selectedHolding && (
                  <p className="text-sm text-gray-400">
                    Available shares: {selectedHolding.quantity}
                  </p>
                )}

                <div>
                  <label className="block text-sm mb-2">
                    Quantity to Sell
                  </label>

                  <input
                    type="number"
                    min="1"
                    max={selectedHolding?.quantity || undefined}
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm mb-2">
                    Simulated Selling Price per Share (₹)
                  </label>

                  <input
                    type="number"
                    min="0.01"
                    max={MAX_SELL_PRICE}
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Enter a sample price"
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 outline-none focus:border-blue-500"
                  />

                  <p className="text-xs text-gray-500 mt-2">
                    Maximum allowed: ₹1,00,00,000 per share.
                  </p>
                </div>

                <div className="bg-gray-900 rounded-lg p-4">
                  <p className="text-gray-400 text-sm">
                    Estimated Selling Amount
                  </p>

                  <p className="text-2xl font-bold text-green-400 mt-1">
                    ₹
                    {Number.isFinite(totalAmount)
                      ? totalAmount.toLocaleString("en-IN")
                      : "0"}
                  </p>

                  <p className="text-xs text-gray-500 mt-2">
                    Educational simulation only. This is not a live market price.
                  </p>
                </div>

                {error && (
                  <p className="text-red-400 text-sm">
                    {error}
                  </p>
                )}

                {message && (
                  <p className="text-green-400 text-sm">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !selectedHolding}
                  className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg p-3 font-semibold transition"
                >
                  {loading ? "Processing..." : "Sell Stock"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
