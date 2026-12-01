import { NextRequest, NextResponse } from "next/server";
import { getChargersDashboardData } from "@/lib/evApi";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const data = await getChargersDashboardData({
    zcode: searchParams.get("zcode") ?? "all",
    status: searchParams.get("status") ?? "all",
    speed: searchParams.get("speed") ?? "all",
    parkingFree: searchParams.get("parkingFree") ?? "all",
    kind: searchParams.get("kind") ?? "all",
    query: searchParams.get("query") ?? "",
    mode: searchParams.get("mode") ?? "auto",
  });

  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
