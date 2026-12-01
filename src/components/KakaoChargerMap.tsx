"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { EvChargerItem, getSpeedLabel, REGION_MAP, STATUS_META } from "@/types/charger";
import { MapPin } from "lucide-react";

interface KakaoChargerMapProps {
  items: EvChargerItem[];
  selectedStation: EvChargerItem | null;
  selectedZcode: string;
  kakaoAppKey?: string;
  onSelectStation: (item: EvChargerItem) => void;
  onSelectRegion: (zcode: string) => void;
}

interface KakaoLatLng {
  getLat: () => number;
  getLng: () => number;
}

interface KakaoLatLngBounds {
  extend: (latlng: KakaoLatLng) => void;
}

interface KakaoMapInstance {
  setCenter: (latlng: KakaoLatLng) => void;
  setLevel: (level: number) => void;
  panTo: (latlng: KakaoLatLng) => void;
  setBounds: (
    bounds: KakaoLatLngBounds,
    paddingTop?: number,
    paddingRight?: number,
    paddingBottom?: number,
    paddingLeft?: number
  ) => void;
  addControl: (control: unknown, position: number) => void;
}

interface KakaoMarkerInstance {
  setMap: (map: KakaoMapInstance | null) => void;
}

interface KakaoCustomOverlayInstance {
  setMap: (map: KakaoMapInstance | null) => void;
}

interface KakaoMapsNamespace {
  load: (callback: () => void) => void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoLatLngBounds;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number }
  ) => KakaoMapInstance;
  Size: new (width: number, height: number) => unknown;
  Point: new (x: number, y: number) => unknown;
  MarkerImage: new (
    src: string,
    size: unknown,
    options?: { offset?: unknown }
  ) => unknown;
  Marker: new (options: {
    position: KakaoLatLng;
    map?: KakaoMapInstance;
    image?: unknown;
    title?: string;
    zIndex?: number;
  }) => KakaoMarkerInstance;
  CustomOverlay: new (options: {
    position: KakaoLatLng;
    content: string;
    yAnchor?: number;
    zIndex?: number;
    map?: KakaoMapInstance;
  }) => KakaoCustomOverlayInstance;
  MapTypeControl: new () => unknown;
  ZoomControl: new () => unknown;
  ControlPosition: {
    TOPRIGHT: number;
    RIGHT: number;
  };
  event: {
    addListener: (target: unknown, type: string, handler: () => void) => void;
  };
}

declare global {
  interface Window {
    kakao?: {
      maps?: KakaoMapsNamespace;
    };
  }
}

const REGION_CENTER: Record<
  string,
  { lat: number; lng: number; kakaoLevel: number; leafletZoom: number }
> = {
  all: { lat: 36.35, lng: 127.85, kakaoLevel: 12, leafletZoom: 7 },
  "11": { lat: 37.5665, lng: 126.978, kakaoLevel: 8, leafletZoom: 11 },
  "41": { lat: 37.4138, lng: 127.15, kakaoLevel: 10, leafletZoom: 9 },
  "28": { lat: 37.4563, lng: 126.7052, kakaoLevel: 8, leafletZoom: 11 },
  "26": { lat: 35.1796, lng: 129.0756, kakaoLevel: 8, leafletZoom: 11 },
  "27": { lat: 35.8714, lng: 128.6014, kakaoLevel: 8, leafletZoom: 11 },
  "29": { lat: 35.1595, lng: 126.8526, kakaoLevel: 7, leafletZoom: 12 },
  "30": { lat: 36.3504, lng: 127.3845, kakaoLevel: 7, leafletZoom: 12 },
  "31": { lat: 35.5384, lng: 129.3114, kakaoLevel: 8, leafletZoom: 11 },
  "36": { lat: 36.4801, lng: 127.289, kakaoLevel: 7, leafletZoom: 12 },
  "42": { lat: 37.8228, lng: 128.1555, kakaoLevel: 10, leafletZoom: 9 },
  "43": { lat: 36.8, lng: 127.7, kakaoLevel: 10, leafletZoom: 9 },
  "44": { lat: 36.5184, lng: 126.8, kakaoLevel: 10, leafletZoom: 9 },
  "45": { lat: 35.7175, lng: 127.153, kakaoLevel: 10, leafletZoom: 9 },
  "46": { lat: 34.8679, lng: 126.991, kakaoLevel: 10, leafletZoom: 9 },
  "47": { lat: 36.4919, lng: 128.8889, kakaoLevel: 10, leafletZoom: 9 },
  "48": { lat: 35.4606, lng: 128.2132, kakaoLevel: 10, leafletZoom: 9 },
  "50": { lat: 33.389, lng: 126.55, kakaoLevel: 9, leafletZoom: 10 },
};

