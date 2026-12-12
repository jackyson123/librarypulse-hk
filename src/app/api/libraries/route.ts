import { NextResponse, type NextRequest } from "next/server";
import { FEED_REVALIDATE_SECONDS, fetchFeed, lastGoodFeed } from "@/lib/feed";
import type { Lang } from "@/lib/types";

export const revalidate = 180;

function parseLang(value: string | null): Lang {
  return value === "en-US" ? "en-US" : "zh-HK";
}

export async function GET(request: NextRequest) {
  const lang = parseLang(request.nextUrl.searchParams.get("lang"));

  try {
    const feed = await fetchFeed(lang);
    return NextResponse.json(feed, {
      headers: {
        "cache-control": `public, s-maxage=${FEED_REVALIDATE_SECONDS}, stale-while-revalidate=600`,
        "x-librarypulse-source": "live",
      },
    });
  } catch (error) {
    const stale = lastGoodFeed(lang);
    console.error("[librarypulse] /api/libraries upstream failure", error);
    if (stale) {
      return NextResponse.json(
        { ...stale, source: "cached" },
        { headers: { "cache-control": "no-store", "x-librarypulse-source": "cached" } },
      );
    }
    return NextResponse.json(
      {
        error: "upstream_unavailable",
        message: "The LCSD Hong Kong Public Libraries API did not respond.",
      },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }
}
