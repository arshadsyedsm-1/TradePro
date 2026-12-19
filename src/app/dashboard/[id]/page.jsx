
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Bell,
  ShoppingCart,
  User,
  Eye,
  PlusCircle,
  Menu,
  X,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  BarChart2,
  Zap,
  Activity,
  TrendingUp,
  TrendingDown,
  CandlestickChart,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";
import {
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

const fadeInUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
};

const formatPrice = (value) =>
  Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const getDataPoints = (range) => {
  switch (range) {
    case "5M":
      return 12;
    case "10M":
      return 18;
    case "15M":
      return 24;
    case "30M":
      return 30;
    case "1H":
      return 36;
    default:
      return 12;
  }
};

const generateCandles = (startingPrice, count) => {
  const candles = [];
  let previousClose = startingPrice;

  for (let i = 0; i < count; i++) {
    const open = previousClose;
    const close = open + (Math.random() - 0.48) * startingPrice * 0.002;
    const high =
      Math.max(open, close) + Math.random() * startingPrice * 0.001;
    const low =
      Math.min(open, close) - Math.random() * startingPrice * 0.001;

    candles.push({
      time: new Date(Date.now() - (count - i) * 5000),
      open,
      close,
      high,
      low,
    });

    previousClose = close;
  }

  return candles;
};

