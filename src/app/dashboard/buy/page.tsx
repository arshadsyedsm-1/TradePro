
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { buyStock } from "@/lib/trading";

export default function BuyStockPage() {
  const router = useRouter();

  const [userId, setUserId] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [symbol, setSymbol] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

  const totalCost = Number(quantity) * Number(price);

  const handleBuy = async (e: React.FormEvent) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!symbol.trim() || !quantity || !price) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);

      const result = await buyStock(
        userId,
        symbol,
        Number(quantity),
        Number(price)
      );

      setMessage(result.message);
      setQuantity("1");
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
            Buy Stock
          </h1>

          <p className="text-gray-400 text-sm mb-6">
            Purchase stocks using your virtual trading balance.
          </p>

          <form onSubmit={handleBuy} className="space-y-5">

            <div>
              <label className="block text-sm mb-2">
                Stock Symbol
              </label>

              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="Example: RELIANCE"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm mb-2">
                Quantity
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm mb-2">
                Simulated Price per Share (₹)
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Enter a sample price"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 outline-none focus:border-blue-500"
              />
            </div>

            <div className="bg-gray-900 rounded-lg p-4">
              <p className="text-gray-400 text-sm">
                Estimated Purchase Cost
              </p>

              <p className="text-2xl font-bold text-green-400 mt-1">
                ₹{Number.isFinite(totalCost) ? totalCost.toLocaleString("en-IN") : "0"}
              </p>

              <p className="text-xs text-gray-500 mt-2">
                Educational simulation only. Prices are manually entered, not live market prices.
              </p>
            </div>

            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}

            {message && (
              <p className="text-green-400 text-sm">{message}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg p-3 font-semibold transition"
            >
              {loading ? "Processing..." : "Buy Stock"}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}
