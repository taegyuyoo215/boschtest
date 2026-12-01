import { SAMPLE_CHARGERS } from "@/data/sampleChargers";
import {
  ChargersApiResponse,
  ChargerSpeedCategory,
  ChargerStatusCode,
  DashboardKPIs,
  EvChargerItem,
  getSpeedCategory,
  OperatorSummary,
  REGION_MAP,
  RegionSummary,
  SpeedSummary,
  STATUS_META,
} from "@/types/charger";

export interface ChargerFilterParams {
  zcode?: string;
  status?: string; // all | available | charging | issue
  speed?: string; // all | ultrafast | fast | slow
  parkingFree?: string; // all | Y
  kind?: string; // all | A0 | B0 | ...
  query?: string;
  mode?: string; // auto | sample | live
}

interface RawDataGoKrItem {
  statId?: string;
  statNm?: string;
  chgerId?: string;
  chgerType?: string;
  addr?: string;
  addrDetail?: string;
  location?: string;
  lat?: string | number;
  lng?: string | number;
  useTime?: string;
  busiId?: string;
  busiNm?: string;
  busiCall?: string;
  stat?: string | number;
  statUpdDt?: string;
  output?: string | number;
  method?: string;
  zcode?: string | number;
  parkingFree?: string;
  limitYn?: string;
  limitDetail?: string;
  kind?: string;
  kindDetail?: string;
}

function normalizeStatus(raw: string | number | undefined): ChargerStatusCode {
  const s = String(raw ?? "9").trim();
  if (s === "1" || s === "2" || s === "3" || s === "4" || s === "5" || s === "9") {
    return s;
  }
  return "9";
}

function normalizeRawItem(item: RawDataGoKrItem): EvChargerItem | null {
  const lat = Number(item.lat);
  const lng = Number(item.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
    return null;
  }

  const rawOutput = Number(item.output);
  const chgerType = String(item.chgerType ?? "02").padStart(2, "0");
  const fallbackOutput = chgerType === "02" || chgerType === "08" ? 7 : 50;

  return {
    statId: String(item.statId ?? ""),
    statNm: String(item.statNm ?? "미상 충전소"),
    chgerId: String(item.chgerId ?? "01"),
    chgerType,
    addr: String(item.addr ?? ""),
    location:
      String(item.location ?? "").trim() ||
      String(item.addrDetail ?? "").trim() ||
      "상세 위치 정보 없음",
    lat,
    lng,
    useTime: String(item.useTime ?? "24시간 이용가능").trim() || "24시간 이용가능",
    busiId: String(item.busiId ?? ""),
    busiNm: String(item.busiNm ?? "기타 운영기관").trim() || "기타 운영기관",
    busiCall: String(item.busiCall ?? "-"),
    stat: normalizeStatus(item.stat),
    statUpdDt: String(item.statUpdDt ?? ""),
    output: Number.isFinite(rawOutput) && rawOutput > 0 ? rawOutput : fallbackOutput,
    method: String(item.method ?? "단독").trim() || "단독",
    zcode: String(item.zcode ?? "11").trim(),
    parkingFree: String(item.parkingFree ?? "N").toUpperCase() === "Y" ? "Y" : "N",
    limitYn: String(item.limitYn ?? "N").toUpperCase() === "Y" ? "Y" : "N",
    limitDetail: String(item.limitDetail ?? ""),
    kind: String(item.kind ?? "G0").trim() || "G0",
    kindDetail: item.kindDetail ? String(item.kindDetail) : undefined,
  };
}

function encodeServiceKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  // 이미 URL 인코딩된 키(%2B, %2F, %3D 등 포함)는 그대로 사용하고, 일반 디코딩 키는 인코딩합니다.
  if (/%[0-9A-Fa-f]{2}/.test(trimmed)) {
    return trimmed;
  }
  return encodeURIComponent(trimmed);
}

const liveCache = new Map<string, { items: EvChargerItem[]; expiresAt: number }>();
const LIVE_CACHE_TTL_MS = 60_000;
const LIVE_TIMEOUT_MS = 15_000;

