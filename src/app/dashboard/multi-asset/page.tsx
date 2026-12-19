
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  Activity,
  RefreshCw,
  Search,
  Info,
} from "lucide-react";

type Asset = "Stocks" | "Bonds" | "Crypto";
type ChartMode = "LineChart" | "BarChart" | "CandlestickChart";

type PatternName =
  | "Hammer"
  | "Doji"
  | "Bullish Engulfing"
  | "Bearish Engulfing";

type PatternFilter = "All" | PatternName;

interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
}

interface MarketPoint {
  time: string;
  Stocks: number;
  Bonds: number;
  Crypto: number;
  candles: Record<Asset, Candle>;
}

interface DetectedPattern {
  index: number;
  time: string;
  asset: Asset;
  pattern: PatternName;
  explanation: string;
  direction: "Bullish" | "Bearish" | "Neutral";
}

const ASSETS: Asset[] = ["Stocks", "Bonds", "Crypto"];

const ASSET_COLORS: Record<Asset, string> = {
  Stocks: "#818cf8",
  Bonds: "#34d399",
  Crypto: "#fbbf24",
};

const PATTERN_INFO: Record<
  PatternName,
  { explanation: string; direction: "Bullish" | "Bearish" | "Neutral" }
> = {
  Hammer: {
    explanation:
      "A small candle body with a long lower wick. It may indicate a possible bullish reversal after a price decline.",
    direction: "Bullish",
  },
  Doji: {
    explanation:
      "The opening and closing prices are almost equal. It indicates market indecision between buyers and sellers.",
    direction: "Neutral",
  },
  "Bullish Engulfing": {
    explanation:
      "A bullish candle body completely covers the previous bearish candle body. It may indicate a bullish reversal.",
    direction: "Bullish",
  },
  "Bearish Engulfing": {
    explanation:
      "A bearish candle body completely covers the previous bullish candle body. It may indicate a bearish reversal.",
    direction: "Bearish",
  },
};

function generateCandle(
  previousClose: number,
  volatility: number,
  index: number,
  previousCandle?: Candle
): Candle {
  let open = previousClose;
  let close = Math.max(
    1,
    open + (Math.random() - 0.5) * volatility * 2
  );

  let high =
    Math.max(open, close) + Math.random() * volatility * 0.5;

  let low = Math.max(
    1,
    Math.min(open, close) - Math.random() * volatility * 0.5
  );

  // Generate an occasional Hammer candle.
  if (index % 9 === 4) {
    close = open + volatility * 0.08;
    high = close + volatility * 0.08;
    low = Math.max(1, open - volatility * 0.9);
  }

  // Generate an occasional Doji candle.
  else if (index % 11 === 6) {
    close = open + volatility * 0.01;
    high = open + volatility * 0.35;
    low = Math.max(1, open - volatility * 0.35);
  }

  // Generate an occasional Bullish Engulfing candle.
  else if (index % 13 === 8 && previousCandle) {
    const previous = previousCandle;

    open = Math.max(1, previous.close - volatility * 0.15);
    close = Math.max(previous.open + volatility * 0.15, open + volatility * 0.5);
    high = close + volatility * 0.1;
    low = Math.max(1, open - volatility * 0.1);
  }

  // Generate an occasional Bearish Engulfing candle.
  else if (index % 13 === 12 && previousCandle) {
    const previous = previousCandle;

    open = previous.close + volatility * 0.15;
    close = Math.max(
      1,
      Math.min(previous.open - volatility * 0.15, open - volatility * 0.5)
    );
    high = open + volatility * 0.1;
    low = Math.max(1, close - volatility * 0.1);
  }

  return {
    open: Number(open.toFixed(2)),
    high: Number(Math.max(high, open, close).toFixed(2)),
    low: Number(Math.max(1, Math.min(low, open, close)).toFixed(2)),
    close: Number(Math.max(1, close).toFixed(2)),
  };
}

