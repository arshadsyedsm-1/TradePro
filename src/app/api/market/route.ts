
import { NextResponse } from "next/server";

const API_KEY = process.env.TWELVE_DATA_API_KEY;

const SYMBOLS = [
  "RELIANCE:NSE",
  "TATAMOTORS:NSE",
  "SUZLON:NSE",
  "ETERNAL:NSE",
];

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

export async function GET() {
  if (!API_KEY) {
    return NextResponse.json(
      { success: false, error: "Twelve Data API key is missing." },
      { status: 500 }
    );
  }

  try {
    const stocks = await Promise.all(
      SYMBOLS.map(async (symbol) => {
        try {
          const url = new URL("https://api.twelvedata.com/quote");
          url.searchParams.set("symbol", symbol);

          const response = await fetch(url.toString(), {
            headers: {
              Authorization: `apikey ${API_KEY}`,
            },
            next: { revalidate: 60 },
          });

          const data = await response.json();

          if (!response.ok || data.status === "error") {
            return {
              symbol,
              success: false,
              price: null,
              error: data.message || "Market data unavailable",
            };
          }

          const price = toNumber(data.close);

          if (price === null) {
            return {
              symbol,
              success: false,
              price: null,
              error: "No valid stock price was returned.",
            };
          }

          return {
            symbol: data.symbol || symbol,
            name: data.name || symbol,
            success: true,
            price,
            change: toNumber(data.change),
            percentChange: toNumber(data.percent_change),
            currency: data.currency || "INR",
            exchange: data.exchange || "NSE",
            datetime: data.datetime || null,
          };
        } catch (error) {
          console.error(`Error fetching ${symbol}:`, error);

          return {
            symbol,
            success: false,
            price: null,
            error: "Unable to retrieve this stock's data.",
          };
        }
      })
    );

    const availableCount = stocks.filter(
      (stock) => stock.success
    ).length;

    const unavailableCount = stocks.length - availableCount;

    return NextResponse.json({
      success: availableCount > 0,
      message:
        availableCount > 0
          ? "Market data retrieved."
          : "No stock prices are available from the current provider plan.",
      stocks,
      availableCount,
      unavailableCount,
      source: "Twelve Data",
      fetchedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Market API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to fetch market data.",
      },
      { status: 500 }
    );
  }
}
