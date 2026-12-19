
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Activity,
  TrendingUp,
  RefreshCw,
  Wallet,
  ShoppingCart,
  TrendingDown,
  History,
} from "lucide-react";

import { onAuthStateChanged } from "firebase/auth";
import {
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type PricePoint = {
  time: number;
  price: number;
};

type Strategy =
  | "RSI_OVERBOUGHT"
  | "RSI_OVERSOLD"
  | "PRICE_ABOVE_SMA"
  | "PRICE_BELOW_SMA";

type PaperTrade = {
  id: number;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  brokerage: number;
  total: number;
  profitLoss: number;
  date: string;
};

type PaperPosition = {
  quantity: number;
  averagePrice: number;
};

const STARTING_BALANCE = 100000;
const BROKERAGE_RATE = 0.001;
const STORAGE_KEY = "tradepro-paper-trading-v1";

const STRATEGIES: {
  value: Strategy;
  label: string;
  description: string;
}[] = [
  {
    value: "RSI_OVERBOUGHT",
    label: "RSI above 70",
    description: "Sell signal when RSI moves above 70.",
  },
  {
    value: "RSI_OVERSOLD",
    label: "RSI below 30",
    description: "Buy signal when RSI moves below 30.",
  },
  {
    value: "PRICE_ABOVE_SMA",
    label: "Price crosses above SMA 20",
    description: "Buy signal when price crosses above its 20-period average.",
  },
  {
    value: "PRICE_BELOW_SMA",
    label: "Price crosses below SMA 20",
    description: "Sell signal when price crosses below its 20-period average.",
  },
];

function createInitialPrices(): PricePoint[] {
  let price = 100;

  return Array.from({ length: 60 }, (_, index) => {
    price = Math.max(10, price + (Math.random() - 0.48) * 3);

    return {
      time: index + 1,
      price: Number(price.toFixed(2)),
    };
  });
}

function calculateSMA(data: PricePoint[], period: number) {
  return data.map((_, index) => {
    if (index < period - 1) return null;

    const values = data
      .slice(index - period + 1, index + 1)
      .map((item) => item.price);

    return values.reduce((sum, value) => sum + value, 0) / period;
  });
}

function calculateBollinger(data: PricePoint[]) {
  const middle = calculateSMA(data, 20);

  const upper = data.map((_, index) => {
    if (index < 19 || middle[index] === null) return null;

    const values = data
      .slice(index - 19, index + 1)
      .map((item) => item.price);

    const average = middle[index]!;
    const variance =
      values.reduce((sum, value) => sum + (value - average) ** 2, 0) /
      values.length;

    return average + 2 * Math.sqrt(variance);
  });

  const lower = data.map((_, index) => {
    if (index < 19 || middle[index] === null) return null;

    const values = data
      .slice(index - 19, index + 1)
      .map((item) => item.price);

    const average = middle[index]!;
    const variance =
      values.reduce((sum, value) => sum + (value - average) ** 2, 0) /
      values.length;

    return average - 2 * Math.sqrt(variance);
  });

  return { middle, upper, lower };
}

function calculateRSI(data: PricePoint[], period = 14) {
  return data.map((_, index) => {
    if (index < period) return null;

    let gains = 0;
    let losses = 0;

    for (let i = index - period + 1; i <= index; i++) {
      const change = data[i].price - data[i - 1].price;

      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }

    const averageGain = gains / period;
    const averageLoss = losses / period;

    if (averageLoss === 0) {
      return averageGain === 0 ? 50 : 100;
    }

    const rs = averageGain / averageLoss;
    return 100 - 100 / (1 + rs);
  });
}

export default function IndicatorsPage() {
  const router = useRouter();

  const [data, setData] = useState<PricePoint[]>([]);
  const [strategy, setStrategy] = useState<Strategy>("RSI_OVERSOLD");

  const [showSMA20, setShowSMA20] = useState(true);
  const [showSMA50, setShowSMA50] = useState(true);
  const [showBollinger, setShowBollinger] = useState(true);

  const [lastUpdated, setLastUpdated] = useState("");

  // Paper trading account state
  const [cash, setCash] = useState(STARTING_BALANCE);
  const [position, setPosition] = useState<PaperPosition>({
    quantity: 0,
    averagePrice: 0,
  });
  const [trades, setTrades] = useState<PaperTrade[]>([]);
  const [quantity, setQuantity] = useState("1");
  const [paperReady, setPaperReady] = useState(false);
  const [tradeMessage, setTradeMessage] = useState("");

  // Firebase synchronization state
  const [syncStatus, setSyncStatus] = useState("Connecting to account...");
  const [userId, setUserId] = useState<string | null>(null);
  const initializingRef = useRef(false);

  // Connect paper trading to the logged-in user's Firestore account
  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeSnapshot?.();
      unsubscribeSnapshot = undefined;

      setPaperReady(false);
      initializingRef.current = false;

      if (!user) {
        setUserId(null);
        setSyncStatus("Please log in to sync paper trading.");
        return;
      }

      setUserId(user.uid);
      setSyncStatus("Syncing your paper-trading account...");

      const accountRef = doc(
        db,
        "users",
        user.uid,
        "paperTrading",
        "summary"
      );

      unsubscribeSnapshot = onSnapshot(
        accountRef,
        async (snapshot) => {
          if (snapshot.exists()) {
            const saved = snapshot.data();

            if (
              typeof saved.cash === "number" &&
              typeof saved.position?.quantity === "number" &&
              typeof saved.position?.averagePrice === "number" &&
              Array.isArray(saved.trades)
            ) {
              setCash(saved.cash);
              setPosition(saved.position);
              setTrades(saved.trades);
              setPaperReady(true);
              setSyncStatus("Your account is synced with Firebase.");
            } else {
              setSyncStatus("Saved account data is invalid.");
            }

            return;
          }

          // Initialize account and migrate old browser data if available
          if (initializingRef.current) return;
          initializingRef.current = true;

          try {
            let initialAccount = {
              cash: STARTING_BALANCE,
              position: { quantity: 0, averagePrice: 0 },
              trades: [] as PaperTrade[],
            };

            const localSaved = localStorage.getItem(STORAGE_KEY);

            if (localSaved) {
              try {
                const parsed = JSON.parse(localSaved);

                if (
                  typeof parsed.cash === "number" &&
                  typeof parsed.position?.quantity === "number" &&
                  typeof parsed.position?.averagePrice === "number" &&
                  Array.isArray(parsed.trades)
                ) {
                  initialAccount = {
                    cash: parsed.cash,
                    position: parsed.position,
                    trades: parsed.trades,
                  };
                }
              } catch {
                console.error("Could not migrate old paper-trading data.");
              }
            }

            await setDoc(accountRef, {
              ...initialAccount,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            console.error("Could not initialize paper trading:", error);
            initializingRef.current = false;
            setSyncStatus("Could not connect. Please refresh and try again.");
          }
        },
        (error) => {
          console.error("Paper-trading sync error:", error);
          setSyncStatus(
            "Firebase sync failed. Check your connection and rules."
          );
        }
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSnapshot?.();
    };
  }, []);

  // Simulated market data
  useEffect(() => {
    setData(createInitialPrices());
    setLastUpdated(new Date().toLocaleTimeString());

    const interval = setInterval(() => {
      setData((previous) => {
        if (previous.length === 0) return createInitialPrices();

        const last = previous[previous.length - 1];
        const nextPrice = Math.max(
          10,
          last.price + (Math.random() - 0.48) * 3
        );

        return [
          ...previous.slice(-79),
          {
            time: last.time + 1,
            price: Number(nextPrice.toFixed(2)),
          },
        ];
      });

      setLastUpdated(new Date().toLocaleTimeString());
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const sma20 = useMemo(() => calculateSMA(data, 20), [data]);
  const sma50 = useMemo(() => calculateSMA(data, 50), [data]);
  const bollinger = useMemo(() => calculateBollinger(data), [data]);
  const rsi = useMemo(() => calculateRSI(data), [data]);

  const latestPrice = data[data.length - 1]?.price ?? 0;
  const latestSMA20 = sma20[sma20.length - 1];
  const latestSMA50 = sma50[sma50.length - 1];
  const latestRSI = rsi[rsi.length - 1];

  const strategyResult = useMemo(() => {
    if (data.length < 2) {
      return { signal: "WAIT", reason: "Waiting for market data." };
    }

    const currentIndex = data.length - 1;
    const previousIndex = currentIndex - 1;

    switch (strategy) {
      case "RSI_OVERBOUGHT":
        if (rsi[currentIndex] !== null && rsi[currentIndex]! > 70) {
          return {
            signal: "SELL",
            reason: "RSI is above 70, indicating an overbought condition.",
          };
        }
        break;

      case "RSI_OVERSOLD":
        if (rsi[currentIndex] !== null && rsi[currentIndex]! < 30) {
          return {
            signal: "BUY",
            reason: "RSI is below 30, indicating an oversold condition.",
          };
        }
        break;

      case "PRICE_ABOVE_SMA":
        if (
          sma20[currentIndex] !== null &&
          sma20[previousIndex] !== null &&
          data[currentIndex].price > sma20[currentIndex]! &&
          data[previousIndex].price <= sma20[previousIndex]!
        ) {
          return {
            signal: "BUY",
            reason: "Price crossed above the 20-period moving average.",
          };
        }
        break;

      case "PRICE_BELOW_SMA":
        if (
          sma20[currentIndex] !== null &&
          sma20[previousIndex] !== null &&
          data[currentIndex].price < sma20[currentIndex]! &&
          data[previousIndex].price >= sma20[previousIndex]!
        ) {
          return {
            signal: "SELL",
            reason: "Price crossed below the 20-period moving average.",
          };
        }
        break;
    }

    return {
      signal: "HOLD",
      reason: "The selected strategy condition has not been triggered.",
    };
  }, [data, strategy, rsi, sma20]);

  // Paper trading calculations
  const marketValue = position.quantity * latestPrice;
  const investedValue = position.quantity * position.averagePrice;
  const unrealizedPL = marketValue - investedValue;

  const realizedPL = trades.reduce(
    (total, trade) => total + trade.profitLoss,
    0
  );

  const totalPL = realizedPL + unrealizedPL;
  const totalAccountValue = cash + marketValue;

  // Execute and save a paper trade to Firebase
  const executeTrade = async (side: "BUY" | "SELL") => {
    setTradeMessage("");

    if (!userId) {
      setTradeMessage("Please log in before placing a paper trade.");
      return;
    }

    const tradeQuantity = Number(quantity);

    if (!Number.isSafeInteger(tradeQuantity) || tradeQuantity <= 0) {
      setTradeMessage("Enter a valid positive whole-number quantity.");
      return;
    }

    if (!latestPrice || !Number.isFinite(latestPrice)) {
      setTradeMessage("Market price is not ready yet.");
      return;
    }

    const tradeValue = latestPrice * tradeQuantity;
    const brokerage = Number((tradeValue * BROKERAGE_RATE).toFixed(2));

    const accountRef = doc(
      db,
      "users",
      userId,
      "paperTrading",
      "summary"
    );

    try {
      const account = {
        cash,
        position,
        trades,
      };

      let newCash = account.cash;
      let newPosition = { ...account.position };
      let newTrades = [...account.trades];
      let successMessage = "";

      if (side === "BUY") {
        const totalCost = Number((tradeValue + brokerage).toFixed(2));

        if (totalCost > account.cash) {
          setTradeMessage("Insufficient virtual cash for this purchase.");
          return;
        }

        const newQuantity = account.position.quantity + tradeQuantity;
        const currentInvestedValue =
          account.position.quantity * account.position.averagePrice;

        const newAveragePrice =
          (currentInvestedValue + totalCost) / newQuantity;

        newCash = Number((account.cash - totalCost).toFixed(2));
        newPosition = {
          quantity: newQuantity,
          averagePrice: newAveragePrice,
        };

        newTrades = [
          {
            id: Date.now(),
            side: "BUY",
            quantity: tradeQuantity,
            price: latestPrice,
            brokerage,
            total: totalCost,
            profitLoss: 0,
            date: new Date().toLocaleString(),
          },
          ...account.trades,
        ];

        successMessage =
          `Successfully bought ${tradeQuantity} shares at ₹${latestPrice.toFixed(2)}.`;
      } else {
        if (tradeQuantity > account.position.quantity) {
          setTradeMessage("You cannot sell more shares than you own.");
          return;
        }

        const netProceeds = Number((tradeValue - brokerage).toFixed(2));
        const allocatedCost =
          account.position.averagePrice * tradeQuantity;

        const tradeProfitLoss = Number(
          (netProceeds - allocatedCost).toFixed(2)
        );

        const remaining = account.position.quantity - tradeQuantity;

        newCash = Number((account.cash + netProceeds).toFixed(2));
        newPosition = {
          quantity: remaining,
          averagePrice:
            remaining === 0 ? 0 : account.position.averagePrice,
        };

        newTrades = [
          {
            id: Date.now(),
            side: "SELL",
            quantity: tradeQuantity,
            price: latestPrice,
            brokerage,
            total: netProceeds,
            profitLoss: tradeProfitLoss,
            date: new Date().toLocaleString(),
          },
          ...account.trades,
        ];

        successMessage =
          `Successfully sold ${tradeQuantity} shares. Realized P/L: ₹${tradeProfitLoss.toFixed(2)}.`;
      }

      await setDoc(accountRef, {
        cash: newCash,
        position: newPosition,
        trades: newTrades,
        updatedAt: serverTimestamp(),
      });

      setCash(newCash);
      setPosition(newPosition);
      setTrades(newTrades);
      setTradeMessage(successMessage);
      setSyncStatus("Your account is synced with Firebase.");
    } catch (error) {
      console.error("Paper trade save failed:", error);
      setTradeMessage("Trade could not be saved. Please try again.");
    }
  };

  const executeStrategySignal = () => {
    if (strategyResult.signal !== "BUY" && strategyResult.signal !== "SELL") {
      setTradeMessage("No BUY or SELL signal is available to execute.");
      return;
    }

    executeTrade(strategyResult.signal);
  };

  // Reset the Firebase paper-trading account
  const resetPaperTrading = async () => {
    const confirmed = window.confirm(
      "Reset paper trading? This will erase your simulated trades and restore ₹1,00,000."
    );

    if (!confirmed) return;

    if (!userId) {
      setTradeMessage("Please log in before resetting your account.");
      return;
    }

    try {
      const accountRef = doc(
        db,
        "users",
        userId,
        "paperTrading",
        "summary"
      );

      await setDoc(accountRef, {
        cash: STARTING_BALANCE,
        position: { quantity: 0, averagePrice: 0 },
        trades: [],
        updatedAt: serverTimestamp(),
      });

      setCash(STARTING_BALANCE);
      setPosition({ quantity: 0, averagePrice: 0 });
      setTrades([]);
      setQuantity("1");
      setTradeMessage("Paper trading account has been reset.");
    } catch (error) {
      console.error("Paper trading reset failed:", error);
      setTradeMessage("Could not reset your account. Please try again.");
    }
  };

  // Chart calculations
  const chartWidth = 900;
  const chartHeight = 320;
  const left = 65;
  const right = 25;
  const top = 25;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - 35;

  const chartValues = [
    ...data.map((item) => item.price),
    ...sma20.filter((value): value is number => value !== null),
    ...sma50.filter((value): value is number => value !== null),
    ...bollinger.upper.filter((value): value is number => value !== null),
    ...bollinger.lower.filter((value): value is number => value !== null),
  ];

  const minValue = chartValues.length
    ? Math.min(...chartValues) * 0.98
    : 0;

  const maxValue = chartValues.length
    ? Math.max(...chartValues) * 1.02
    : 100;

  const range = Math.max(maxValue - minValue, 1);

  const x = (index: number) =>
    left + (index / Math.max(data.length - 1, 1)) * plotWidth;

  const y = (value: number) =>
    top + ((maxValue - value) / range) * plotHeight;

  const makeLine = (values: (number | null)[]) =>
    values
      .map((value, index) =>
        value === null ? null : `${x(index)},${y(value)}`
      )
      .filter(Boolean)
      .join(" ");

  const selectedStrategy = STRATEGIES.find(
    (item) => item.value === strategy
  );

  return (
    <main className="min-h-screen bg-[#080d19] text-white px-4 py-6 md:px-8">
      <div className="max-w-7xl mx-auto space-y-7">
        <header>
          <button
            onClick={() => router.push("/dashboard")}
            className="flex items-center gap-2 text-gray-400 hover:text-white mb-4"
          >
            <ArrowLeft size={18} />
            Back to Dashboard
          </button>

          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">
                Custom Trading Indicators
              </h1>
              <p className="text-gray-400 mt-2">
                Explore technical indicators and simulated trading strategies.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live simulation
            </div>
          </div>
        </header>

        {/* Indicator summary */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Simulated Price", value: `₹${latestPrice.toFixed(2)}` },
            {
              label: "SMA 20",
              value:
                latestSMA20 == null
                  ? "Calculating..."
                  : `₹${latestSMA20.toFixed(2)}`,
            },
            {
              label: "SMA 50",
              value:
                latestSMA50 == null
                  ? "Calculating..."
                  : `₹${latestSMA50.toFixed(2)}`,
            },
            {
              label: "RSI (14)",
              value:
                latestRSI == null ? "Calculating..." : latestRSI.toFixed(2),
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-800 bg-[#111827] p-5"
            >
              <p className="text-sm text-gray-400">{item.label}</p>
              <h2 className="text-2xl font-bold mt-2">{item.value}</h2>
            </div>
          ))}
        </section>

        {/* Indicator chart */}
        <section className="rounded-2xl border border-gray-800 bg-[#111827] p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                Technical Indicator Chart
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                Price, moving averages and Bollinger Bands.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <RefreshCw size={14} />
              Updated: {lastUpdated || "Loading..."}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showSMA20}
                onChange={(e) => setShowSMA20(e.target.checked)}
              />
              <span className="text-blue-400">SMA 20</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showSMA50}
                onChange={(e) => setShowSMA50(e.target.checked)}
              />
              <span className="text-yellow-400">SMA 50</span>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showBollinger}
                onChange={(e) => setShowBollinger(e.target.checked)}
              />
              <span className="text-purple-400">Bollinger Bands</span>
            </label>
          </div>

          <div className="w-full overflow-x-auto">
            {data.length > 1 ? (
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full min-w-[600px]"
                role="img"
                aria-label="Simulated price chart with technical indicators"
              >
                {Array.from({ length: 5 }, (_, index) => {
                  const value = minValue + (range / 4) * index;
                  const position = y(value);

                  return (
                    <g key={index}>
                      <line
                        x1={left}
                        y1={position}
                        x2={chartWidth - right}
                        y2={position}
                        stroke="#263244"
                        strokeDasharray="4 5"
                      />
                      <text
                        x={left - 10}
                        y={position + 4}
                        fill="#94a3b8"
                        fontSize="12"
                        textAnchor="end"
                      >
                        {value.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {showBollinger && (
                  <>
                    <polyline
                      points={makeLine(bollinger.upper)}
                      fill="none"
                      stroke="#a78bfa"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <polyline
                      points={makeLine(bollinger.middle)}
                      fill="none"
                      stroke="#c4b5fd"
                      strokeWidth="1.5"
                    />
                    <polyline
                      points={makeLine(bollinger.lower)}
                      fill="none"
                      stroke="#a78bfa"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                  </>
                )}

                <polyline
                  points={makeLine(data.map((item) => item.price))}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {showSMA20 && (
                  <polyline
                    points={makeLine(sma20)}
                    fill="none"
                    stroke="#60a5fa"
                    strokeWidth="2"
                  />
                )}

                {showSMA50 && (
                  <polyline
                    points={makeLine(sma50)}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2"
                  />
                )}

                {data.map((point, index) => {
                  if (
                    index % Math.max(1, Math.floor(data.length / 8)) !== 0 &&
                    index !== data.length - 1
                  )
                    return null;

                  return (
                    <text
                      key={point.time}
                      x={x(index)}
                      y={chartHeight - 10}
                      fill="#94a3b8"
                      fontSize="11"
                      textAnchor="middle"
                    >
                      T{point.time}
                    </text>
                  );
                })}
              </svg>
            ) : (
              <div className="h-80 flex items-center justify-center text-gray-400">
                Preparing chart...
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-5 justify-center text-xs text-gray-400">
            <span className="text-emerald-400">● Price</span>
            <span className="text-blue-400">● SMA 20</span>
            <span className="text-yellow-400">● SMA 50</span>
            <span className="text-purple-400">● Bollinger Bands</span>
          </div>
        </section>

        {/* RSI */}
        <section className="rounded-2xl border border-gray-800 bg-[#111827] p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Activity className="text-indigo-400" />
            <h2 className="text-xl font-semibold">
              Relative Strength Index (RSI)
            </h2>
          </div>

          <p className="text-sm text-gray-400">
            RSI measures recent price momentum on a scale from 0 to 100.
          </p>

          <div className="flex flex-wrap gap-4 text-sm">
            <span className="text-red-400">Above 70: Overbought</span>
            <span className="text-emerald-400">Below 30: Oversold</span>
            <span className="text-gray-400">Around 50: Neutral</span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 900 190"
              className="w-full min-w-[600px]"
              role="img"
              aria-label="Relative Strength Index chart"
            >
              {[30, 50, 70].map((value) => {
                const position = 15 + ((100 - value) / 100) * 140;

                return (
                  <g key={value}>
                    <line
                      x1="65"
                      y1={position}
                      x2="875"
                      y2={position}
                      stroke="#475569"
                      strokeDasharray="5 5"
                    />
                    <text
                      x="50"
                      y={position + 4}
                      fill="#94a3b8"
                      fontSize="12"
                      textAnchor="end"
                    >
                      {value}
                    </text>
                  </g>
                );
              })}

              <polyline
                points={rsi
                  .map((value, index) =>
                    value === null
                      ? null
                      : `${65 + (index / Math.max(data.length - 1, 1)) * 810},${15 + ((100 - value) / 100) * 140}`
                  )
                  .filter(Boolean)
                  .join(" ")}
                fill="none"
                stroke="#c084fc"
                strokeWidth="2.5"
              />
            </svg>
          </div>

          <div className="rounded-xl bg-[#080d19] border border-gray-800 p-4">
            <p className="text-sm text-gray-400">Current RSI status</p>
            <p className="text-xl font-bold mt-1">
              {latestRSI == null
                ? "Calculating..."
                : latestRSI > 70
                  ? "Overbought"
                  : latestRSI < 30
                    ? "Oversold"
                    : "Neutral"}
            </p>
          </div>
        </section>

        {/* Strategy */}
        <section className="rounded-2xl border border-gray-800 bg-[#111827] p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-emerald-400" />
            <h2 className="text-xl font-semibold">Custom Trading Strategy</h2>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-gray-400">
              Select a strategy rule
            </label>

            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as Strategy)}
              className="w-full md:w-auto bg-[#080d19] border border-gray-700 rounded-lg px-4 py-3 text-sm outline-none"
            >
              {STRATEGIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <p className="text-xs text-gray-500">
              {selectedStrategy?.description}
            </p>
          </div>

          <div className="rounded-xl border border-gray-700 bg-[#080d19] p-5">
            <p className="text-sm text-gray-400">
              Current simulated strategy signal
            </p>

            <p
              className={`text-3xl font-bold mt-2 ${
                strategyResult.signal === "BUY"
                  ? "text-emerald-400"
                  : strategyResult.signal === "SELL"
                    ? "text-red-400"
                    : "text-yellow-400"
              }`}
            >
              {strategyResult.signal}
            </p>

            <p className="text-sm text-gray-300 mt-2">
              {strategyResult.reason}
            </p>
          </div>
        </section>

        {/* PAPER TRADING SIMULATOR */}
        <section className="rounded-2xl border border-blue-500/30 bg-[#111827] p-5 md:p-6 space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Wallet className="text-blue-400" />
                <h2 className="text-2xl font-bold">
                  Paper Trading Simulator
                </h2>
              </div>
              <p className="text-sm text-gray-400 mt-2">
                Execute your strategy using virtual money. This account is
                separate from your main portfolio.
              </p>
            </div>

            <span className="rounded-full bg-blue-500/10 border border-blue-500/30 px-3 py-1 text-xs text-blue-400">
              VIRTUAL ACCOUNT
            </span>
          </div>

          {/* Account metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Available Cash", value: cash },
              { label: "Position Market Value", value: marketValue },
              { label: "Realized P/L", value: realizedPL },
              { label: "Unrealized P/L", value: unrealizedPL },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-gray-800 bg-[#080d19] p-4"
              >
                <p className="text-xs text-gray-400">{item.label}</p>
                <p
                  className={`text-xl font-bold mt-2 ${
                    item.label.includes("P/L")
                      ? item.value >= 0
                        ? "text-emerald-400"
                        : "text-red-400"
                      : "text-white"
                  }`}
                >
                  ₹{item.value.toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#080d19] border border-gray-800 p-5">
              <p className="text-sm text-gray-400">Total Account Value</p>
              <p className="text-3xl font-bold mt-2">
                ₹{totalAccountValue.toFixed(2)}
              </p>
              <p
                className={`text-sm mt-2 ${
                  totalPL >= 0 ? "text-emerald-400" : "text-red-400"
                }`}
              >
                Total P/L: {totalPL >= 0 ? "+" : ""}₹{totalPL.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl bg-[#080d19] border border-gray-800 p-5">
              <p className="text-sm text-gray-400">
                Open Simulated Position
              </p>
              <p className="text-2xl font-bold mt-2">
                {position.quantity} shares
              </p>
              <p className="text-sm text-gray-400 mt-2">
                Average entry: ₹{position.averagePrice.toFixed(2)}
              </p>
              <p className="text-sm text-gray-400">
                Current price: ₹{latestPrice.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Trade controls */}
          <div className="rounded-xl border border-gray-800 bg-[#080d19] p-5 space-y-4">
            <h3 className="text-lg font-semibold">Execute Paper Trade</h3>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Quantity (shares)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full md:w-64 rounded-lg border border-gray-700 bg-[#111827] px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>

            <div className="text-sm text-gray-400 space-y-1">
              <p>Current simulated price: ₹{latestPrice.toFixed(2)}</p>
              <p>
                Estimated trade value: ₹
                {(latestPrice * Math.max(0, Number(quantity) || 0)).toFixed(2)}
              </p>
              <p>Brokerage: 0.1% of trade value</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => executeTrade("BUY")}
                disabled={!paperReady || !userId || latestPrice <= 0}
                className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 font-semibold hover:bg-emerald-500 disabled:opacity-50"
              >
                <ShoppingCart size={18} />
                Execute BUY
              </button>

              <button
                onClick={() => executeTrade("SELL")}
                disabled={
                  !paperReady ||
                  !userId ||
                  latestPrice <= 0 ||
                  position.quantity === 0
                }
                className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 font-semibold hover:bg-red-500 disabled:opacity-50"
              >
                <TrendingDown size={18} />
                Execute SELL
              </button>
            </div>

            {tradeMessage && (
              <p className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300">
                {tradeMessage}
              </p>
            )}
          </div>

          {/* Strategy execution */}
          <div className="rounded-xl border border-gray-800 bg-[#080d19] p-5 space-y-3">
            <h3 className="font-semibold">
              Execute Selected Strategy Signal
            </h3>
            <p className="text-sm text-gray-400">
              Current signal:{" "}
              <span className="font-bold text-white">
                {strategyResult.signal}
              </span>
            </p>
            <button
              onClick={executeStrategySignal}
              disabled={
                !paperReady ||
                !userId ||
                (strategyResult.signal !== "BUY" &&
                  strategyResult.signal !== "SELL")
              }
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Execute Strategy Signal
            </button>
            <p className="text-xs text-gray-500">
              This button executes one trade using your selected quantity.
              HOLD and WAIT signals cannot be executed.
            </p>
          </div>

          {/* Trade history */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="text-blue-400" />
              <h3 className="text-lg font-semibold">
                Paper Trading History
              </h3>
            </div>

            {trades.length === 0 ? (
              <div className="rounded-xl border border-gray-800 bg-[#080d19] p-8 text-center text-gray-400">
                No paper trades yet. Execute your first BUY trade above.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-800">
                <table className="w-full min-w-[750px] text-sm">
                  <thead className="bg-[#080d19] text-gray-400">
                    <tr>
                      <th className="p-3 text-left">Type</th>
                      <th className="p-3 text-right">Quantity</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Brokerage</th>
                      <th className="p-3 text-right">Total</th>
                      <th className="p-3 text-right">Realized P/L</th>
                      <th className="p-3 text-left">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map((trade) => (
                      <tr key={trade.id} className="border-t border-gray-800">
                        <td
                          className={`p-3 font-semibold ${
                            trade.side === "BUY"
                              ? "text-emerald-400"
                              : "text-red-400"
                          }`}
                        >
                          {trade.side}
                        </td>
                        <td className="p-3 text-right">{trade.quantity}</td>
                        <td className="p-3 text-right">
                          ₹{trade.price.toFixed(2)}
                        </td>
                        <td className="p-3 text-right">
                          ₹{trade.brokerage.toFixed(2)}
                        </td>
                        <td className="p-3 text-right">
                          ₹{trade.total.toFixed(2)}
                        </td>
                        <td
                          className={`p-3 text-right ${
                            trade.profitLoss >= 0
                              ? "text-emerald-400"
                              : "text-red-400"
                          }`}
                        >
                          {trade.side === "SELL"
                            ? `₹${trade.profitLoss.toFixed(2)}`
                            : "—"}
                        </td>
                        <td className="p-3 text-gray-400">{trade.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-gray-400">
              {syncStatus}
            </p>

            <button
              onClick={resetPaperTrading}
              disabled={!paperReady || !userId}
              className="rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
            >
              Reset Paper Trading
            </button>
          </div>
        </section>

        <p className="text-xs text-gray-500 text-center">
          Educational simulation only. All prices are randomly generated, not
          live market prices or investment advice.
        </p>
      </div>
    </main>
  );
}
