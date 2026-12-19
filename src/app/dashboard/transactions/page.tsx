
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

interface Transaction {
  id: string;
  type: "BUY" | "SELL";
  symbol?: string;
  quantity?: number;
  price?: number;
  totalAmount?: number;
  totalCost?: number;
  netAmount?: number;
  brokerageFee?: number;
  costBasis?: number;
  realizedProfitLoss?: number;
  profitLoss?: number;
  realizedPnL?: number;
  createdAt?: any;
}

export default function TransactionsPage() {
  const router = useRouter();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let unsubscribeTransactions: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeTransactions?.();
      unsubscribeTransactions = undefined;

      if (!user) {
        router.replace("/login");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      const transactionsRef = collection(
        db,
        "users",
        user.uid,
        "transactions"
      );

      const transactionsQuery = query(
        transactionsRef,
        orderBy("createdAt", "desc")
      );

      unsubscribeTransactions = onSnapshot(
        transactionsQuery,
        (snapshot) => {
          const data = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as Transaction[];

          setTransactions(data);
          setLoading(false);
        },
        (firebaseError) => {
          console.error("Transaction loading error:", firebaseError);
          setError(firebaseError.message || "Unable to load transactions.");
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeTransactions?.();
    };
  }, [router]);

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (timestamp: any) => {
    if (!timestamp) return "Date unavailable";

    try {
      const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

      if (Number.isNaN(date.getTime())) return "Date unavailable";

      return date.toLocaleString("en-IN");
    } catch {
      return "Date unavailable";
    }
  };

  const getTransactionTotal = (transaction: Transaction) => {
    const quantity = Number(transaction.quantity) || 0;
    const price = Number(transaction.price) || 0;
    const fee = Number(transaction.brokerageFee) || 0;

    if (transaction.type === "BUY") {
      if (Number.isFinite(transaction.totalCost)) {
        return Number(transaction.totalCost);
      }

      if (Number.isFinite(transaction.totalAmount)) {
        return Number(transaction.totalAmount);
      }

      return quantity * price + fee;
    }

    if (Number.isFinite(transaction.netAmount)) {
      return Number(transaction.netAmount);
    }

    if (Number.isFinite(transaction.totalAmount)) {
      return Number(transaction.totalAmount);
    }

    return quantity * price - fee;
  };

  const getProfitLoss = (transaction: Transaction) => {
    const value =
      transaction.realizedProfitLoss ??
      transaction.profitLoss ??
      transaction.realizedPnL;

    return typeof value === "number" && Number.isFinite(value)
      ? value
      : null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        Loading transactions...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-900 text-white p-4 md:p-6">
      <div className="max-w-7xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="text-gray-400 hover:text-white mb-8"
        >
          ← Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold mb-2">
          Transaction History
        </h1>

        <p className="text-gray-400 mb-8">
          Track your stock purchases, sales, brokerage fees and realized returns.
        </p>

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">Total Transactions</p>
            <h2 className="text-2xl font-bold mt-2">
              {transactions.length}
            </h2>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">Buy Orders</p>
            <h2 className="text-2xl font-bold text-green-400 mt-2">
              {transactions.filter((item) => item.type === "BUY").length}
            </h2>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <p className="text-gray-400 text-sm">Sell Orders</p>
            <h2 className="text-2xl font-bold text-red-400 mt-2">
              {transactions.filter((item) => item.type === "SELL").length}
            </h2>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 mb-6">
            {error}
          </div>
        )}

        {/* Transactions */}
        {transactions.length === 0 ? (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">
              No Transactions Yet
            </h2>
            <p className="text-gray-400">
              Your stock transactions will appear here.
            </p>
          </div>
        ) : (
          <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-x-auto">
            <table className="w-full text-left min-w-[1050px]">
              <thead className="bg-gray-700 text-gray-300 text-sm">
                <tr>
                  <th className="p-4">Type</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Quantity</th>
                  <th className="p-4">Price / Share</th>
                  <th className="p-4">Brokerage</th>
                  <th className="p-4">Total Amount</th>
                  <th className="p-4">Realized P/L</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>

              <tbody>
                {transactions.map((transaction) => {
                  const profitLoss = getProfitLoss(transaction);

                  return (
                    <tr
                      key={transaction.id}
                      className="border-t border-gray-700 hover:bg-gray-700/40"
                    >
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            transaction.type === "BUY"
                              ? "bg-green-500/20 text-green-400"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {transaction.type}
                        </span>
                      </td>

                      <td className="p-4 font-semibold">
                        {transaction.symbol || "Unknown"}
                      </td>

                      <td className="p-4">
                        {Number(transaction.quantity) || 0}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {formatCurrency(Number(transaction.price) || 0)}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {formatCurrency(Number(transaction.brokerageFee) || 0)}
                      </td>

                      <td className="p-4 font-semibold whitespace-nowrap">
                        {formatCurrency(getTransactionTotal(transaction))}
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        {profitLoss === null ? (
                          <span className="text-gray-500">—</span>
                        ) : (
                          <span
                            className={
                              profitLoss >= 0
                                ? "text-green-400"
                                : "text-red-400"
                            }
                          >
                            {profitLoss >= 0 ? "+" : ""}
                            {formatCurrency(profitLoss)}
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-gray-400 text-sm whitespace-nowrap">
                        {formatDate(transaction.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-xs text-gray-500 mt-5">
          Transaction records are retrieved from your personal Firestore account.
          Historical transaction records are not modified by this page.
        </p>

      </div>
    </main>
  );
}