// HEADER
const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();

  return (
    <motion.header
      {...fadeInUp}
      className="sticky top-0 z-40 border-b border-white/10 bg-[#10141f]/95 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4">
        <div className="flex items-center gap-10">
          <button
            onClick={() => router.push("/")}
            className="text-2xl font-black tracking-tight text-white"
          >
            Trade<span className="text-blue-400">Pro</span>
          </button>

          <nav className="hidden items-center gap-7 md:flex">
            <button
              onClick={() => router.push("/dashboard")}
              className="flex items-center gap-2 text-sm font-semibold text-blue-400"
            >
              <Zap size={16} />
              Explore
            </button>

            <button
              onClick={() => router.push("/dashboard/holdings")}
              className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
              <BarChart2 size={16} />
              Investments
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative hidden lg:block">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              placeholder="Search markets..."
              className="w-64 rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition focus:border-blue-400/50"
            />
          </div>

          <button
            aria-label="Notifications"
            className="text-slate-400 transition hover:text-blue-400"
          >
            <Bell size={20} />
          </button>

          <button
            aria-label="Portfolio"
            onClick={() => router.push("/dashboard/holdings")}
            className="text-slate-400 transition hover:text-blue-400"
          >
            <ShoppingCart size={20} />
          </button>

          <button
            aria-label="Profile"
            onClick={() => router.push("/dashboard/profile")}
            className="text-slate-400 transition hover:text-blue-400"
          >
            <User size={20} />
          </button>

          <button
            className="text-slate-300 md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-white/10 bg-[#151b29] p-5 md:hidden"
          >
            <button
              onClick={() => {
                setIsMenuOpen(false);
                router.push("/dashboard");
              }}
              className="block py-3 text-slate-300"
            >
              Explore
            </button>

            <button
              onClick={() => {
                setIsMenuOpen(false);
                router.push("/dashboard/holdings");
              }}
              className="block py-3 text-slate-300"
            >
              My Portfolio
            </button>

            <button
              onClick={() => {
                setIsMenuOpen(false);
                router.push("/dashboard/profile");
              }}
              className="block py-3 text-slate-300"
            >
              My Profile
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

// BREADCRUMB
const Breadcrumb = ({ stock }) => (
  <div className="mb-7 flex items-center gap-2 text-sm text-slate-500">
    <a href="/" className="transition hover:text-blue-400">
      Home
    </a>
    <span>/</span>
    <a href="/dashboard" className="transition hover:text-blue-400">
      Stocks
    </a>
    <span>/</span>
    <span className="font-medium text-blue-400">{stock}</span>
  </div>
);

// CUSTOM SVG CANDLESTICK CHART
const StockChart = ({ stock }) => {
  const [timeRange, setTimeRange] = useState("5M");
  const [currentValue, setCurrentValue] = useState(425371);
  const [data, setData] = useState(() => generateCandles(425371, 36));
  const [change, setChange] = useState({
    value: 0,
    percentage: 0,
  });

  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [userId, setUserId] = useState(null);

  const stockKey = String(stock)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "_");

  // FIREBASE WATCHLIST SYNC
  useEffect(() => {
    let unsubscribeWatchlist = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeWatchlist) {
        unsubscribeWatchlist();
        unsubscribeWatchlist = null;
      }

      if (!user) {
        setUserId(null);
        setIsInWatchlist(false);
        return;
      }

      setUserId(user.uid);

      const watchlistRef = doc(
        db,
        "users",
        user.uid,
        "watchlist",
        stockKey
      );

      unsubscribeWatchlist = onSnapshot(
        watchlistRef,
        (snapshot) => {
          setIsInWatchlist(snapshot.exists());
        },
        (error) => {
          console.error("Watchlist sync error:", error);
        }
      );
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribeWatchlist) {
        unsubscribeWatchlist();
      }
    };
  }, [stockKey]);

  // ADD OR REMOVE WATCHLIST ITEM
  const handleWatchlist = async () => {
    const user = auth.currentUser;

    if (!user) {
      alert("Please log in to use your Watchlist.");
      return;
    }

    setWatchlistLoading(true);

    try {
      const watchlistRef = doc(
        db,
        "users",
        user.uid,
        "watchlist",
        stockKey
      );

      if (isInWatchlist) {
        await deleteDoc(watchlistRef);
      } else {
        await setDoc(watchlistRef, {
          symbol: String(stock).toUpperCase(),
          addedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error("Watchlist error:", error);
      alert("Unable to update your Watchlist. Please try again.");
    } finally {
      setWatchlistLoading(false);
    }
  };

  // SIMULATED PRICE UPDATES
  useEffect(() => {
    const interval = setInterval(() => {
      setData((previousData) => {
        const lastCandle = previousData[previousData.length - 1];
        const open = lastCandle.close;
        const close = open + (Math.random() - 0.48) * open * 0.001;

        const newCandle = {
          time: new Date(),
          open,
          close,
          high: Math.max(open, close) + Math.random() * open * 0.0005,
          low: Math.min(open, close) - Math.random() * open * 0.0005,
        };

        const updatedData = [...previousData, newCandle].slice(-60);

        setCurrentValue(close);

        const firstPrice = updatedData[0].open;
        const difference = close - firstPrice;

        setChange({
          value: difference,
          percentage: (difference / firstPrice) * 100,
        });

        return updatedData;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const visibleData = useMemo(
    () => data.slice(-getDataPoints(timeRange)),
    [data, timeRange]
  );

  // CHART COORDINATES
  const chart = useMemo(() => {
    const width = 1000;
    const height = 390;
    const topPadding = 25;
    const bottomPadding = 35;

    const highest = Math.max(...visibleData.map((item) => item.high));
    const lowest = Math.min(...visibleData.map((item) => item.low));
    const padding = (highest - lowest) * 0.12 || 1;

    const maxPrice = highest + padding;
    const minPrice = lowest - padding;
    const range = maxPrice - minPrice;

    const y = (price) =>
      topPadding +
      ((maxPrice - price) / range) *
        (height - topPadding - bottomPadding);

    const candleWidth = Math.max(
      5,
      Math.min(18, (width / visibleData.length) * 0.48)
    );

    const candles = visibleData.map((item, index) => {
      const x = ((index + 0.5) / visibleData.length) * width;
      const rising = item.close >= item.open;

      return {
        x,
        wickTop: y(item.high),
        wickBottom: y(item.low),
        bodyTop: y(Math.max(item.open, item.close)),
        bodyBottom: y(Math.min(item.open, item.close)),
        bodyHeight: Math.max(
          2,
          y(Math.min(item.open, item.close)) -
            y(Math.max(item.open, item.close))
        ),
        candleWidth,
        rising,
      };
    });

    return {
      width,
      height,
      candles,
      y,
      maxPrice,
      minPrice,
    };
  }, [visibleData]);

  const priceLabels = [
    chart.maxPrice,
    chart.maxPrice - (chart.maxPrice - chart.minPrice) * 0.25,
    chart.maxPrice - (chart.maxPrice - chart.minPrice) * 0.5,
    chart.maxPrice - (chart.maxPrice - chart.minPrice) * 0.75,
    chart.minPrice,
  ];

  return (
    <motion.section
      {...fadeInUp}
      className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#151b29] shadow-2xl shadow-black/20"
    >
      {/* STOCK HEADER */}
      <div className="border-b border-white/[0.07] p-6 md:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <span className="rounded-lg bg-blue-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-400">
                Equity
              </span>
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Practice market
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
              {stock}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Stock overview and price analysis
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="text-3xl font-bold tracking-tight text-white">
                ₹{formatPrice(currentValue)}
              </div>

              <div
                className={`mt-1 flex items-center gap-1 text-sm font-semibold ${
                  change.value >= 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {change.value >= 0 ? (
                  <ArrowUpRight size={17} />
                ) : (
                  <ArrowDownRight size={17} />
                )}

                {change.value > 0 ? "+" : ""}
                {formatPrice(change.value)} (
                {change.percentage.toFixed(2)}%)
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() =>
                  alert("Price alerts will be available in a future update.")
                }
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-400/40 hover:bg-blue-500/10"
              >
                <PlusCircle size={17} />
                Create Alert
              </button>

              <button
                onClick={handleWatchlist}
                disabled={watchlistLoading || !userId}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isInWatchlist
                    ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                    : "bg-blue-500 text-white hover:bg-blue-600"
                }`}
              >
                <Eye size={17} />
                {watchlistLoading
                  ? "Please wait..."
                  : isInWatchlist
                    ? "Added"
                    : "Watchlist"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CHART AREA */}
      <div className="p-5 md:p-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-white">
              <CandlestickChart size={20} className="text-blue-400" />
              <h2 className="font-semibold">Price Chart</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Illustrative simulated prices — not live market data
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {["5M", "10M", "15M", "30M", "1H"].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  timeRange === range
                    ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        {/* CUSTOM SVG CANDLESTICK CHART */}
        <div className="relative w-full overflow-hidden rounded-2xl border border-white/[0.06] bg-[#101623] p-2 sm:p-4">
          <div className="flex items-center gap-4 px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-xs">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Bullish
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Bearish
            </span>
          </div>

          <svg
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            className="h-auto w-full"
            role="img"
            aria-label={`${stock} simulated candlestick price chart`}
          >
            {priceLabels.map((price, index) => {
              const y = chart.y(price);

              return (
                <g key={index}>
                  <line
                    x1="0"
                    y1={y}
                    x2={chart.width}
                    y2={y}
                    stroke="#293447"
                    strokeWidth="1"
                    strokeDasharray="5 7"
                  />
                  <text
                    x="995"
                    y={y - 6}
                    fill="#94a3b8"
                    fontSize="15"
                    textAnchor="end"
                  >
                    {Math.round(price).toLocaleString("en-IN")}
                  </text>
                </g>
              );
            })}

            {chart.candles.map((candle, index) => (
              <g key={index}>
                <line
                  x1={candle.x}
                  y1={candle.wickTop}
                  x2={candle.x}
                  y2={candle.wickBottom}
                  stroke={candle.rising ? "#34d399" : "#fb7185"}
                  strokeWidth="2"
                />

                <rect
                  x={candle.x - candle.candleWidth / 2}
                  y={candle.bodyTop}
                  width={candle.candleWidth}
                  height={candle.bodyHeight}
                  rx="2"
                  fill={candle.rising ? "#34d399" : "#fb7185"}
                />
              </g>
            ))}
          </svg>

          <div className="flex justify-between px-2 pt-2 text-[10px] text-slate-500 sm:text-xs">
            <span>Earlier</span>
            <span>Recent</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
              <Activity size={15} />
              Current Price
            </div>
            <div className="text-xl font-bold text-white">
              ₹{formatPrice(currentValue)}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
              <TrendingUp size={15} />
              Highest in View
            </div>
            <div className="text-xl font-bold text-emerald-400">
              ₹{formatPrice(Math.max(...visibleData.map((d) => d.high)))}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
              <TrendingDown size={15} />
              Lowest in View
            </div>
            <div className="text-xl font-bold text-rose-400">
              ₹{formatPrice(Math.min(...visibleData.map((d) => d.low)))}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

// OPTIONS TABLE
const OptionsTable = () => {
  const [options, setOptions] = useState([
    {
      strike: 25400,
      callPrice: 115.15,
      callChange: 17.0,
      putPrice: 97.55,
      putChange: -15.55,
    },
    {
      strike: 25300,
      callPrice: 95.4,
      callChange: -10.9,
      putPrice: 96.65,
      putChange: 28.85,
    },
    {
      strike: 25200,
      callPrice: 78.5,
      callChange: 32.78,
      putPrice: 73.65,
      putChange: -12.25,
    },
    {
      strike: 25100,
      callPrice: 29.7,
      callChange: -10.14,
      putPrice: 28.3,
      putChange: 20.74,
    },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setOptions((previous) =>
        previous.map((option) => ({
          ...option,
          callPrice: Math.max(
            0.01,
            option.callPrice + (Math.random() - 0.5) * 5
          ),
          callChange: (Math.random() - 0.5) * 10,
          putPrice: Math.max(
            0.01,
            option.putPrice + (Math.random() - 0.5) * 5
          ),
          putChange: (Math.random() - 0.5) * 10,
        }))
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.section
      {...fadeInUp}
      className="mt-7 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#151b29] p-6 md:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">
            Options Overview
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Illustrative simulated options data
          </p>
        </div>
        <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
          <DollarSign size={22} />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px] text-left">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
              <th className="py-4">Strike</th>
              <th className="py-4">Call Price</th>
              <th className="py-4">Call Change</th>
              <th className="py-4">Put Price</th>
              <th className="py-4">Put Change</th>
            </tr>
          </thead>

          <tbody>
            {options.map((option, index) => (
              <motion.tr
                key={option.strike}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                className="border-b border-white/[0.05] last:border-0"
              >
                <td className="py-4 font-semibold text-white">
                  {option.strike.toLocaleString("en-IN")}
                </td>

                <td className="py-4 text-slate-200">
                  ₹{option.callPrice.toFixed(2)}
                </td>

                <td
                  className={`py-4 text-sm ${
                    option.callChange >= 0
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {option.callChange > 0 ? "+" : ""}
                  {option.callChange.toFixed(2)}%
                </td>

                <td className="py-4 text-slate-200">
                  ₹{option.putPrice.toFixed(2)}
                </td>

                <td
                  className={`py-4 text-sm ${
                    option.putChange >= 0
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {option.putChange > 0 ? "+" : ""}
                  {option.putChange.toFixed(2)}%
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        These figures are practice examples, not exchange quotes or
        executable options prices.
      </p>
    </motion.section>
  );
};

// OPEN INTEREST
const OpenInterest = () => {
  const [oiData, setOiData] = useState({
    totalPutOI: 3513795,
    putCallRatio: 0.99,
    totalCallOI: 3555969,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setOiData((previous) => ({
        totalPutOI:
          previous.totalPutOI +
          Math.floor((Math.random() - 0.5) * 10000),
        putCallRatio: Math.max(
          0.01,
          previous.putCallRatio + (Math.random() - 0.5) * 0.02
        ),
        totalCallOI:
          previous.totalCallOI +
          Math.floor((Math.random() - 0.5) * 10000),
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const metrics = [
    {
      label: "Total Put OI",
      value: oiData.totalPutOI.toLocaleString("en-IN"),
      icon: TrendingDown,
      color: "text-rose-400",
    },
    {
      label: "Put / Call Ratio",
      value: oiData.putCallRatio.toFixed(2),
      icon: Activity,
      color: "text-blue-400",
    },
    {
      label: "Total Call OI",
      value: oiData.totalCallOI.toLocaleString("en-IN"),
      icon: TrendingUp,
      color: "text-emerald-400",
    },
  ];

  return (
    <motion.section
      {...fadeInUp}
      className="mt-7 rounded-3xl border border-white/[0.08] bg-[#151b29] p-6 md:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">
            Open Interest
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Illustrative simulated figures
          </p>
        </div>

        <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
          <BarChart2 size={22} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;

          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm text-slate-400">
                  {metric.label}
                </span>
                <Icon size={19} className={metric.color} />
              </div>

              <div className="text-2xl font-bold text-white">
                {metric.value}
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
};

// MAIN STOCK PAGE
export default function GrowwNIFTY50Page({ params }) {
  const [loading, setLoading] = useState(true);

  const stock = decodeURIComponent(params.id || "Stock").replace(
    /-/g,
    " "
  );

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 700);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#10141f]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
            <CandlestickChart size={32} />
          </div>
          <p className="text-sm font-medium tracking-wide text-slate-400">
            Loading TradePro...
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#10141f] text-slate-300">
      <Header />

      <main className="mx-auto max-w-[1500px] px-5 py-8 md:px-8">
        <Breadcrumb stock={stock} />

        <StockChart stock={stock} />

        <OptionsTable stock={stock} />

        <OpenInterest />

        <footer className="py-8 text-center text-xs text-slate-600">
          TradePro Practice Platform · Simulated market data for
          educational purposes
        </footer>
      </main>
    </div>
  );
}