export interface ServerApiMeta {
  hasApiKey: boolean;
  maskedKey: string | null;
  hasKakaoMapsKey: boolean;
  maskedKakaoMapsKey: string | null;
  cacheEntryCount: number;
  cachedRegions: string[];
  cacheTtlSeconds: number;
  timeoutSeconds: number;
  endpoint: string;
}

function maskKey(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.length > 10
    ? `${trimmed.slice(0, 6)}••••••••${trimmed.slice(-4)}`
    : `${trimmed.slice(0, 2)}••••`;
}

export function getServerApiMeta(): ServerApiMeta {
  const rawKey = (process.env.DATA_GO_KR_API_KEY ?? "").trim();
  const hasApiKey = rawKey.length > 0;
  const maskedKey = maskKey(rawKey);

  const rawKakaoKey = (process.env.NEXT_PUBLIC_KAKAO_MAPS_API_KEY ?? "").trim();
  const hasKakaoMapsKey = rawKakaoKey.length > 0;
  const maskedKakaoMapsKey = maskKey(rawKakaoKey);

  const now = Date.now();
  const activeRegions: string[] = [];
  for (const [regionKey, entry] of liveCache.entries()) {
    if (entry.expiresAt > now) {
      activeRegions.push(regionKey);
    } else {
      liveCache.delete(regionKey);
    }
  }

  return {
    hasApiKey,
    maskedKey,
    hasKakaoMapsKey,
    maskedKakaoMapsKey,
    cacheEntryCount: activeRegions.length,
    cachedRegions: activeRegions,
    cacheTtlSeconds: LIVE_CACHE_TTL_MS / 1000,
    timeoutSeconds: LIVE_TIMEOUT_MS / 1000,
    endpoint: "https://apis.data.go.kr/B552584/EvCharger/getChargerInfo",
  };
}

export function clearLiveCache(): number {
  const cleared = liveCache.size;
  liveCache.clear();
  return cleared;
}

export async function testLiveApiConnection(): Promise<{
  ok: boolean;
  latencyMs: number;
  itemCount: number;
  message: string;
}> {
  const apiKey = (process.env.DATA_GO_KR_API_KEY ?? "").trim();
  if (!apiKey) {
    return {
      ok: false,
      latencyMs: 0,
      itemCount: 0,
      message: ".env.local에 DATA_GO_KR_API_KEY가 설정되어 있지 않습니다.",
    };
  }

  const startedAt = Date.now();
  const encodedKey = encodeServiceKey(apiKey);
  const url = `https://apis.data.go.kr/B552584/EvCharger/getChargerInfo?serviceKey=${encodedKey}&pageNo=1&numOfRows=5&zcode=11&dataType=JSON`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LIVE_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      return {
        ok: false,
        latencyMs,
        itemCount: 0,
        message: `공공데이터 API HTTP ${res.status} 오류가 반환되었습니다.`,
      };
    }

    const json = await res.json();
    const rawItems: RawDataGoKrItem[] =
      json?.items?.item ?? json?.response?.body?.items?.item ?? [];
    const list = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

    return {
      ok: list.length > 0,
      latencyMs,
      itemCount: list.length,
      message:
        list.length > 0
          ? `실시간 API 연결 성공 (${latencyMs}ms, 테스트 샘플 ${list.length}건 수신)`
          : "API 응답은 정상이나 수신된 충전소 항목이 없습니다.",
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const isAbort = err instanceof Error && err.name === "AbortError";
    const reason = isAbort
      ? `공공데이터포털 서버 응답 지연 (타임아웃 ${LIVE_TIMEOUT_MS / 1000}초 초과)`
      : err instanceof Error
      ? err.message
      : "네트워크 오류";
    return {
      ok: false,
      latencyMs,
      itemCount: 0,
      message: `API 연결 테스트 실패: ${reason}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchLiveFromDataGoKr(
  apiKey: string,
  zcode?: string
): Promise<EvChargerItem[]> {
  const regionKey = zcode && zcode !== "all" && REGION_MAP[zcode] ? zcode : "all";
  const cached = liveCache.get(regionKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  const encodedKey = encodeServiceKey(apiKey);
  const params = new URLSearchParams({
    pageNo: "1",
    numOfRows: "300",
    dataType: "JSON",
  });
  if (regionKey !== "all") {
    params.set("zcode", regionKey);
  }

  // serviceKey는 이중 인코딩 방지를 위해 URL 문자열에 직접 조합합니다.
  const url = `https://apis.data.go.kr/B552584/EvCharger/getChargerInfo?serviceKey=${encodedKey}&${params.toString()}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`공공데이터 API HTTP ${res.status}`);
    }

    const json = await res.json();
    const rawItems: RawDataGoKrItem[] =
      json?.items?.item ?? json?.response?.body?.items?.item ?? [];

    const list = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];
    const normalized = list
      .map(normalizeRawItem)
      .filter((item): item is EvChargerItem => item !== null);

    if (normalized.length === 0) {
      throw new Error("공공데이터 API 응답에 표시할 충전소 항목이 없습니다.");
    }

    liveCache.set(regionKey, {
      items: normalized,
      expiresAt: Date.now() + LIVE_CACHE_TTL_MS,
    });

    return normalized;
  } finally {
    clearTimeout(timeout);
  }
}