let kakaoScriptPromise: Promise<KakaoMapsNamespace> | null = null;

function loadKakaoMapsSdk(appKey: string): Promise<KakaoMapsNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR environment"));
  }
  if (window.kakao?.maps?.Map) {
    return Promise.resolve(window.kakao.maps);
  }
  if (kakaoScriptPromise) {
    return kakaoScriptPromise;
  }

  kakaoScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(
      appKey
    )}&autoload=false`;
    script.async = true;
    script.onload = () => {
      if (window.kakao?.maps?.load) {
        window.kakao.maps.load(() => {
          if (window.kakao?.maps) {
            resolve(window.kakao.maps);
          } else {
            reject(new Error("Kakao Maps SDK did not initialize"));
          }
        });
      } else {
        kakaoScriptPromise = null;
        reject(new Error("window.kakao.maps unavailable"));
      }
    };
    script.onerror = () => {
      kakaoScriptPromise = null;
      reject(new Error("Failed to load Kakao Maps SDK"));
    };
    document.head.appendChild(script);
  });

  return kakaoScriptPromise;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createMarkerSvgDataUri(
  fillColor: string,
  isSelected: boolean,
  isUltraFastAvailable: boolean
): { uri: string; size: number } {
  const size = isSelected ? 28 : isUltraFastAvailable ? 22 : 18;
  const center = size / 2;
  const r = isSelected ? 8.5 : isUltraFastAvailable ? 6.5 : 5.5;
  const stroke = isSelected ? "#0f172a" : "#ffffff";
  const strokeWidth = isSelected ? 2.8 : 2;
  const ring = isSelected
    ? `<circle cx="${center}" cy="${center}" r="${center - 1.5}" fill="${fillColor}" fill-opacity="0.24"/>`
    : isUltraFastAvailable
    ? `<circle cx="${center}" cy="${center}" r="${center - 1.5}" fill="none" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="2.5 2"/>`
    : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${ring}<circle cx="${center}" cy="${center}" r="${r}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}"/></svg>`;
  return {
    uri: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    size,
  };
}

