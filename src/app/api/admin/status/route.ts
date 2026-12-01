import { NextRequest, NextResponse } from "next/server";
import {
  clearLiveCache,
  getServerApiMeta,
  testLiveApiConnection,
} from "@/lib/evApi";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const runTest = request.nextUrl.searchParams.get("test") === "1";
  const meta = getServerApiMeta();

  if (runTest) {
    const testResult = await testLiveApiConnection();
    return NextResponse.json(
      { meta, testResult },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { meta },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { action?: string };
    if (body.action === "clearCache") {
      const cleared = clearLiveCache();
      return NextResponse.json({
        ok: true,
        cleared,
        meta: getServerApiMeta(),
      });
    }
    return NextResponse.json(
      { ok: false, message: "지원하지 않는 작업입니다." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "요청 형식이 올바르지 않습니다." },
      { status: 400 }
    );
  }
}
