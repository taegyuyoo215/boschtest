"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  LayoutDashboard,
  Settings,
  Shield,
  Zap,
} from "lucide-react";

interface SideNavProps {
  source?: "live" | "sample";
  externalOpenSignal?: number;
}

export function SideNav({ source, externalOpenSignal }: SideNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedAtRef = useRef<number>(0);

  const isDashboard = pathname === "/";
  const isSettings = pathname.startsWith("/settings");

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearCloseTimer();
    openedAtRef.current = Date.now();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 140);
  };

  useEffect(() => {
    if (externalOpenSignal && externalOpenSignal > 0) {
      clearCloseTimer();
      openedAtRef.current = Date.now();
      setOpen(true);
    }
  }, [externalOpenSignal]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  // Close drawer smoothly on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const navItems = [
    {
      href: "/",
      label: "대시보드",
      description: "전국 충전소·주차장 현황",
      icon: LayoutDashboard,
      active: isDashboard,
    },
    {
      href: "/settings",
      label: "관리자 설정",
      description: "API 연동·캐시·PIN 관리",
      icon: Settings,
      active: isSettings,
    },
  ];

  return (
    <>
      {/* Left Edge Hover Trigger Strip (visible subtle pull handle when hidden) */}
      <div
        onMouseEnter={handleMouseEnter}
        aria-label="좌측 네비게이션 열기 영역"
        data-testid="sidenav-trigger-zone"
        className={`fixed inset-y-0 left-0 z-40 w-4 transition-opacity duration-200 ${
          open ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        {/* Subtle vertical pull-tab indicator */}
        <div className="fixed top-1/2 -translate-y-1/2 left-0 flex items-center justify-center w-5 h-16 rounded-r-xl bg-white/95 border border-l-0 border-slate-200/90 shadow-md text-slate-400 hover:text-emerald-600 hover:w-6 transition-all cursor-pointer">
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Subtle Dim Backdrop when open */}
      <div
        onClick={() => setOpen(false)}
        onMouseMove={() => {
          if (open && Date.now() - openedAtRef.current > 350) {
            handleMouseLeave();
          }
        }}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-900/15 backdrop-blur-[1px] transition-opacity duration-200 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Sliding Left Navigation Sidebar */}
      <aside
        aria-label="좌측 주 메뉴"
        data-testid="left-sidenav"
        data-open={open ? "true" : "false"}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/90 shadow-2xl flex flex-col justify-between transition-transform duration-200 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Sidebar Brand Header */}
          <div className="h-16 px-5 border-b border-slate-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-slate-900 truncate">
                EV Charge Korea
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                공공데이터 대시보드
              </p>
            </div>
          </div>

          {/* Navigation Menu Links */}
          <nav className="p-3 space-y-1.5">
            <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              메뉴
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
                    item.active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      item.active
                        ? "bg-white/15 text-emerald-300"
                        : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight">
                      {item.label}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 truncate ${
                        item.active ? "text-slate-300" : "text-slate-400"
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom Status Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-2">
          {source && (
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">데이터 연결</span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  source === "live" ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    source === "live" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                  }`}
                />
                {source === "live" ? "실시간 API" : "샘플 모드"}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
            <Shield className="w-3 h-3 shrink-0" />
            <span>마우스를 벗어나면 메뉴가 자동으로 숨겨집니다</span>
          </div>
        </div>
      </aside>
    </>
  );
}