function createInitialData(): MarketPoint[] {
  let previousCandles: Record<Asset, Candle> = {
    Stocks: { open: 100, high: 100, low: 100, close: 100 },
    Bonds: { open: 100, high: 100, low: 100, close: 100 },
    Crypto: { open: 100, high: 100, low: 100, close: 100 },
  };

  return Array.from({ length: 20 }, (_, index) => {
    const candles: Record<Asset, Candle> = {
      Stocks: generateCandle(
        previousCandles.Stocks.close,
        2,
        index,
        previousCandles.Stocks
      ),
      Bonds: generateCandle(
        previousCandles.Bonds.close,
        0.6,
        index,
        previousCandles.Bonds
      ),
      Crypto: generateCandle(
        previousCandles.Crypto.close,
        4,
        index,
        previousCandles.Crypto
      ),
    };

    previousCandles = candles;

    return {
      time: `T${index + 1}`,
      Stocks: candles.Stocks.close,
      Bonds: candles.Bonds.close,
      Crypto: candles.Crypto.close,
      candles,
    };
  });
}

function detectPatterns(
  data: MarketPoint[],
  asset: Asset
): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];

  data.forEach((point, index) => {
    const candle = point.candles[asset];

    const body = Math.abs(candle.close - candle.open);
    const upperWick = candle.high - Math.max(candle.open, candle.close);
    const lowerWick = Math.min(candle.open, candle.close) - candle.low;
    const range = candle.high - candle.low;

    let detected: PatternName | null = null;

    // Doji
    if (range > 0 && body / range <= 0.1) {
      detected = "Doji";
    }

    // Hammer
    else if (
      body > 0 &&
      lowerWick >= body * 2 &&
      upperWick <= body * 0.6 &&
      body / Math.max(range, 0.01) <= 0.4
    ) {
      detected = "Hammer";
    }

    // Engulfing patterns need a previous candle.
    else if (index > 0) {
      const previous = data[index - 1].candles[asset];

      const previousBearish = previous.close < previous.open;
      const previousBullish = previous.close > previous.open;
      const currentBullish = candle.close > candle.open;
      const currentBearish = candle.close < candle.open;

      if (
        previousBearish &&
        currentBullish &&
        candle.open <= previous.close &&
        candle.close >= previous.open
      ) {
        detected = "Bullish Engulfing";
      } else if (
        previousBullish &&
        currentBearish &&
        candle.open >= previous.close &&
        candle.close <= previous.open
      ) {
        detected = "Bearish Engulfing";
      }
    }

    if (detected) {
      patterns.push({
        index,
        time: point.time,
        asset,
        pattern: detected,
        explanation: PATTERN_INFO[detected].explanation,
        direction: PATTERN_INFO[detected].direction,
      });
    }
  });

  return patterns;
}

