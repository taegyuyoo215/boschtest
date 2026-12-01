"use client";

import React, { useMemo, useState } from "react";
import {
  CHARGER_TYPE_MAP,
  EvChargerItem,
  FACILITY_KIND_MAP,
  formatStatUpdDt,
  getSpeedLabel,
  REGION_MAP,
  STATUS_META,
} from "@/types/charger";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ParkingCircle,
  Zap,
} from "lucide-react";

interface StationTableProps {
  items: EvChargerItem[];
  selectedStationKey: string | null;
  onSelectStation: (item: EvChargerItem) => void;
}

type SortField = "statNm" | "output" | "stat" | "parkingFree";

export function StationTable({
  items,
  selectedStationKey,
  onSelectStation,
}: StationTableProps) {
  const [sortField, setSortField] = useState<SortField>("output");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const sortedItems = useMemo(() => {
    const copy = [...items];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === "output") {
        cmp = a.output - b.output;
      } else if (sortField === "statNm") {
        cmp = a.statNm.localeCompare(b.statNm, "ko");
      } else if (sortField === "stat") {
        // 충전대기(2) -> 충전중(3) -> 기타 순
        const order = (s: string) => (s === "2" ? 0 : s === "3" ? 1 : 2);
        cmp = order(a.stat) - order(b.stat);
      } else if (sortField === "parkingFree") {
        cmp = (a.parkingFree === "Y" ? 1 : 0) - (b.parkingFree === "Y" ? 1 : 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [items, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleItems = sortedItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "statNm" || field === "stat" ? "asc" : "desc");
    }
    setPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      "지역",
      "충전소명",
      "충전기ID",
      "상태",
      "출력(kW)",
      "충전기타입",
      "무료주차",
      "시설구분",
      "운영기관",
      "주소",
      "상세위치",
      "이용시간",
      "갱신일시",
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = sortedItems.map((item) =>
      [
        REGION_MAP[item.zcode]?.shortName ?? item.zcode,
        item.statNm,
        item.chgerId,
        STATUS_META[item.stat]?.label ?? "미확인",
        item.output,
        CHARGER_TYPE_MAP[item.chgerType] ?? item.chgerType,
        item.parkingFree === "Y" ? "무료" : "유료/미확인",
        FACILITY_KIND_MAP[item.kind] ?? "기타",
        item.busiNm,
        item.addr,
        item.location,
        item.useTime,
        formatStatUpdDt(item.statUpdDt),
      ]
        .map(escapeCsv)
        .join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ev-chargers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            충전소 · 주차장 상세 목록
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            검색 결과 총 <strong className="text-slate-700">{items.length}</strong>기 · 행을
            클릭하면 상단 지도와 상세 패널에 포커스됩니다
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={items.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          CSV 내보내기
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th className="py-3 px-4">지역</th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort("statNm")}
                  className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  충전소명 / 주소
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort("stat")}
                  className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  상태
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort("output")}
                  className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  충전 출력 · 커넥터
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort("parkingFree")}
                  className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                >
                  주차 · 시설
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">운영기관</th>
              <th className="py-3 px-4 text-right">지도</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {visibleItems.length > 0 ? (
              visibleItems.map((item) => {
                const key = `${item.statId}-${item.chgerId}`;
                const isSelected = selectedStationKey === key;
                const statusMeta = STATUS_META[item.stat] ?? STATUS_META["9"];
                const kakaoUrl = `https://map.kakao.com/link/map/${encodeURIComponent(
                  item.statNm
                )},${item.lat},${item.lng}`;

                return (
                  <tr
                    key={key}
                    onClick={() => onSelectStation(item)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-emerald-50/60" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                        {REGION_MAP[item.zcode]?.shortName ?? item.zcode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 min-w-[230px]">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <span>{item.statNm}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          #{item.chgerId}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[300px]">
                        {item.addr}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusMeta.badgeClass}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: statusMeta.dotColor }}
                        />
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 inline-flex items-center gap-1">
                        <Zap
                          className={`w-3.5 h-3.5 ${
                            item.output >= 200
                              ? "text-blue-600"
                              : item.output >= 50
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }`}
                        />
                        {getSpeedLabel(item.output)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {CHARGER_TYPE_MAP[item.chgerType] ?? item.chgerType} · {item.method}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {item.parkingFree === "Y" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-[11px]">
                            <ParkingCircle className="w-3 h-3" />
                            무료주차
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px]">
                            유료주차
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {FACILITY_KIND_MAP[item.kind] ?? "기타시설"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-700">{item.busiNm}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {formatStatUpdDt(item.statUpdDt)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <a
                        href={kakaoUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        카카오맵
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-slate-400">
                  조건에 일치하는 충전소가 없습니다. 필터를 초기화해 보세요.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-600">
          <span>
            전체 {sortedItems.length}건 중 {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sortedItems.length)}건 표시
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="이전 페이지"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 font-semibold text-slate-800">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              aria-label="다음 페이지"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