export function KakaoChargerMap({
  items,
  selectedStation,
  selectedZcode,
  kakaoAppKey: kakaoAppKeyProp,
  onSelectStation,
  onSelectRegion,
}: KakaoChargerMapProps) {
  const kakaoAppKey = (
    kakaoAppKeyProp ||
    process.env.NEXT_PUBLIC_KAKAO_MAPS_API_KEY ||
    ""
  ).trim();

  const [kakaoReady, setKakaoReady] = useState(false);
  const [kakaoFailed, setKakaoFailed] = useState(false);

  const useNativeKakao = Boolean(kakaoAppKey) && !kakaoFailed;

  const kakaoContainerRef = useRef<HTMLDivElement | null>(null);
  const kakaoMapRef = useRef<KakaoMapInstance | null>(null);
  const kakaoMarkersRef = useRef<KakaoMarkerInstance[]>([]);
  const kakaoOverlayRef = useRef<KakaoCustomOverlayInstance | null>(null);
  const prevZcodeRef = useRef<string>(selectedZcode);

  const leafletContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<import("leaflet").Map | null>(null);
  const leafletLayerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);

  const selectedKey = selectedStation
    ? `${selectedStation.statId}-${selectedStation.chgerId}`
    : null;

  // Separate overlapping chargers at the same station coordinates
  const plottedItems = useMemo(() => {
    const coordCount = new Map<string, number>();
    return items.map((item) => {
      const key = `${item.lat.toFixed(4)},${item.lng.toFixed(4)}`;
      const idx = coordCount.get(key) ?? 0;
      coordCount.set(key, idx + 1);
      const angle = idx * 1.4;
      const offset = idx === 0 ? 0 : 0.00025;
      return {
        item,
        itemKey: `${item.statId}-${item.chgerId}`,
        lat: item.lat + Math.cos(angle) * offset,
        lng: item.lng + Math.sin(angle) * offset,
      };
    });
  }, [items]);

  // 1) Initialize Kakao Maps SDK when NEXT_PUBLIC_KAKAO_MAPS_API_KEY is set
  useEffect(() => {
    if (!kakaoAppKey || kakaoFailed) return;

    let cancelled = false;

    loadKakaoMapsSdk(kakaoAppKey)
      .then((kakaoMaps) => {
        if (cancelled || !kakaoContainerRef.current) return;
        if (!kakaoMapRef.current) {
          const initialRegion = REGION_CENTER[selectedZcode] ?? REGION_CENTER.all;
          const map = new kakaoMaps.Map(kakaoContainerRef.current, {
            center: new kakaoMaps.LatLng(initialRegion.lat, initialRegion.lng),
            level: initialRegion.kakaoLevel,
          });
          map.addControl(
            new kakaoMaps.MapTypeControl(),
            kakaoMaps.ControlPosition.TOPRIGHT
          );
          map.addControl(
            new kakaoMaps.ZoomControl(),
            kakaoMaps.ControlPosition.RIGHT
          );
          kakaoMapRef.current = map;
        }
        setKakaoReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setKakaoFailed(true);
          setKakaoReady(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [kakaoAppKey, kakaoFailed, selectedZcode]);

  // 2) Render markers & info overlay on Kakao Map
  useEffect(() => {
    if (!useNativeKakao || !kakaoReady || !window.kakao?.maps) return;
    const kakaoMaps = window.kakao.maps;
    const map = kakaoMapRef.current;
    if (!map) return;

    // Clear previous markers and overlay
    for (const marker of kakaoMarkersRef.current) {
      marker.setMap(null);
    }
    kakaoMarkersRef.current = [];
    if (kakaoOverlayRef.current) {
      kakaoOverlayRef.current.setMap(null);
      kakaoOverlayRef.current = null;
    }

    const bounds = new kakaoMaps.LatLngBounds();

    for (const { item, itemKey, lat, lng } of plottedItems) {
      const statusMeta = STATUS_META[item.stat] ?? STATUS_META["9"];
      const isSelected = selectedKey === itemKey;
      const isUltraFastAvailable = item.output >= 200 && item.stat === "2";

      const { uri, size } = createMarkerSvgDataUri(
        statusMeta.dotColor,
        isSelected,
        isUltraFastAvailable
      );
      const markerImage = new kakaoMaps.MarkerImage(
        uri,
        new kakaoMaps.Size(size, size),
        { offset: new kakaoMaps.Point(size / 2, size / 2) }
      );

      const position = new kakaoMaps.LatLng(lat, lng);
      const marker = new kakaoMaps.Marker({
        position,
        map,
        image: markerImage,
        title: `${item.statNm} (${statusMeta.label})`,
        zIndex: isSelected ? 999 : isUltraFastAvailable ? 50 : 10,
      });

      const showOverlay = () => {
        if (kakaoOverlayRef.current) {
          kakaoOverlayRef.current.setMap(null);
        }
        const content = `
          <div style="background:rgba(15,23,42,0.95);color:#fff;padding:8px 12px;border-radius:12px;box-shadow:0 10px 25px rgba(15,23,42,0.28);font-family:sans-serif;min-width:170px;max-width:240px;margin-bottom:14px;">
            <div style="font-size:10px;color:#94a3b8;margin-bottom:2px;">
              ${escapeHtml(REGION_MAP[item.zcode]?.shortName ?? item.zcode)} · ${escapeHtml(item.busiNm)}
            </div>
            <div style="font-size:12px;font-weight:700;line-height:1.35;white-space:normal;">
              ${escapeHtml(item.statNm)}
            </div>
            <div style="font-size:11px;color:#e2e8f0;margin-top:4px;">
              <span style="display:inline-block;width:7px;height:7px;border-radius:9999px;background:${statusMeta.dotColor};margin-right:4px;"></span>
              ${escapeHtml(statusMeta.label)} · ${escapeHtml(getSpeedLabel(item.output))}
              ${item.parkingFree === "Y" ? " · 무료주차" : ""}
            </div>
          </div>
        `;
        const overlay = new kakaoMaps.CustomOverlay({
          position,
          content,
          yAnchor: 1,
          zIndex: 1000,
          map,
        });
        kakaoOverlayRef.current = overlay;
      };

      kakaoMaps.event.addListener(marker, "click", () => {
        onSelectStation(item);
        showOverlay();
      });

      if (isSelected) {
        showOverlay();
      }

      kakaoMarkersRef.current.push(marker);
      bounds.extend(position);
    }

    if (plottedItems.length > 1) {
      map.setBounds(bounds, 40, 40, 40, 40);
    } else if (plottedItems.length === 1) {
      map.setCenter(new kakaoMaps.LatLng(plottedItems[0].lat, plottedItems[0].lng));
      map.setLevel(4);
    } else {
      const reg = REGION_CENTER[selectedZcode] ?? REGION_CENTER.all;
      map.setCenter(new kakaoMaps.LatLng(reg.lat, reg.lng));
      map.setLevel(reg.kakaoLevel);
    }
  }, [useNativeKakao, kakaoReady, plottedItems, selectedKey, selectedZcode, onSelectStation]);

  // Smooth pan when selectedStation changes on Kakao Map (skip right after region filter change)
  useEffect(() => {
    if (prevZcodeRef.current !== selectedZcode) {
      prevZcodeRef.current = selectedZcode;
      return;
    }
    if (!useNativeKakao || !kakaoReady || !selectedStation || !window.kakao?.maps) return;
    const map = kakaoMapRef.current;
    if (!map) return;
    map.panTo(new window.kakao.maps.LatLng(selectedStation.lat, selectedStation.lng));
  }, [useNativeKakao, kakaoReady, selectedStation, selectedZcode]);

  // 3) Fallback Interactive Real Map (OpenStreetMap + Leaflet) when Kakao Maps key is not set
  useEffect(() => {
    if (useNativeKakao) return;

    let cancelled = false;

    async function initLeaflet() {
      const L = await import("leaflet");
      if (cancelled || !leafletContainerRef.current) return;

      if (!leafletMapRef.current) {
        const reg = REGION_CENTER[selectedZcode] ?? REGION_CENTER.all;
        const map = L.map(leafletContainerRef.current, {
          center: [reg.lat, reg.lng],
          zoom: reg.leafletZoom,
          zoomControl: true,
          scrollWheelZoom: true,
        });

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);

        leafletLayerGroupRef.current = L.layerGroup().addTo(map);
        leafletMapRef.current = map;
      }

      const map = leafletMapRef.current;
      const group = leafletLayerGroupRef.current;
      if (!map || !group) return;

      group.clearLayers();
      const latLngs: [number, number][] = [];

      for (const { item, itemKey, lat, lng } of plottedItems) {
        const statusMeta = STATUS_META[item.stat] ?? STATUS_META["9"];
        const isSelected = selectedKey === itemKey;
        const isUltraFastAvailable = item.output >= 200 && item.stat === "2";

        if (isSelected) {
          L.circleMarker([lat, lng], {
            radius: 14,
            color: statusMeta.dotColor,
            weight: 2,
            fillColor: statusMeta.dotColor,
            fillOpacity: 0.2,
            interactive: false,
          }).addTo(group);
        } else if (isUltraFastAvailable) {
          L.circleMarker([lat, lng], {
            radius: 10,
            color: "#2563eb",
            weight: 1.5,
            dashArray: "3 3",
            fillOpacity: 0,
            interactive: false,
          }).addTo(group);
        }

        const marker = L.circleMarker([lat, lng], {
          radius: isSelected ? 8 : item.output >= 200 ? 6.5 : 5.5,
          fillColor: statusMeta.dotColor,
          fillOpacity: 0.95,
          color: isSelected ? "#0f172a" : "#ffffff",
          weight: isSelected ? 2.5 : 1.8,
        });

        marker.bindTooltip(
          `<div>
            <div style="color:#94a3b8;font-size:10px;">${escapeHtml(
              REGION_MAP[item.zcode]?.shortName ?? item.zcode
            )} · ${escapeHtml(item.busiNm)}</div>
            <div style="font-weight:700;margin:1px 0 2px;">${escapeHtml(item.statNm)}</div>
            <div style="color:#e2e8f0;">${escapeHtml(statusMeta.label)} · ${escapeHtml(
            getSpeedLabel(item.output)
          )}${item.parkingFree === "Y" ? " · 무료주차" : ""}</div>
          </div>`,
          {
            direction: "top",
            offset: [0, -6],
            className: "ev-map-tooltip",
          }
        );

        marker.on("click", () => {
          onSelectStation(item);
        });

        marker.addTo(group);
        latLngs.push([lat, lng]);
      }

      if (latLngs.length > 1) {
        map.fitBounds(latLngs, { padding: [36, 36], maxZoom: 13 });
      } else if (latLngs.length === 1) {
        map.setView(latLngs[0], 14);
      } else {
        const reg = REGION_CENTER[selectedZcode] ?? REGION_CENTER.all;
        map.setView([reg.lat, reg.lng], reg.leafletZoom);
      }
    }

    initLeaflet();

    return () => {
      cancelled = true;
    };
  }, [useNativeKakao, plottedItems, selectedKey, selectedZcode, onSelectStation]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  const quickRegions = [
    { code: "all", label: "전국" },
    { code: "11", label: "서울" },
    { code: "41", label: "경기" },
    { code: "28", label: "인천" },
    { code: "26", label: "부산" },
    { code: "30", label: "대전" },
    { code: "42", label: "강원" },
    { code: "50", label: "제주" },
  ];

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-4 pb-3 border-b border-slate-100 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              전국 충전소 실시간 위치 맵
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  useNativeKakao
                    ? "bg-amber-100 text-amber-900"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {useNativeKakao
                  ? "Kakao Map"
                  : kakaoFailed
                  ? "기본 실지도 (카카오 도메인/활성화 확인 필요)"
                  : "기본 실지도 (카카오맵 키 대기)"}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              마우스 휠로 확대·축소하고 핀을 클릭해 우측 상세 정보를 확인하세요
            </p>
          </div>
        </div>

        {/* Region Quick Pills */}
        <div className="flex flex-wrap gap-1">
          {quickRegions.map((reg) => {
            const active = selectedZcode === reg.code;
            return (
              <button
                key={reg.code}
                type="button"
                onClick={() => onSelectRegion(reg.code)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {reg.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Map Viewport */}
      <div className="relative flex-1 min-h-[430px] bg-slate-100">
        {useNativeKakao ? (
          <>
            <div
              ref={kakaoContainerRef}
              className="w-full h-full min-h-[430px]"
              data-testid="kakao-js-map"
            />
            {!kakaoReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80 text-xs font-medium text-slate-500">
                카카오맵 불러오는 중...
              </div>
            )}
          </>
        ) : (
          <div
            ref={leafletContainerRef}
            className="w-full h-full min-h-[430px]"
            data-testid="interactive-leaflet-map"
          />
        )}

        {/* Empty state overlay */}
        {items.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
            <p className="text-sm font-medium text-slate-600 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200">
              현재 필터 조건에 맞는 충전소가 없습니다.
            </p>
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            충전대기
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            충전중
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            점검·장애
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full border border-dashed border-blue-600 inline-block" />
            200kW+ 초급속 대기
          </span>
        </div>
        <span className="text-slate-400">표시 중 {items.length}기</span>
      </div>
    </div>
  );
}
