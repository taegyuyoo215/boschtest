import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "전국 전기차 충전소 · 주차장 현황 대시보드",
  description:
    "공공데이터포털(한국환경공단) 전기자동차 충전소 정보 API를 활용한 실시간 전국 충전소 및 무료주차 현황 시각화 대시보드",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
