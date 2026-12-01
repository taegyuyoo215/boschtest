"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TopNav } from "@/components/TopNav";
import { ServerApiMeta } from "@/lib/evApi";
import {
  DashboardPreferences,
  DEFAULT_PREFS,
  getSavedAdminPin,
  isAdminSessionUnlocked,
  loadDashboardPrefs,
  saveDashboardPrefs,
  setAdminSessionUnlocked,
  setSavedAdminPin,
} from "@/lib/dashboardPrefs";
import { REGION_MAP } from "@/types/charger";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  RefreshCw,
  Save,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Unlock,
} from "lucide-react";

interface AdminSettingsClientProps {
  initialMeta: ServerApiMeta;
}

interface ConnectionTestResult {
  ok: boolean;
  latencyMs: number;
  itemCount: number;
  message: string;
}

export function AdminSettingsClient({ initialMeta }: AdminSettingsClientProps) {
  const [meta, setMeta] = useState<ServerApiMeta>(initialMeta);
  const [prefs, setPrefs] = useState<DashboardPreferences>(DEFAULT_PREFS);
  const [prefsSaved, setPrefsSaved] = useState(false);

  // API diagnostics
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);

  // Env snippet copy
  const [copied, setCopied] = useState(false);
  const [copiedKakao, setCopiedKakao] = useState(false);

  // Admin PIN lock state
  const [savedPin, setSavedPinState] = useState("");
  const [unlocked, setUnlocked] = useState(true);
  const [pinAttempt, setPinAttempt] = useState("");
  const [pinError, setPinError] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [pinStatusMessage, setPinStatusMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loadedPrefs = loadDashboardPrefs();
    setPrefs(loadedPrefs);

    const existingPin = getSavedAdminPin();
    setSavedPinState(existingPin);
    if (existingPin) {
      setUnlocked(isAdminSessionUnlocked());
    } else {
      setUnlocked(true);
    }
    setHydrated(true);
  }, []);

  const handleSavePrefs = () => {
    saveDashboardPrefs(prefs);
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 2000);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/status?test=1", { cache: "no-store" });
      const json = (await res.json()) as {
        meta: ServerApiMeta;
        testResult: ConnectionTestResult;
      };
      if (json.meta) setMeta(json.meta);
      if (json.testResult) setTestResult(json.testResult);
    } catch {
      setTestResult({
        ok: false,
        latencyMs: 0,
        itemCount: 0,
        message: "서버 상태 확인 요청 중 오류가 발생했습니다.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleClearCache = async () => {
    setClearingCache(true);
    setCacheMessage(null);
    try {
      const res = await fetch("/api/admin/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clearCache" }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        cleared?: number;
        meta?: ServerApiMeta;
      };
      if (json.meta) setMeta(json.meta);
      setCacheMessage(
        `서버 캐시 ${json.cleared ?? 0}건을 초기화했습니다. 다음 조회 시 최신 API 데이터를 가져옵니다.`
      );
    } catch {
      setCacheMessage("캐시 초기화 중 오류가 발생했습니다.");
    } finally {
      setClearingCache(false);
    }
  };

  const envSnippet = `DATA_GO_KR_API_KEY=여기에_공공데이터포털_인증키를_입력하세요`;
  const kakaoEnvSnippet = `NEXT_PUBLIC_KAKAO_MAPS_API_KEY=여기에_카카오_JavaScript_키를_입력하세요`;

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(envSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyKakaoEnv = async () => {
    try {
      await navigator.clipboard.writeText(kakaoEnvSnippet);
      setCopiedKakao(true);
      setTimeout(() => setCopiedKakao(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinAttempt.trim() === savedPin) {
      setAdminSessionUnlocked(true);
      setUnlocked(true);
      setPinAttempt("");
      setPinError("");
    } else {
      setPinError("관리자 PIN이 일치하지 않습니다.");
    }
  };

  const handleSetPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPinInput.trim();
    if (!/^\d{4,8}$/.test(cleaned)) {
      setPinStatusMessage("PIN은 숫자 4~8자리로 입력해 주세요.");
      return;
    }
    setSavedAdminPin(cleaned);
    setSavedPinState(cleaned);
    setNewPinInput("");
    setPinStatusMessage("관리자 PIN 잠금이 활성화되었습니다.");
  };

  const handleDisablePin = () => {
    setSavedAdminPin("");
    setSavedPinState("");
    setPinStatusMessage("관리자 PIN 잠금이 해제되었습니다.");
  };

  const handleLockNow = () => {
    setAdminSessionUnlocked(false);
    setUnlocked(false);
  };

  // PIN Lock Gate View (only when a PIN has been enabled by admin)
  if (hydrated && savedPin && !unlocked) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <TopNav source={meta.hasApiKey ? "live" : "sample"} />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-7 space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-lg font-bold text-slate-900">관리자 인증 필요</h1>
              <p className="text-xs text-slate-500 mt-1">
                API 연동 정보 및 시스템 설정은 관리자 PIN 입력 후 접근할 수 있습니다.
              </p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                value={pinAttempt}
                onChange={(e) => {
                  setPinAttempt(e.target.value);
                  setPinError("");
                }}
                placeholder="관리자 PIN 입력 (4~8자리 숫자)"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                autoFocus
              />
              {pinError && (
                <p className="text-xs text-rose-600 text-center font-medium">{pinError}</p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                잠금 해제
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                대시보드로 돌아가기
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <TopNav
        source={meta.hasApiKey && prefs.dataMode !== "sample" ? "live" : "sample"}
        rightSlot={
          <div className="flex items-center gap-2">
            {savedPin && (
              <button
                type="button"
                onClick={handleLockNow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                지금 잠그기
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              대시보드 보기
            </Link>
          </div>
        }
      />

      <main className="flex-1 max-w-[1180px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Page Title Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 text-emerald-300 text-[11px] font-semibold mb-2">
              <Shield className="w-3 h-3" />
              관리자 전용 설정
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              API 연동 및 대시보드 관리 설정
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              공공데이터포털 인증키 상태 점검, 캐시 관리, 기본 조회 옵션 및 연동 가이드를 관리합니다.
            </p>
          </div>
        </div>

        {/* Grid Row 1: API Status + Dashboard Preferences */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 1. API Connection Status & Diagnostics */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Server className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    공공데이터 API 연동 상태
                  </h2>
                  <p className="text-xs text-slate-500">
                    한국환경공단 전기자동차 충전소 정보 (서버 프록시)
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  meta.hasApiKey
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                }`}
              >
                {meta.hasApiKey ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    인증키 설정됨
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    인증키 미설정
                  </>
                )}
              </span>
            </div>

            {/* Key & Server Spec Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <span className="text-[11px] text-slate-500">환경변수 키 상태</span>
                <p className="font-mono font-semibold text-slate-900 mt-1">
                  {meta.maskedKey ?? "미설정 (.env.local 필요)"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <span className="text-[11px] text-slate-500">서버 캐시 / 타임아웃</span>
                <p className="font-semibold text-slate-900 mt-1">
                  캐시 {meta.cacheTtlSeconds}초 (활성 {meta.cacheEntryCount}개 지역) · 타임아웃{" "}
                  {meta.timeoutSeconds}초
                </p>
              </div>
              <div className="sm:col-span-2 rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <span className="text-[11px] text-slate-500">연동 업스트림 엔드포인트</span>
                <p className="font-mono text-[11px] text-slate-700 mt-1 break-all">
                  {meta.endpoint}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              >
                <Activity className={`w-3.5 h-3.5 ${testing ? "animate-pulse" : ""}`} />
                {testing ? "연결 테스트 중..." : "실시간 API 연결 테스트"}
              </button>

              <button
                type="button"
                onClick={handleClearCache}
                disabled={clearingCache}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                {clearingCache ? "초기화 중..." : "서버 캐시 초기화"}
              </button>
            </div>

            {/* Test Result / Cache Feedback */}
            {testResult && (
              <div
                className={`rounded-xl px-4 py-3 text-xs flex items-start gap-2.5 ${
                  testResult.ok
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold">{testResult.message}</p>
                </div>
              </div>
            )}

            {cacheMessage && (
              <div className="rounded-xl px-4 py-2.5 bg-slate-100 text-slate-700 text-xs flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{cacheMessage}</span>
              </div>
            )}
          </section>

          {/* 2. Dashboard Runtime Preferences */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    대시보드 동작 설정
                  </h2>
                  <p className="text-xs text-slate-500">
                    대시보드 기본 조회 옵션 및 데이터 소스 제어
                  </p>
                </div>
              </div>

              {/* Data Source Mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-slate-400" />
                  데이터 소스 모드
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      value: "auto" as const,
                      title: "실시간 API 우선",
                      desc: "키가 있으면 실시간 연동",
                    },
                    {
                      value: "sample" as const,
                      title: "샘플 데이터 모드",
                      desc: "시연·테스트용 고정 데이터",
                    },
                  ].map((opt) => {
                    const active = prefs.dataMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, dataMode: opt.value }))}
                        className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{opt.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default Region */}
              <div className="space-y-1.5">
                <label
                  htmlFor="default-zcode"
                  className="text-xs font-semibold text-slate-700 block"
                >
                  대시보드 기본 조회 지역
                </label>
                <select
                  id="default-zcode"
                  value={prefs.defaultZcode}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, defaultZcode: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
                >
                  <option value="all">전국 전체</option>
                  {Object.entries(REGION_MAP).map(([code, info]) => (
                    <option key={code} value={code}>
                      {info.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Auto Refresh */}
              <div className="space-y-1.5">
                <label
                  htmlFor="auto-refresh"
                  className="text-xs font-semibold text-slate-700 block"
                >
                  자동 새로고침 주기
                </label>
                <select
                  id="auto-refresh"
                  value={prefs.autoRefreshSec}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      autoRefreshSec: Number(e.target.value) as 0 | 60 | 300 | 600,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 cursor-pointer"
                >
                  <option value={0}>사용 안 함 (수동 새로고침)</option>
                  <option value={60}>1분마다 자동 갱신</option>
                  <option value={300}>5분마다 자동 갱신</option>
                  <option value={600}>10분마다 자동 갱신</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <span className="text-xs text-emerald-600 font-medium">
                {prefsSaved ? "설정이 저장되었습니다." : ""}
              </span>
              <button
                type="button"
                onClick={handleSavePrefs}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                설정 저장
              </button>
            </div>
          </section>
        </div>

        {/* Grid Row 2: API Setup Guide + Admin PIN Protection */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 3. Public Data API Guide (Moved here from Dashboard Modal) */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  공공데이터포털 API 연동 가이드
                </h2>
                <p className="text-xs text-slate-500">
                  인증키 발급, 환경변수 설정 및 내부 프록시 API 명세
                </p>
              </div>
            </div>

            <ol className="space-y-3.5 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white font-semibold flex items-center justify-center shrink-0 text-[11px]">
                  1
                </span>
                <div>
                  <p className="font-semibold text-slate-900">
                    공공데이터포털 오픈API 활용 신청
                  </p>
                  <p className="mt-0.5">
                    <a
                      href="https://www.data.go.kr/data/15076352/openapi.do"
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium"
                    >
                      한국환경공단_전기자동차 충전소 정보
                      <ExternalLink className="w-3 h-3" />
                    </a>{" "}
                    에서 활용 신청 후 일반 인증키(Decoding 또는 Encoding 키)를 복사합니다.
                  </p>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white font-semibold flex items-center justify-center shrink-0 text-[11px]">
                  2
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900">
                    프로젝트 루트 <code className="px-1.5 py-0.5 rounded bg-slate-100">.env.local</code> 설정
                  </p>
                  <div className="mt-2 rounded-xl bg-slate-900 text-slate-100 p-3 font-mono text-[11px] flex items-center justify-between gap-2">
                    <code className="truncate">{envSnippet}</code>
                    <button
                      type="button"
                      onClick={handleCopyEnv}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-[11px] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          복사
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </li>

              <li className="flex gap-3">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white font-semibold flex items-center justify-center shrink-0 text-[11px]">
                  3
                </span>
                <div>
                  <p className="font-semibold text-slate-900">내부 서버 프록시 엔드포인트</p>
                  <p className="mt-0.5">
                    인증키는 Next.js 서버 라우트(
                    <code className="px-1.5 py-0.5 rounded bg-slate-100">GET /api/chargers</code>
                    )에서만 사용되어 브라우저에 노출되지 않습니다. 지원 파라미터:{" "}
                    <code>zcode</code>, <code>status</code>, <code>speed</code>,{" "}
                    <code>parkingFree</code>, <code>kind</code>, <code>query</code>,{" "}
                    <code>mode</code>.
                  </p>
                </div>
              </li>
            </ol>

            {/* Kakao Maps JavaScript API Section */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    카카오맵 JavaScript API 연동 (지도 엔진)
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {meta.hasKakaoMapsKey
                      ? `연동됨 (${meta.maskedKakaoMapsKey}) · 카카오맵 멀티마커 모드 활성`
                      : "미설정 · 현재 OpenStreetMap 실지도 자동 폴백 중"}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    meta.hasKakaoMapsKey
                      ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
                      : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                  }`}
                >
                  {meta.hasKakaoMapsKey ? "Kakao Map 활성" : "자동 폴백 동작 중"}
                </span>
              </div>

              <ol className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  <a
                    href="https://developers.kakao.com/console/app"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    Kakao Developers 내 애플리케이션
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  에서 앱을 생성하고 <strong>앱 → 플랫폼 키 → JavaScript 키</strong>를 복사합니다.
                </li>
                <li>
                  <strong>플랫폼 키 → JavaScript 키 상세</strong>의{" "}
                  <strong>JavaScript SDK 도메인</strong>에{" "}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100">http://localhost:3000</code>
                  을 등록하고 저장합니다.
                </li>
                <li>
                  좌측 메뉴 <strong>제품 설정 → 카카오맵 → 사용 설정</strong>을{" "}
                  <strong>ON</strong>으로 변경합니다.
                </li>
                <li>
                  아래 항목을{" "}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100">.env.local</code>에
                  입력하고 서버를 재시작하면 즉시 카카오맵으로 전환됩니다.
                </li>
              </ol>

              <div className="rounded-xl bg-slate-900 text-slate-100 p-3 font-mono text-[11px] flex items-center justify-between gap-2">
                <code className="truncate">{kakaoEnvSnippet}</code>
                <button
                  type="button"
                  onClick={handleCopyKakaoEnv}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-[11px] cursor-pointer"
                >
                  {copiedKakao ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      복사됨
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      복사
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* 4. Admin PIN Access Protection */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  {savedPin ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    관리자 페이지 잠금 (PIN)
                  </h2>
                  <p className="text-xs text-slate-500">
                    일반 사용자가 설정 페이지를 열지 못하도록 PIN을 설정합니다
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  savedPin
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {savedPin ? "잠금 활성" : "미설정"}
              </span>
            </div>

            <form onSubmit={handleSetPin} className="space-y-3">
              <div>
                <label
                  htmlFor="admin-pin-input"
                  className="text-xs font-semibold text-slate-700 block mb-1.5"
                >
                  {savedPin ? "새 관리자 PIN으로 변경" : "관리자 PIN 설정 (숫자 4~8자리)"}
                </label>
                <div className="flex gap-2">
                  <input
                    id="admin-pin-input"
                    type="password"
                    inputMode="numeric"
                    value={newPinInput}
                    onChange={(e) => {
                      setNewPinInput(e.target.value);
                      setPinStatusMessage(null);
                    }}
                    placeholder="예: 1234"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    {savedPin ? "변경" : "설정"}
                  </button>
                </div>
              </div>
            </form>

            {savedPin && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLockNow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  잠금 화면 테스트
                </button>
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  PIN 잠금 해제
                </button>
              </div>
            )}

            {pinStatusMessage && (
              <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">
                {pinStatusMessage}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
