"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHARGER_TYPE_MAP,
  ChargersApiResponse,
  EvChargerItem,
  FACILITY_KIND_MAP,
  formatStatUpdDt,
  getSpeedLabel,
  REGION_MAP,
  STATUS_META,
} from "@/types/charger";
import { TopNav } from "@/components/TopNav";
import { KakaoChargerMap } from "@/components/KakaoChargerMap";
import { DashboardCharts } from "@/components/DashboardCharts";
import { StationTable } from "@/components/StationTable";
import { DataSourceMode, loadDashboardPrefs } from "@/lib/dashboardPrefs";
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  ParkingCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Zap,
} from "lucide-react";

interface EvDashboardClientProps {
  initialData: ChargersApiResponse;
  needsInitialLiveSync?: boolean;
  kakaoMapsApiKey?: string;
}

export function EvDashboardClient({
  initialData,
  needsInitialLiveSync = false,
  kakaoMapsApiKey = "",
}: EvDashboardClientProps) {
  const [data, setData] = useState<ChargersApiResponse>(initialData);
  const [loading, setLoading] = useState(needsInitialLiveSync);

  // Filter states
  const [zcode, setZcode] = useState("all");
  const [status, setStatus] = useState("all");
  const [speed, setSpeed] = useState("all");
  const [kind, setKind] = useState("all");
  const [parkingFreeOnly, setParkingFreeOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Admin-configured runtime preferences
  const [dataMode, setDataMode] = useState<DataSourceMode>("auto");
  const [autoRefreshSec, setAutoRefreshSec] = useState<number>(0);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  // Selected station
  const [selectedStation, setSelectedStation] = useState<EvChargerItem | null>(
    initialData.items[0] ?? null
  );
  const isFirstRender = useRef(true);

  // Load admin preferences saved in /settings
  useEffect(() => {
    const prefs = loadDashboardPrefs();
    setDataMode(prefs.dataMode);
    setAutoRefreshSec(prefs.autoRefreshSec);
    if (prefs.defaultZcode && prefs.defaultZcode !== "all") {
      setZcode(prefs.defaultZcode);
    }
    setPrefsLoaded(true);
  }, []);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (zcode !== "all") params.set("zcode", zcode);
      if (status !== "all") params.set("status", status);
      if (speed !== "all") params.set("speed", speed);
      if (kind !== "all") params.set("kind", kind);
      if (parkingFreeOnly) params.set("parkingFree", "Y");
      if (debouncedQuery.trim()) params.set("query", debouncedQuery.trim());
      if (dataMode === "sample") params.set("mode", "sample");

      const res = await fetch(`/api/chargers?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("API fetch failed");
      const json: ChargersApiResponse = await res.json();
      setData(json);

      setSelectedStation((prev) => {
        if (!prev) return json.items[0] ?? null;
        const stillExists = json.items.find(
          (i) => i.statId === prev.statId && i.chgerId === prev.chgerId
        );
        return stillExists ?? json.items[0] ?? null;
      });
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
    } finally {
      setLoading(false);
    }
  }, [zcode, status, speed, kind, parkingFreeOnly, debouncedQuery, dataMode]);

  useEffect(() => {
    if (!prefsLoaded) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (needsInitialLiveSync && dataMode !== "sample") {
        fetchDashboard();
      } else {
        setLoading(false);
      }
      return;
    }
    fetchDashboard();
  }, [fetchDashboard, prefsLoaded, needsInitialLiveSync, dataMode]);

  // Optional auto-refresh timer configured by admin
  useEffect(() => {
    if (!autoRefreshSec || autoRefreshSec <= 0) return;
    const id = setInterval(() => {
      fetchDashboard();
    }, autoRefreshSec * 1000);
    return () => clearInterval(id);
  }, [autoRefreshSec, fetchDashboard]);

  const hasActiveFilters =
    zcode !== "all" ||
    status !== "all" ||
    speed !== "all" ||
    kind !== "all" ||
    parkingFreeOnly ||
    searchInput.trim().length > 0;

  const resetFilters = () => {
    setZcode("all");
    setStatus("all");
    setSpeed("all");
    setKind("all");
    setParkingFreeOnly(false);
    setSearchInput("");
    setDebouncedQuery("");
  };

  const formattedFetchedTime = useMemo(() => {
    try {
      const d = new Date(data.fetchedAt);
      return d.toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return "-";
    }
  }, [data.fetchedAt]);

  const selectedKey = selectedStation
    ? `${selectedStation.statId}-${selectedStation.chgerId}`
    : null;

  const { kpis } = data;
  const fastRatio =
    kpis.totalChargers > 0
      ? Math.round((kpis.fastChargerCount / kpis.totalChargers) * 100)
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Shared Top Navigation */}
      <TopNav
        source={data.source}
        rightSlot={
          <>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-xs text-slate-500 mr-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              갱신 {formattedFetchedTime}
            </span>
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">새로고침</span>
            </button>
          </>
        }
      />

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Filter Toolbar */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="충전소명, 주소, 운영기관 검색 (예: 판교, 휴게소, E-pit)"
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              />
            </div>

            {/* Region Select */}
            <select
              value={zcode}
              onChange={(e) => setZcode(e.target.value)}
              aria-label="시도 선택"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">전국 전체 지역</option>
              {Object.entries(REGION_MAP).map(([code, info]) => (
                <option key={code} value={code}>
                  {info.name}
                </option>
              ))}
            </select>

            {/* Speed Select */}
            <select
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              aria-label="충전 속도 선택"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">모든 충전 속도</option>
              <option value="ultrafast">초급속 (200kW+)</option>
              <option value="fast">급속 (50~100kW)</option>
              <option value="slow">완속 (7kW)</option>
            </select>

            {/* Facility Kind Select */}
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              aria-label="시설 구분 선택"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">모든 시설 유형</option>
              {Object.entries(FACILITY_KIND_MAP).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>

            {/* Free Parking Toggle */}
            <button
              type="button"
              onClick={() => setParkingFreeOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                parkingFreeOnly
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <ParkingCircle className="w-3.5 h-3.5" />
              무료주차만
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                초기화
              </button>
            )}
          </div>

          {/* Status Segmented Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: "전체 상태" },
                { key: "available", label: "충전대기 (즉시가능)", dot: "bg-emerald-500" },
                { key: "charging", label: "충전중", dot: "bg-amber-500" },
                { key: "issue", label: "점검·통신이상", dot: "bg-rose-500" },
              ].map((tab) => {
                const active = status === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatus(tab.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    {tab.dot && <span className={`w-1.5 h-1.5 rounded-full ${tab.dot}`} />}
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-slate-500">
              필터 결과 <strong className="text-slate-900">{data.filteredCount}</strong>기 / 전체{" "}
              {data.totalBeforeFilter}기
            </span>
          </div>
        </section>

        {/* 4 KPI Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Total */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">조회 충전기 현황</span>
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {kpis.totalChargers}
              </span>
              <span className="text-xs font-medium text-slate-500">
                기 ({kpis.totalStations}개소)
              </span>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>급속·초급속 비중</span>
                <span className="font-semibold text-blue-600">{fastRatio}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all"
                  style={{ width: `${fastRatio}%` }}
                />
              </div>
            </div>
          </div>

          {/* KPI 2: Available */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">즉시 충전 가능</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-emerald-600 tabular-nums">
                {kpis.availableCount}
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                가용률 {kpis.availabilityRate}%
              </span>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>초급속(200kW+) 보유</span>
                <span className="font-semibold text-slate-700">{kpis.ultraFastCount}기</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${kpis.availabilityRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* KPI 3: Charging */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">현재 충전 중</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <BatteryCharging className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-amber-600 tabular-nums">
                {kpis.chargingCount}
              </span>
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                이용률 {kpis.utilizationRate}%
              </span>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>실시간 점유율</span>
                <span className="font-semibold text-slate-700">{kpis.utilizationRate}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all"
                  style={{ width: `${kpis.utilizationRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* KPI 4: Free Parking & Alerts */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">무료 주차 지원</span>
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ParkingCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {kpis.freeParkingCount}
              </span>
              <span className="text-xs text-slate-500">기 무료주차</span>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                점검·통신이상
              </span>
              <span className="font-semibold text-rose-600">{kpis.issueCount}기</span>
            </div>
          </div>
        </section>

        {/* Map + Selected Station Detail Panel */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7">
            <KakaoChargerMap
              items={data.items}
              selectedStation={selectedStation}
              selectedZcode={zcode}
              kakaoAppKey={kakaoMapsApiKey}
              onSelectStation={(item) => setSelectedStation(item)}
              onSelectRegion={(code) => setZcode(code)}
            />
          </div>

          {/* Right Detail Panel */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">선택 충전소 상세 정보</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  지도 핀 또는 하단 목록을 클릭해 상세 제원을 확인하세요
                </p>
              </div>
              {selectedStation && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    (STATUS_META[selectedStation.stat] ?? STATUS_META["9"]).badgeClass
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      backgroundColor: (
                        STATUS_META[selectedStation.stat] ?? STATUS_META["9"]
                      ).dotColor,
                    }}
                  />
                  {(STATUS_META[selectedStation.stat] ?? STATUS_META["9"]).label}
                </span>
              )}
            </div>

            {selectedStation ? (
              <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  {/* Title & Address */}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {REGION_MAP[selectedStation.zcode]?.name ?? selectedStation.zcode}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-semibold">
                        {FACILITY_KIND_MAP[selectedStation.kind] ?? "기타시설"}
                      </span>
                      {selectedStation.parkingFree === "Y" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          <ParkingCircle className="w-3 h-3" />
                          무료주차
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {selectedStation.statNm}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        {selectedStation.addr}
                        {selectedStation.location && (
                          <span className="text-slate-400"> · {selectedStation.location}</span>
                        )}
                      </span>
                    </p>
                  </div>

                  {/* Specs Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <span className="text-[11px] text-slate-500">충전 출력 / 방식</span>
                      <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1">
                        <Zap className="w-4 h-4 text-blue-600" />
                        {getSpeedLabel(selectedStation.output)}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {selectedStation.method} 충전
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <span className="text-[11px] text-slate-500">커넥터 타입</span>
                      <p className="text-sm font-bold text-slate-900 mt-1">
                        {CHARGER_TYPE_MAP[selectedStation.chgerType] ?? selectedStation.chgerType}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        충전기 ID #{selectedStation.chgerId}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <span className="text-[11px] text-slate-500">이용 가능 시간</span>
                      <p className="text-xs font-semibold text-slate-800 mt-1">
                        {selectedStation.useTime}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {selectedStation.limitYn === "Y"
                          ? `제한: ${selectedStation.limitDetail || "외부인 제한"}`
                          : "외부 개방 (제한 없음)"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                      <span className="text-[11px] text-slate-500">운영기관 · 고객센터</span>
                      <p className="text-xs font-semibold text-slate-800 mt-1">
                        {selectedStation.busiNm}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {selectedStation.busiCall}
                      </p>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="rounded-xl border border-slate-100 px-3.5 py-2.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      좌표: {selectedStation.lat.toFixed(4)}, {selectedStation.lng.toFixed(4)}
                    </span>
                    <span>상태 갱신: {formatStatUpdDt(selectedStation.statUpdDt)}</span>
                  </div>
                </div>

                {/* External Navigation Links */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <a
                    href={`https://map.kakao.com/link/to/${encodeURIComponent(
                      selectedStation.statNm
                    )},${selectedStation.lat},${selectedStation.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-300/90 hover:bg-amber-300 text-slate-900 text-xs font-bold transition-colors"
                  >
                    카카오맵 길찾기
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://map.naver.com/p/search/${encodeURIComponent(
                      selectedStation.addr || selectedStation.statNm
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                  >
                    네이버지도 보기
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <MapPin className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-sm font-medium">선택된 충전소가 없습니다.</p>
                <p className="text-xs mt-1">필터를 완화하거나 충전소를 선택해 주세요.</p>
              </div>
            )}
          </div>
        </section>

        {/* Analytics Charts Row */}
        <section>
          <DashboardCharts
            byRegion={data.byRegion}
            bySpeed={data.bySpeed}
            byOperator={data.byOperator}
            onSelectRegion={(code) => setZcode(code === zcode ? "all" : code)}
          />
        </section>

        {/* Full Data Table */}
        <section>
          <StationTable
            items={data.items}
            selectedStationKey={selectedKey}
            onSelectStation={(item) => setSelectedStation(item)}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            데이터 출처: 공공데이터포털(data.go.kr) · 한국환경공단 전기자동차 충전소 정보 API
          </span>
          <span>EV Charge Korea</span>
        </div>
      </footer>
    </div>
  );
}