function applyFilters(items: EvChargerItem[], filters: ChargerFilterParams): EvChargerItem[] {
  const query = (filters.query ?? "").trim().toLowerCase();

  return items.filter((item) => {
    if (filters.zcode && filters.zcode !== "all" && item.zcode !== filters.zcode) {
      return false;
    }

    if (filters.status && filters.status !== "all") {
      const group = STATUS_META[item.stat]?.group ?? "issue";
      if (group !== filters.status) return false;
    }

    if (filters.speed && filters.speed !== "all") {
      const cat: ChargerSpeedCategory = getSpeedCategory(item.output);
      if (cat !== filters.speed) return false;
    }

    if (filters.parkingFree === "Y" && item.parkingFree !== "Y") {
      return false;
    }

    if (filters.kind && filters.kind !== "all" && item.kind !== filters.kind) {
      return false;
    }

    if (query) {
      const haystack = `${item.statNm} ${item.addr} ${item.location} ${item.busiNm}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

function computeAggregations(items: EvChargerItem[]): {
  kpis: DashboardKPIs;
  byRegion: RegionSummary[];
  bySpeed: SpeedSummary[];
  byOperator: OperatorSummary[];
} {
  const stationIds = new Set<string>();
  let availableCount = 0;
  let chargingCount = 0;
  let issueCount = 0;
  let freeParkingCount = 0;
  let fastChargerCount = 0;
  let ultraFastCount = 0;

  const regionMap = new Map<string, RegionSummary>();
  const operatorMap = new Map<string, OperatorSummary>();
  const speedCounts: Record<ChargerSpeedCategory, number> = {
    ultrafast: 0,
    fast: 0,
    slow: 0,
  };

  for (const item of items) {
    stationIds.add(item.statId || `${item.statNm}-${item.lat}-${item.lng}`);

    const group = STATUS_META[item.stat]?.group ?? "issue";
    if (group === "available") availableCount += 1;
    else if (group === "charging") chargingCount += 1;
    else issueCount += 1;

    if (item.parkingFree === "Y") freeParkingCount += 1;

    const speedCat = getSpeedCategory(item.output);
    speedCounts[speedCat] += 1;
    if (speedCat === "ultrafast") {
      ultraFastCount += 1;
      fastChargerCount += 1;
    } else if (speedCat === "fast") {
      fastChargerCount += 1;
    }

    // Region summary
    const regInfo = REGION_MAP[item.zcode] ?? {
      name: `기타(${item.zcode})`,
      shortName: item.zcode,
    };
    let reg = regionMap.get(item.zcode);
    if (!reg) {
      reg = {
        zcode: item.zcode,
        name: regInfo.name,
        shortName: regInfo.shortName,
        total: 0,
        available: 0,
        charging: 0,
        unavailable: 0,
        freeParking: 0,
        fastCount: 0,
      };
      regionMap.set(item.zcode, reg);
    }
    reg.total += 1;
    if (group === "available") reg.available += 1;
    else if (group === "charging") reg.charging += 1;
    else reg.unavailable += 1;
    if (item.parkingFree === "Y") reg.freeParking += 1;
    if (speedCat !== "slow") reg.fastCount += 1;

    // Operator summary
    let op = operatorMap.get(item.busiNm);
    if (!op) {
      op = { busiNm: item.busiNm, total: 0, available: 0 };
      operatorMap.set(item.busiNm, op);
    }
    op.total += 1;
    if (group === "available") op.available += 1;
  }

  const totalChargers = items.length;
  const availabilityRate =
    totalChargers > 0 ? Math.round((availableCount / totalChargers) * 1000) / 10 : 0;
  const utilizationRate =
    totalChargers > 0 ? Math.round((chargingCount / totalChargers) * 1000) / 10 : 0;

  const byRegion = Array.from(regionMap.values()).sort((a, b) => b.total - a.total);

  const bySpeed: SpeedSummary[] = [
    { key: "ultrafast", label: "초급속 (200kW+)", count: speedCounts.ultrafast, color: "#2563eb" },
    { key: "fast", label: "급속 (50~100kW)", count: speedCounts.fast, color: "#10b981" },
    { key: "slow", label: "완속 (7kW)", count: speedCounts.slow, color: "#94a3b8" },
  ];

  const byOperator = Array.from(operatorMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  return {
    kpis: {
      totalChargers,
      totalStations: stationIds.size,
      availableCount,
      chargingCount,
      issueCount,
      availabilityRate,
      utilizationRate,
      freeParkingCount,
      fastChargerCount,
      ultraFastCount,
    },
    byRegion,
    bySpeed,
    byOperator,
  };
}

export function getInstantDashboardSnapshot(): {
  data: ChargersApiResponse;
  needsLiveSync: boolean;
} {
  const apiKey = (process.env.DATA_GO_KR_API_KEY ?? "").trim();
  const hasApiKey = apiKey.length > 0;
  const cached = liveCache.get("all");
  const hasFreshLiveCache = Boolean(cached && cached.expiresAt > Date.now());

  const rawItems = hasFreshLiveCache && cached ? cached.items : SAMPLE_CHARGERS;
  const source: "live" | "sample" = hasFreshLiveCache ? "live" : "sample";
  const { kpis, byRegion, bySpeed, byOperator } = computeAggregations(rawItems);

  return {
    needsLiveSync: hasApiKey && !hasFreshLiveCache,
    data: {
      source,
      hasApiKey,
      fetchedAt: new Date().toISOString(),
      totalBeforeFilter: rawItems.length,
      filteredCount: rawItems.length,
      kpis,
      byRegion,
      bySpeed,
      byOperator,
      items: rawItems,
    },
  };
}

export async function getChargersDashboardData(
  filters: ChargerFilterParams
): Promise<ChargersApiResponse> {
  const apiKey = (process.env.DATA_GO_KR_API_KEY ?? "").trim();
  const hasApiKey = apiKey.length > 0;
  const forceSample = filters.mode === "sample";

  let rawItems: EvChargerItem[] = SAMPLE_CHARGERS;
  let source: "live" | "sample" = "sample";
  let notice: string | undefined;

  if (hasApiKey && !forceSample) {
    try {
      rawItems = await fetchLiveFromDataGoKr(apiKey, filters.zcode);
      source = "live";
    } catch (err) {
      const reason = err instanceof Error ? err.message : "네트워크 오류";
      rawItems = SAMPLE_CHARGERS;
      source = "sample";
      notice = `실시간 공공데이터 API 호출에 실패하여 샘플 데이터로 전환했습니다 (${reason}).`;
    }
  } else if (!hasApiKey) {
    notice =
      "현재 샘플 데이터 모드입니다. .env.local에 DATA_GO_KR_API_KEY를 입력하면 한국환경공단 실시간 공공데이터가 자동 연동됩니다.";
  } else if (forceSample) {
    notice = "사용자가 샘플 데이터 모드를 선택했습니다.";
  }

  const filtered = applyFilters(rawItems, filters);
  const { kpis, byRegion, bySpeed, byOperator } = computeAggregations(filtered);

  return {
    source,
    hasApiKey,
    notice,
    fetchedAt: new Date().toISOString(),
    totalBeforeFilter: rawItems.length,
    filteredCount: filtered.length,
    kpis,
    byRegion,
    bySpeed,
    byOperator,
    items: filtered,
  };
}
