
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.TWELVE_DATA_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "API key missing." },
        { status: 500 }
      );
    }

    const search = request.nextUrl.searchParams.get("q")?.trim();

    if (!search || search.length < 2 || search.length > 50) {
      return NextResponse.json(
        { error: "Enter at least 2 characters." },
        { status: 400 }
      );
    }

    const url = new URL("https://api.twelvedata.com/stocks");

    url.searchParams.set("country", "India");
    url.searchParams.set("symbol", search);
    url.searchParams.set("format", "JSON");

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `apikey ${apiKey}`,
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.status === "error") {
      return NextResponse.json(
        { error: data.message || "Stock search failed." },
        { status: response.status || 502 }
      );
    }

    const stocks = Array.isArray(data.data)
      ? data.data
      : [];

    return NextResponse.json({
      success: true,
      stocks: stocks
        .filter((stock: any) =>
          ["NSE", "XNSE", "BSE", "XBOM"].includes(
            String(stock.exchange).toUpperCase()
          )
        )
        .map((stock: any) => ({
          symbol: stock.symbol,
          name: stock.name,
          exchange: stock.exchange,
          currency: stock.currency,
        })),
    });

  } catch (error) {
    console.error("Indian stock search error:", error);

    return NextResponse.json(
      { error: "Unable to search Indian stocks." },
      { status: 500 }
    );
  }
}
