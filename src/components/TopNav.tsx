"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SideNav } from "@/components/SideNav";
import { Menu, Zap } from "lucide-react";

interface TopNavProps {
  source?: "live" | "sample";
  rightSlot?: React.ReactNode;
}

export function TopNav({ source, rightSlot }: TopNavProps) {
  const [openSignal, setOpenSignal] = useState(0);

  return (
    <>
      <SideNav source={source} externalOpenSignal={openSignal} />

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left Menu Hover/Click Trigger + Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onMouseEnter={() => setOpenSignal((n) => n + 1)}
              onClick={() => setOpenSignal((n) => n + 1)}
              aria-label="좌측 네비게이션 열기"
              className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>

            <Link href="/" className="flex items-center gap-3 min-w-0 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <Zap className="w-5 h-5 fill-current" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                    EV Charge Korea
                  </span>
                  {source && (
                    <span
                      className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        source === "live"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          source === "live"
                            ? "bg-emerald-500 animate-pulse"
                            : "bg-amber-500"
                        }`}
                      />
                      {source === "live" ? "실시간 연동" : "샘플 모드"}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                  전국 전기차 충전소 · 주차장 현황 대시보드
                </p>
              </div>
            </Link>
          </div>

          {/* Right Slot */}
          <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>
        </div>
      </header>
    </>
  );
}