export default function MultiAssetPage() {
  const router = useRouter();

  const [marketData, setMarketData] = useState<MarketPoint[]>([]);
  const [visibleAssets, setVisibleAssets] = useState<Asset[]>(ASSETS);
  const [chartMode, setChartMode] = useState<ChartMode>("LineChart");
  const [selectedAsset, setSelectedAsset] = useState<Asset>("Stocks");
  const [lastUpdated, setLastUpdated] = useState("");

  const [patternFilter, setPatternFilter] =
    useState<PatternFilter>("All");

  const [showPatternMarkers, setShowPatternMarkers] = useState(true);

  useEffect(() => {
    const initialData = createInitialData();

    setMarketData(initialData);
    setLastUpdated(new Date().toLocaleTimeString());

    const interval = setInterval(() => {
      setMarketData((previous) => {
        if (previous.length === 0) return createInitialData();

        const last = previous[previous.length - 1];
        const nextIndex = Number(last.time.slice(1)) + 1;

        const candles: Record<Asset, Candle> = {
          Stocks: generateCandle(
            last.candles.Stocks.close,
            2,
            nextIndex,
            last.candles.Stocks
          ),
          Bonds: generateCandle(
            last.candles.Bonds.close,
            0.6,
            nextIndex,
            last.candles.Bonds
          ),
          Crypto: generateCandle(
            last.candles.Crypto.close,
            4,
            nextIndex,
            last.candles.Crypto
          ),
        };

        const nextPoint: MarketPoint = {
          time: `T${nextIndex}`,
          Stocks: candles.Stocks.close,
          Bonds: candles.Bonds.close,
          Crypto: candles.Crypto.close,
          candles,
        };

        return [...previous.slice(-29), nextPoint];
      });

      setLastUpdated(new Date().toLocaleTimeString());
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const toggleAsset = (asset: Asset) => {
    setVisibleAssets((previous) => {
      if (previous.includes(asset)) {
        if (previous.length === 1) return previous;
        return previous.filter((item) => item !== asset);
      }

      return [...previous, asset];
    });
  };

  const latest = marketData[marketData.length - 1];

  const chartSeries = useMemo(() => {
    if (chartMode === "CandlestickChart") {
      return [selectedAsset];
    }

    return visibleAssets;
  }, [chartMode, selectedAsset, visibleAssets]);

  const chartValues = useMemo(() => {
    if (chartMode === "CandlestickChart") {
      return marketData.flatMap((point) => {
        const candle = point.candles[selectedAsset];
        return [candle.open, candle.high, candle.low, candle.close];
      });
    }

    return marketData.flatMap((point) =>
      chartSeries.map((asset) => point[asset])
    );
  }, [marketData, chartMode, chartSeries, selectedAsset]);

  const detectedPatterns = useMemo(() => {
    if (chartMode !== "CandlestickChart") return [];
    return detectPatterns(marketData, selectedAsset);
  }, [marketData, chartMode, selectedAsset]);

  const filteredPatterns = detectedPatterns.filter(
    (item) =>
      patternFilter === "All" || item.pattern === patternFilter
  );

  const chartMin = chartValues.length
    ? Math.min(...chartValues) * 0.97
    : 0;

  const chartMax = chartValues.length
    ? Math.max(...chartValues) * 1.03
    : 100;

  const chartRange = Math.max(chartMax - chartMin, 1);

  const chartWidth = 900;
  const chartHeight = 350;
  const left = 65;
  const right = 25;
  const top = 25;
  const bottom = 45;

  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;

  const xPosition = (index: number) =>
    left +
    (marketData.length <= 1
      ? plotWidth / 2
      : (index / (marketData.length - 1)) * plotWidth);

  const yPosition = (value: number) =>
    top + ((chartMax - value) / chartRange) * plotHeight;

  const linePoints = (asset: Asset) =>
    marketData
      .map(
        (point, index) =>
          `${xPosition(index)},${yPosition(point[asset])}`
      )
      .join(" ");

  const patternColor = (pattern: PatternName) => {
    if (pattern === "Hammer" || pattern === "Bullish Engulfing") {
      return "#22c55e";
    }

    if (pattern === "Bearish Engulfing") {
      return "#ef4444";
    }

    return "#fbbf24";
  };

  return (
    <main className="min-h-screen bg-[#080d19] text-white px-4 py-6 md:px-8">
      <div className="max-w-7xl mx-auto space-y-7">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => router.push("/dashboard")}
              className="flex items-center gap-2 text-gray-400 hover:text-white mb-4"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <h1 className="text-3xl font-bold">
              Multi-Asset Analytics
            </h1>

            <p className="text-gray-400 mt-2">
              Compare simulated market movements across different asset classes.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live simulation
          </div>
        </div>

        {/* Asset summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {ASSETS.map((asset) => {
            const value = latest?.[asset] ?? 100;
            const firstValue = marketData[0]?.[asset] ?? 100;
            const change = value - firstValue;
            const percentage = (change / firstValue) * 100;

            return (
              <div
                key={asset}
                className="rounded-2xl border border-gray-800 bg-[#111827] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-gray-400">{asset}</p>
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: ASSET_COLORS[asset] }}
                  />
                </div>

                <h2 className="text-2xl font-bold mt-3">
                  {value.toFixed(2)}
                </h2>

                <p
                  className={`text-sm mt-2 ${
                    change >= 0 ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {change >= 0 ? "+" : ""}
                  {change.toFixed(2)} ({percentage.toFixed(2)}%)
                </p>
              </div>
            );
          })}
        </div>

        {/* Chart section */}
        <section className="rounded-2xl border border-gray-800 bg-[#111827] p-5 md:p-6 space-y-6">

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">
                Asset Performance Comparison
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                Automatically updates every 3 seconds
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-400">
              <RefreshCw size={14} />
              Updated: {lastUpdated || "Loading..."}
            </div>
          </div>

          {/* Asset visibility */}
          <div>
            <p className="text-sm text-gray-400 mb-3">
              Show / Hide Assets
            </p>

            <div className="flex flex-wrap gap-3">
              {ASSETS.map((asset) => (
                <button
                  key={asset}
                  onClick={() => toggleAsset(asset)}
                  className={`rounded-xl px-4 py-2 border text-sm transition ${
                    visibleAssets.includes(asset)
                      ? "border-indigo-500 bg-indigo-500/15 text-white"
                      : "border-gray-700 text-gray-500"
                  }`}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-2"
                    style={{ backgroundColor: ASSET_COLORS[asset] }}
                  />
                  {asset}
                  {visibleAssets.includes(asset) ? " ✓" : ""}
                </button>
              ))}
            </div>
          </div>

          {/* Chart type */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-gray-400">
              Chart Type
            </label>

            <select
              value={chartMode}
              onChange={(e) => setChartMode(e.target.value as ChartMode)}
              className="bg-[#080d19] border border-gray-700 rounded-lg px-4 py-2 text-sm outline-none"
            >
              <option value="LineChart">Line Chart</option>
              <option value="BarChart">Bar Chart</option>
              <option value="CandlestickChart">Candlestick Chart</option>
            </select>
          </div>

          {/* Candlestick selection */}
          {chartMode === "CandlestickChart" && (
            <div className="space-y-4">

              <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm text-gray-400">
                  Select Asset
                </label>

                <select
                  value={selectedAsset}
                  onChange={(e) => setSelectedAsset(e.target.value as Asset)}
                  className="bg-[#080d19] border border-gray-700 rounded-lg px-4 py-2 text-sm outline-none"
                >
                  {ASSETS.map((asset) => (
                    <option key={asset} value={asset}>
                      {asset}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pattern recognition controls */}
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Search size={18} className="text-indigo-400" />
                    <h3 className="font-semibold">
                      AI Candlestick Pattern Recognition
                    </h3>
                  </div>

                  <button
                    onClick={() => setShowPatternMarkers((value) => !value)}
                    className="rounded-lg border border-gray-700 px-3 py-2 text-xs hover:bg-gray-800"
                  >
                    {showPatternMarkers ? "Hide Markers" : "Show Markers"}
                  </button>
                </div>

                <p className="text-xs text-gray-400">
                  Automatically scans simulated candles and identifies possible
                  reversal and indecision patterns.
                </p>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      "All",
                      "Hammer",
                      "Doji",
                      "Bullish Engulfing",
                      "Bearish Engulfing",
                    ] as PatternFilter[]
                  ).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setPatternFilter(filter)}
                      className={`rounded-lg px-3 py-2 text-xs border transition ${
                        patternFilter === filter
                          ? "border-indigo-500 bg-indigo-500/20 text-white"
                          : "border-gray-700 text-gray-400 hover:border-gray-500"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(
                    [
                      "Hammer",
                      "Doji",
                      "Bullish Engulfing",
                      "Bearish Engulfing",
                    ] as PatternName[]
                  ).map((pattern) => {
                    const count = detectedPatterns.filter(
                      (item) => item.pattern === pattern
                    ).length;

                    return (
                      <div
                        key={pattern}
                        className="rounded-lg bg-[#080d19] border border-gray-800 p-3"
                      >
                        <p className="text-xs text-gray-400">{pattern}</p>
                        <p className="text-2xl font-bold mt-1">
                          {count}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          Detected
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Custom SVG chart */}
          <div className="w-full overflow-x-auto">
            {marketData.length > 1 ? (
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full min-w-[600px]"
                role="img"
                aria-label={`${chartMode} showing simulated asset prices and detected patterns`}
              >
                {/* Horizontal grid lines */}
                {Array.from({ length: 5 }, (_, index) => {
                  const value = chartMin + (chartRange / 4) * index;
                  const y = yPosition(value);

                  return (
                    <g key={index}>
                      <line
                        x1={left}
                        y1={y}
                        x2={chartWidth - right}
                        y2={y}
                        stroke="#263244"
                        strokeDasharray="4 5"
                      />
                      <text
                        x={left - 10}
                        y={y + 4}
                        fill="#94a3b8"
                        fontSize="12"
                        textAnchor="end"
                      >
                        {value.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* X-axis labels */}
                {marketData.map((point, index) => {
                  if (
                    index % Math.max(1, Math.floor(marketData.length / 8)) !== 0 &&
                    index !== marketData.length - 1
                  ) {
                    return null;
                  }

                  return (
                    <text
                      key={point.time}
                      x={xPosition(index)}
                      y={chartHeight - 12}
                      fill="#94a3b8"
                      fontSize="11"
                      textAnchor="middle"
                    >
                      {point.time}
                    </text>
                  );
                })}

                {/* Line chart */}
                {chartMode === "LineChart" &&
                  chartSeries.map((asset) => (
                    <g key={asset}>
                      <polyline
                        points={linePoints(asset)}
                        fill="none"
                        stroke={ASSET_COLORS[asset]}
                        strokeWidth="3"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />

                      {marketData.map((point, index) => (
                        <circle
                          key={`${asset}-${index}`}
                          cx={xPosition(index)}
                          cy={yPosition(point[asset])}
                          r="2.5"
                          fill={ASSET_COLORS[asset]}
                        />
                      ))}
                    </g>
                  ))}

                {/* Bar chart */}
                {chartMode === "BarChart" &&
                  marketData.map((point, index) => {
                    const barWidth = Math.max(
                      3,
                      plotWidth / marketData.length / (chartSeries.length + 1)
                    );

                    const groupWidth = barWidth * chartSeries.length;

                    return (
                      <g key={point.time}>
                        {chartSeries.map((asset, assetIndex) => {
                          const value = point[asset];
                          const x =
                            xPosition(index) -
                            groupWidth / 2 +
                            assetIndex * barWidth;
                          const y = yPosition(value);

                          return (
                            <rect
                              key={asset}
                              x={x}
                              y={y}
                              width={barWidth - 2}
                              height={Math.max(1, top + plotHeight - y)}
                              rx="2"
                              fill={ASSET_COLORS[asset]}
                            />
                          );
                        })}
                      </g>
                    );
                  })}

                {/* Real OHLC Candlestick chart */}
                {chartMode === "CandlestickChart" &&
                  marketData.map((point, index) => {
                    const candle = point.candles[selectedAsset];

                    const rising = candle.close >= candle.open;
                    const candleColor = rising ? "#22c55e" : "#ef4444";

                    const candleWidth = Math.max(
                      4,
                      Math.min(14, plotWidth / marketData.length / 2)
                    );

                    const bodyTop = yPosition(
                      Math.max(candle.open, candle.close)
                    );

                    const bodyBottom = yPosition(
                      Math.min(candle.open, candle.close)
                    );

                    const foundPatterns = showPatternMarkers
                      ? filteredPatterns.filter(
                          (item) => item.index === index
                        )
                      : [];

                    return (
                      <g key={point.time}>
                        <line
                          x1={xPosition(index)}
                          y1={yPosition(candle.high)}
                          x2={xPosition(index)}
                          y2={yPosition(candle.low)}
                          stroke={candleColor}
                          strokeWidth="2"
                        />

                        <rect
                          x={xPosition(index) - candleWidth / 2}
                          y={bodyTop}
                          width={candleWidth}
                          height={Math.max(2, bodyBottom - bodyTop)}
                          fill={candleColor}
                          rx="1"
                        />

                        {foundPatterns.map((item) => {
                          const markerY = Math.max(
                            top + 10,
                            yPosition(candle.high) - 24
                          );

                          return (
                            <g key={item.pattern}>
                              <title>
                                {item.pattern}: {item.explanation}
                              </title>

                              <circle
                                cx={xPosition(index)}
                                cy={markerY}
                                r="9"
                                fill={patternColor(item.pattern)}
                                stroke="#080d19"
                                strokeWidth="2"
                              />

                              <text
                                x={xPosition(index)}
                                y={markerY + 3}
                                fontSize="9"
                                fill="#080d19"
                                fontWeight="bold"
                                textAnchor="middle"
                              >
                                {item.pattern === "Hammer"
                                  ? "H"
                                  : item.pattern === "Doji"
                                  ? "D"
                                  : item.pattern === "Bullish Engulfing"
                                  ? "B"
                                  : "E"}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
              </svg>
            ) : (
              <div className="h-[350px] flex items-center justify-center text-gray-400">
                Preparing market data...
              </div>
            )}
          </div>

          {/* Pattern legend */}
          {chartMode === "CandlestickChart" && (
            <div className="flex flex-wrap gap-4 justify-center text-xs text-gray-400">
              <span><span className="text-green-400 font-bold">H</span> Hammer</span>
              <span><span className="text-yellow-400 font-bold">D</span> Doji</span>
              <span><span className="text-green-400 font-bold">B</span> Bullish Engulfing</span>
              <span><span className="text-red-400 font-bold">E</span> Bearish Engulfing</span>
            </div>
          )}

          {/* Chart legend */}
          <div className="flex flex-wrap gap-5 justify-center">
            {chartSeries.map((asset) => (
              <div
                key={asset}
                className="flex items-center gap-2 text-sm text-gray-300"
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: ASSET_COLORS[asset] }}
                />
                {asset}
              </div>
            ))}
          </div>

          <p className="text-xs text-gray-500">
            Educational simulation only. These values are randomly generated
            and are not live market prices or investment signals.
          </p>
        </section>

        {/* Detected patterns */}
        {chartMode === "CandlestickChart" && (
          <section className="rounded-2xl border border-gray-800 bg-[#111827] p-5 md:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="text-indigo-400" />
              <h2 className="text-xl font-semibold">
                Detected Pattern Results
              </h2>
            </div>

            <p className="text-sm text-gray-400">
              {filteredPatterns.length} pattern(s) found for {selectedAsset}.
              New candles are scanned automatically.
            </p>

            {filteredPatterns.length > 0 ? (
              <div className="space-y-3">
                {[...filteredPatterns].reverse().map((item) => (
                  <div
                    key={`${item.time}-${item.pattern}`}
                    className="rounded-xl border border-gray-800 bg-[#080d19] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{
                            backgroundColor: patternColor(item.pattern),
                          }}
                        />
                        <h3 className="font-semibold">
                          {item.pattern}
                        </h3>
                      </div>

                      <span className="text-xs text-gray-500">
                        {item.time}
                      </span>
                    </div>

                    <p className="text-sm text-gray-400 mt-2">
                      {item.explanation}
                    </p>

                    <p
                      className={`text-xs font-semibold mt-3 ${
                        item.direction === "Bullish"
                          ? "text-emerald-400"
                          : item.direction === "Bearish"
                          ? "text-red-400"
                          : "text-yellow-400"
                      }`}
                    >
                      {item.direction} indication
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-700 p-8 text-center">
                <Info className="mx-auto text-gray-500 mb-3" size={25} />
                <p className="text-gray-300 font-medium">
                  No matching patterns found.
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Keep the simulation running or select another pattern filter.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Information cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-gray-800 bg-[#111827] p-5">
            <div className="flex items-center gap-3 mb-3">
              <TrendingUp className="text-indigo-400" />
              <h3 className="font-semibold">Market Comparison</h3>
            </div>
            <p className="text-sm text-gray-400">
              Compare stock, bond and crypto movements on one chart.
              Toggle individual assets to study their performance.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-800 bg-[#111827] p-5">
            <div className="flex items-center gap-3 mb-3">
              <Activity className="text-emerald-400" />
              <h3 className="font-semibold">Dynamic Simulation</h3>
            </div>
            <p className="text-sm text-gray-400">
              Simulated market values update automatically. The pattern
              recognition engine scans new candlesticks every 3 seconds.
            </p>
          </div>
        </section>

      </div>
    </main>
  );
}
