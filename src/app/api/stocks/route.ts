
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const STOCKS = {
  US: ["AAPL", "MSFT", "NVDA", "TSLA"],
  INDIA: [
    "RELIANCE:NSE",
    "TCS:NSE",
    "INFY:NSE",
    "HDFCBANK:NSE",
  ],
};

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.TWELVE_DATA_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Stock API key is missing." },
        { status: 500 }
      );
    }

    const market = (
      request.nextUrl.searchParams.get("market") || "US"
    ).toUpperCase();

    if (market !== "US" && market !== "INDIA") {
      return NextResponse.json(
        { error: "Invalid market. Use US or INDIA." },
        { status: 400 }
      );
    }

    const symbols = STOCKS[market as keyof typeof STOCKS];

    const results = await Promise.all(
      symbols.map(async (symbol) => {
        const response = await fetch(
          `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(symbol)}`,
          {
            headers: {
              Authorization: `apikey ${apiKey}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || data.status === "error") {
          return {
            symbol,
            error: data.message || "Unable to fetch stock price.",
          };
        }

        return {
          symbol,
          name: data.name,
          exchange: data.exchange,
          price: Number(data.close || data.price),
          change: Number(data.change || 0),
          percentChange: Number(data.percent_change || 0),
          currency: data.currency,
          timestamp: data.datetime,
        };
      })
    );

    return NextResponse.json({
      success: true,
      market,
      stocks: results,
    });
  } catch (error) {
    console.error("Stock API error:", error);

    return NextResponse.json(
      { error: "Unable to fetch market data." },
      { status: 500 }
    );
  }
}
