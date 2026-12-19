
"use client";

import { useEffect, useMemo, useState } from "react";

type Asset = "Stocks" | "Bonds" | "Crypto";
type TimeRange = "1D" | "1W" | "1M" | "3M";

const ASSETS: Asset[] = ["Stocks", "Bonds", "Crypto"];

const INITIAL_PRICES: Record<Asset, number> = {
  Stocks: 150,
  Bonds: 100,
  Crypto: 500,
};

const COLORS = {
  price: "#60A5FA",
  sma20: "#F59E0B",
  sma50: "#A78BFA",
  upper: "#22C55E",
  middle: "#94A3B8",
  lower: "#22C55E",
  rsi: "#EC4899",
};

function generateHistory(start: number, count: number) {
  const values: number[] = [];
  let price = start;

  for (let i = 0; i < count; i++) {
    price *= 1 + (Math.random() - 0.48) * 0.025;
    values.push(Number(price.toFixed(2)));
  }

  return values;
}

function average(values: number[]) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function calculateSMA(values: number[], period: number) {
  return values.map((_, index) => {
    if (index < period - 1) return null;

    return average(values.slice(index - period + 1, index + 1));
  });
}

function calculateRSI(values: number[]) {
  if (values.length < 15) return 50;

  const changes = values.slice(-15).slice(1).map((value, index) =>
    value - values.slice(-15)[index]
  );

  const gains = changes.filter((change) => change > 0);
  const losses = changes.filter((change) => change < 0).map(Math.abs);

  const averageGain = average(gains);
  const averageLoss = average(losses);

  if (averageLoss === 0) return 100;

  const relativeStrength = averageGain / averageLoss;

  return 100 - 100 / (1 + relativeStrength);
}

function calculateVolatility(values: number[]) {
  if (values.length < 2) return 0;

  const returns = values.slice(1).map((value, index) =>
    (value - values[index]) / values[index]
  );

  const mean = average(returns);

  const variance = average(
    returns.map((value) => Math.pow(value - mean, 2))
  );

  return Math.sqrt(variance) * 100;
}

function formatValue(value: number) {
  return value.toFixed(2);
}

