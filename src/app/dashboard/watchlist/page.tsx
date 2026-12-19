
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";
import {
  Star,
  Search,
  Trash2,
  ExternalLink,
  Loader2,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";

interface WatchlistStock {
  id: string;
  symbol: string;
}

export default function WatchlistPage() {
  const router = useRouter();

  const [stocks, setStocks] = useState<WatchlistStock[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribeStocks: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeStocks) {
        unsubscribeStocks();
        unsubscribeStocks = undefined;
      }

      if (!user) {
        setStocks([]);
        setLoading(false);
        router.push("/login");
        return;
      }

      setLoading(true);
      setError("");

      const watchlistRef = collection(
        db,
        "users",
        user.uid,
        "watchlist"
      );

      unsubscribeStocks = onSnapshot(
        watchlistRef,
        (snapshot) => {
          const savedStocks = snapshot.docs.map((stockDoc) => {
            const data = stockDoc.data();

            return {
              id: stockDoc.id,
              symbol: data.symbol || stockDoc.id,
            };
          });

          setStocks(savedStocks);
          setLoading(false);
        },
        (err) => {
          console.error("Watchlist error:", err);
          setError("Unable to load your Watchlist. Please try again.");
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeStocks) {
        unsubscribeStocks();
      }
    };
  }, [router]);

  const filteredStocks = useMemo(() => {
    return stocks.filter((stock) =>
      stock.symbol.toLowerCase().includes(search.toLowerCase())
    );
  }, [stocks, search]);

  const openStock = (symbol: string) => {
    router.push(`/dashboard/${encodeURIComponent(symbol)}`);
  };

  const removeStock = async (stock: WatchlistStock) => {
    const user = auth.currentUser;

    if (!user) {
      router.push("/login");
      return;
    }

    try {
      setRemoving(stock.id);

      await deleteDoc(
        doc(db, "users", user.uid, "watchlist", stock.id)
      );
    } catch (err) {
      console.error("Remove watchlist error:", err);
      setError(`Could not remove ${stock.symbol}. Please try again.`);
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1120] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Page heading */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-blue-400">
              <Star size={20} />
              <span className="text-sm font-semibold uppercase tracking-wider">
                Personal Collection
              </span>
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              My Watchlist
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Keep track of the stocks you are interested in.
            </p>
          </div>

          <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 px-5 py-4">
            <p className="text-sm text-gray-400">Saved Stocks</p>
            <p className="mt-1 text-3xl font-bold text-blue-400">
              {stocks.length}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-white/10 bg-[#111b2e] px-4 py-3">
          <Search size={19} className="text-gray-500" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your saved stocks..."
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 text-gray-400">
            <Loader2 size={32} className="animate-spin text-blue-400" />
            <p>Loading your Watchlist...</p>
          </div>
        ) : stocks.length === 0 ? (
          /* Empty state */
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#111b2e] px-6 py-16 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10">
              <Star size={30} className="text-blue-400" />
            </div>

            <h2 className="text-xl font-bold">
              Your Watchlist is Empty
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
              Visit a stock details page and select Add to Watchlist.
              Your saved stocks will appear here.
            </p>

            <button
              onClick={() => router.push("/dashboard")}
              className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold transition hover:bg-blue-500"
            >
              Explore Stocks
            </button>
          </div>
        ) : filteredStocks.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#111b2e] p-10 text-center text-gray-400">
            No stocks match your search.
          </div>
        ) : (
          /* Stock list */
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111b2e]">
            <div className="hidden grid-cols-12 gap-4 border-b border-white/10 bg-white/[0.03] px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500 md:grid">
              <div className="col-span-6">Stock</div>
              <div className="col-span-3">Status</div>
              <div className="col-span-3 text-right">Actions</div>
            </div>

            <div className="divide-y divide-white/10">
              {filteredStocks.map((stock) => (
                <div
                  key={stock.id}
                  className="flex flex-col gap-4 px-5 py-5 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-blue-400">
                      <TrendingUp size={22} />
                    </div>

                    <div>
                      <h3 className="font-bold text-white">
                        {stock.symbol}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Saved in your Watchlist
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                      <span className="mr-1">●</span>
                      Watching
                    </span>

                    <button
                      onClick={() => openStock(stock.symbol)}
                      className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                    >
                      <ExternalLink size={15} />
                      View
                    </button>

                    <button
                      onClick={() => removeStock(stock)}
                      disabled={removing === stock.id}
                      title="Remove from Watchlist"
                      className="flex items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {removing === stock.id ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-gray-500">
          Your Watchlist is synced with your account through Firebase.
        </p>
      </div>
    </div>
  );
}
