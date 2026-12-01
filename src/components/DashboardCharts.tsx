"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { OperatorSummary, RegionSummary, SpeedSummary } from "@/types/charger";
import { BarChart3, Building2, Gauge } from "lucide-react";

interface DashboardChartsProps {
  byRegion: RegionSummary[];
  bySpeed: SpeedSummary[];
  byOperator: OperatorSummary[];
  onSelectRegion: (zcode: string) => void;
}

export function DashboardCharts({
  byRegion,
  bySpeed,
  byOperator,
  onSelectRegion,
}: DashboardChartsProps) {
  const totalSpeedCount = bySpeed.reduce((acc, s) => acc + s.count, 0);
  const topRegions = byRegion.slice(0, 10);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 1. 지역별 충전기 현황 Stacked Bar */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              지역별 충전기 가동 현황
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              막대를 클릭하면 해당 지역으로 필터링됩니다
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-emerald-500" />
              대기
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-amber-400" />
              충전중
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-rose-400" />
              점검
            </span>
          </div>
        </div>

        <div className="h-[250px] w-full">
          {topRegions.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topRegions}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                onClick={(state) => {
                  const payload = state?.activePayload?.[0]?.payload as
                    | RegionSummary
                    | undefined;
                  if (payload?.zcode) {
                    onSelectRegion(payload.zcode);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="shortName"
                  tick={{ fontSize: 12, fill: "#475569" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="available"
                  name="충전대기"
                  stackId="a"
                  fill="#10b981"
                  radius={[0, 0, 0, 0]}
                  className="cursor-pointer"
                />
                <Bar
                  dataKey="charging"
                  name="충전중"
                  stackId="a"
                  fill="#fbbf24"
                  radius={[0, 0, 0, 0]}
                  className="cursor-pointer"
                />
                <Bar
                  dataKey="unavailable"
                  name="점검·장애"
                  stackId="a"
                  fill="#fb7185"
                  radius={[4, 4, 0, 0]}
                  className="cursor-pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              표시할 지역 데이터가 없습니다.
            </div>
          )}
        </div>
      </div>

      {/* 2. 충전 속도별 분포 Donut Chart */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col">
        <div className="mb-2">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Gauge className="w-4 h-4 text-blue-600" />
            출력 속도별 비율
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">초급속 · 급속 · 완속 분포</p>
        </div>

        <div className="relative h-[180px] w-full flex-1">
          {totalSpeedCount > 0 ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={bySpeed}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={74}
                    paddingAngle={3}
                  >
                    {bySpeed.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [`${value}기`, "충전기 수"]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900">
                  {totalSpeedCount}
                </span>
                <span className="text-[11px] text-slate-400">총 충전기</span>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              데이터 없음
            </div>
          )}
        </div>

        <div className="space-y-1.5 mt-2 pt-3 border-t border-slate-100">
          {bySpeed.map((s) => {
            const pct =
              totalSpeedCount > 0
                ? Math.round((s.count / totalSpeedCount) * 100)
                : 0;
            return (
              <div key={s.key} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-slate-600">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.label}
                </span>
                <span className="font-semibold text-slate-800">
                  {s.count}기{" "}
                  <span className="text-slate-400 font-normal">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. 운영기관별 현황 Horizontal Bars */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            운영기관별 현황
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">전체 대비 즉시 충전 가능 비율</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {byOperator.length > 0 ? (
            byOperator.map((op) => {
              const maxTotal = byOperator[0]?.total || 1;
              const widthPct = Math.max(8, Math.round((op.total / maxTotal) * 100));
              const availWidthPct =
                op.total > 0 ? Math.round((op.available / op.total) * 100) : 0;

              return (
                <div key={op.busiNm}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 truncate max-w-[130px]">
                      {op.busiNm}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      <strong className="text-emerald-600">{op.available}</strong> /{" "}
                      {op.total}기
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-300 rounded-full relative overflow-hidden"
                      style={{ width: `${widthPct}%` }}
                    >
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${availWidthPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              운영기관 데이터가 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