function chartPoints(
  values: (number | null)[],
  min: number,
  max: number,
  width = 700,
  height = 220
) {
  return values
    .map((value, index) => {
      if (value === null) return "";

      const x = (index / Math.max(values.length - 1, 1)) * width;
      const y =
        height -
        ((value - min) / Math.max(max - min, 0.0001)) * height;

      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(" ");
}

export default function TechnicalAnalytics() {
  const [asset, setAsset] = useState<Asset>("Stocks");
  const [range, setRange] = useState<TimeRange>("1M");

  const [history, setHistory] = useState<Record<Asset, number[]>>({
    Stocks: generateHistory(INITIAL_PRICES.Stocks, 90),
    Bonds: generateHistory(INITIAL_PRICES.Bonds, 90),
    Crypto: generateHistory(INITIAL_PRICES.Crypto, 90),
  });

  const [showPrice, setShowPrice] = useState(true);
  const [showSMA20, setShowSMA20] = useState(true);
  const [showSMA50, setShowSMA50] = useState(true);
  const [showBollinger, setShowBollinger] = useState(true);
  const [showRSI, setShowRSI] = useState(true);

  // Generate new simulated prices every three seconds.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setHistory((previous) => {
        const updated = { ...previous };

        ASSETS.forEach((name) => {
          const prices = [...previous[name]];
          const lastPrice = prices[prices.length - 1];

          const movement =
            name === "Crypto"
              ? (Math.random() - 0.48) * 0.035
              : (Math.random() - 0.48) * 0.012;

          prices.push(
            Number(Math.max(1, lastPrice * (1 + movement)).toFixed(2))
          );

          updated[name] = prices.slice(-200);
        });

        return updated;
      });
    }, 3000);

    return () => window.clearInterval(interval);
  }, []);

  const metrics = useMemo(() => {
    const allPrices = history[asset];

    const rangeCount: Record<TimeRange, number> = {
      "1D": 24,
      "1W": 7,
      "1M": 30,
      "3M": 90,
    };

    const prices = allPrices.slice(-rangeCount[range]);

    const sma20 = calculateSMA(prices, 20);
    const sma50 = calculateSMA(prices, 50);

    const bollingerMiddle = calculateSMA(prices, 20);

    const bollingerUpper = prices.map((_, index) => {
      if (index < 19) return null;

      const window = prices.slice(index - 19, index + 1);
      const mean = average(window);

      const variance = average(
        window.map((value) => Math.pow(value - mean, 2))
      );

      return mean + 2 * Math.sqrt(variance);
    });

    const bollingerLower = prices.map((_, index) => {
      if (index < 19) return null;

      const window = prices.slice(index - 19, index + 1);
      const mean = average(window);

      const variance = average(
        window.map((value) => Math.pow(value - mean, 2))
      );

      return mean - 2 * Math.sqrt(variance);
    });

    const latestPrice = prices[prices.length - 1] ?? 0;
    const latestSMA20 = sma20[sma20.length - 1];
    const latestSMA50 = sma50[sma50.length - 1];

    const rsi = calculateRSI(prices);
    const volatility = calculateVolatility(prices);

    const values = [
      ...prices,
      ...sma20.filter((value): value is number => value !== null),
      ...sma50.filter((value): value is number => value !== null),
      ...bollingerUpper.filter((value): value is number => value !== null),
      ...bollingerLower.filter((value): value is number => value !== null),
    ];

    const min = Math.min(...values) * 0.98;
    const max = Math.max(...values) * 1.02;

    return {
      prices,
      sma20,
      sma50,
      bollingerMiddle,
      bollingerUpper,
      bollingerLower,
      latestPrice,
      latestSMA20,
      latestSMA50,
      rsi,
      volatility,
      min,
      max,
    };
  }, [history, asset, range]);

  const rsiStatus =
    metrics.rsi >= 70
      ? "Overbought"
      : metrics.rsi <= 30
        ? "Oversold"
        : "Neutral";

  const rsiColor =
    metrics.rsi >= 70
      ? "text-red-400"
      : metrics.rsi <= 30
        ? "text-green-400"
        : "text-blue-400";

  return (
    <section className="bg-gray-900 text-white mt-10 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">
          Advanced Technical Analytics
        </h2>
        <p className="text-gray-400 text-sm mt-2">
          Moving averages, volatility, RSI and Bollinger Bands
          across multiple simulated asset classes.
        </p>
      </div>

      {/* Asset selector */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <p className="text-gray-400 text-sm mb-3">Select Asset</p>

        <div className="flex flex-wrap gap-3">
          {ASSETS.map((item) => (
            <button
              key={item}
              onClick={() => setAsset(item)}
              className={`px-5 py-2 rounded-lg font-semibold ${
                asset === item
                  ? "bg-blue-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Time range */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <p className="text-gray-400 text-sm mb-3">Analysis Time Range</p>

        <div className="flex flex-wrap gap-3">
          {(["1D", "1W", "1M", "3M"] as TimeRange[]).map((item) => (
            <button
              key={item}
              onClick={() => setRange(item)}
              className={`px-5 py-2 rounded-lg ${
                range === item
                  ? "bg-purple-600 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Latest Price</p>
          <p className="text-2xl font-bold text-blue-400 mt-2">
            {formatValue(metrics.latestPrice)}
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <p className="text-gray-400 text-sm">SMA 20</p>
          <p className="text-2xl font-bold text-yellow-400 mt-2">
            {metrics.latestSMA20 === null
              ? "Calculating..."
              : formatValue(metrics.latestSMA20)}
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <p className="text-gray-400 text-sm">SMA 50</p>
          <p className="text-2xl font-bold text-purple-400 mt-2">
            {metrics.latestSMA50 === null
              ? "Need 50 points"
              : formatValue(metrics.latestSMA50)}
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <p className="text-gray-400 text-sm">Volatility</p>
          <p className="text-2xl font-bold text-orange-400 mt-2">
            {formatValue(metrics.volatility)}%
          </p>
        </div>
      </div>

      {/* Indicator controls */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <h3 className="font-semibold mb-4">Chart Indicator Controls</h3>

        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showPrice}
              onChange={(event) => setShowPrice(event.target.checked)}
            />
            Price
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showSMA20}
              onChange={(event) => setShowSMA20(event.target.checked)}
            />
            SMA 20
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showSMA50}
              onChange={(event) => setShowSMA50(event.target.checked)}
            />
            SMA 50
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showBollinger}
              onChange={(event) => setShowBollinger(event.target.checked)}
            />
            Bollinger Bands
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showRSI}
              onChange={(event) => setShowRSI(event.target.checked)}
            />
            RSI
          </label>
        </div>
      </div>

      {/* Price chart */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <div className="flex flex-wrap justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-semibold">
              {asset} Price Analysis
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              {range} selected · Updates every 3 seconds
            </p>
          </div>
          <span className="text-xs text-green-400">
            SIMULATED DATA
          </span>
        </div>

        <div className="w-full overflow-hidden">
          <svg
            viewBox="0 0 700 220"
            className="w-full"
            role="img"
            aria-label={`${asset} technical indicator chart`}
          >
            {[0, 1, 2, 3, 4].map((line) => (
              <line
                key={line}
                x1="0"
                x2="700"
                y1={line * 55}
                y2={line * 55}
                stroke="#374151"
                strokeDasharray="4 4"
              />
            ))}

            {showBollinger && (
              <>
                <polyline
                  points={chartPoints(
                    metrics.bollingerUpper,
                    metrics.min,
                    metrics.max
                  )}
                  fill="none"
                  stroke={COLORS.upper}
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                <polyline
                  points={chartPoints(
                    metrics.bollingerLower,
                    metrics.min,
                    metrics.max
                  )}
                  fill="none"
                  stroke={COLORS.lower}
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                <polyline
                  points={chartPoints(
                    metrics.bollingerMiddle,
                    metrics.min,
                    metrics.max
                  )}
                  fill="none"
                  stroke={COLORS.middle}
                  strokeWidth="1.5"
                />
              </>
            )}

            {showSMA50 && (
              <polyline
                points={chartPoints(
                  metrics.sma50,
                  metrics.min,
                  metrics.max
                )}
                fill="none"
                stroke={COLORS.sma50}
                strokeWidth="2"
              />
            )}

            {showSMA20 && (
              <polyline
                points={chartPoints(
                  metrics.sma20,
                  metrics.min,
                  metrics.max
                )}
                fill="none"
                stroke={COLORS.sma20}
                strokeWidth="2"
              />
            )}

            {showPrice && (
              <polyline
                points={chartPoints(
                  metrics.prices,
                  metrics.min,
                  metrics.max
                )}
                fill="none"
                stroke={COLORS.price}
                strokeWidth="2.5"
              />
            )}
          </svg>
        </div>

        <div className="flex flex-wrap gap-4 text-xs mt-4">
          {[
            ["Price", COLORS.price],
            ["SMA 20", COLORS.sma20],
            ["SMA 50", COLORS.sma50],
            ["Bollinger Bands", COLORS.upper],
          ].map(([label, color]) => (
            <span key={label} className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* RSI analysis */}
      {showRSI && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">
            Relative Strength Index (RSI)
          </h3>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-gray-400 text-sm">Current RSI</p>
              <p className="text-4xl font-bold text-pink-400 mt-2">
                {formatValue(metrics.rsi)}
              </p>
            </div>

            <div>
              <p className="text-gray-400 text-sm">Market Condition</p>
              <p className={`text-xl font-bold mt-2 ${rsiColor}`}>
                {rsiStatus}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="relative h-4 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="absolute h-full bg-pink-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, metrics.rsi))}%` }}
              />
            </div>

            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>0 Oversold</span>
              <span>30</span>
              <span>50</span>
              <span>70</span>
              <span>100 Overbought</span>
            </div>
          </div>

          <p className="text-sm text-gray-400 mt-5">
            RSI above 70 is commonly considered overbought.
            RSI below 30 is commonly considered oversold.
          </p>
        </div>
      )}

      {/* Volatility */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
        <h3 className="text-lg font-semibold mb-2">
          Volatility Analysis
        </h3>

        <p className="text-3xl font-bold text-orange-400">
          {formatValue(metrics.volatility)}%
        </p>

        <p className="text-sm text-gray-400 mt-2">
          Standard deviation of percentage price changes in the selected
          simulated time range.
        </p>
      </div>

      <p className="text-xs text-yellow-400 bg-gray-800 border border-gray-700 rounded-xl p-4">
        Educational simulation only. Stocks, bonds and crypto prices in
        this section are randomly generated and are not live market data,
        investment advice or actual trading signals.
      </p>
    </section>
  );
}
