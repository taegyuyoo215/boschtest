export type ChargerStatusCode = "1" | "2" | "3" | "4" | "5" | "9";

export type ChargerSpeedCategory = "ultrafast" | "fast" | "slow";

export interface EvChargerItem {
  statId: string;
  statNm: string;
  chgerId: string;
  chgerType: string;
  addr: string;
  location: string;
  lat: number;
  lng: number;
  useTime: string;
  busiId: string;
  busiNm: string;
  busiCall: string;
  stat: ChargerStatusCode;
  statUpdDt: string;
  output: number; // kW
  method: string;
  zcode: string;
  parkingFree: "Y" | "N";
  limitYn: "Y" | "N";
  limitDetail: string;
  kind: string;
  kindDetail?: string;
}

export interface RegionSummary {
  zcode: string;
  name: string;
  shortName: string;
  total: number;
  available: number;
  charging: number;
  unavailable: number;
  freeParking: number;
  fastCount: number;
}

export interface SpeedSummary {
  key: ChargerSpeedCategory;
  label: string;
  count: number;
  color: string;
}

export interface OperatorSummary {
  busiNm: string;
  total: number;
  available: number;
}

export interface DashboardKPIs {
  totalChargers: number;
  totalStations: number;
  availableCount: number;
  chargingCount: number;
  issueCount: number;
  availabilityRate: number;
  utilizationRate: number;
  freeParkingCount: number;
  fastChargerCount: number;
  ultraFastCount: number;
}

export interface ChargersApiResponse {
  source: "live" | "sample";
  hasApiKey: boolean;
  notice?: string;
  fetchedAt: string;
  totalBeforeFilter: number;
  filteredCount: number;
  kpis: DashboardKPIs;
  byRegion: RegionSummary[];
  bySpeed: SpeedSummary[];
  byOperator: OperatorSummary[];
  items: EvChargerItem[];
}

export const REGION_MAP: Record<string, { name: string; shortName: string }> = {
  "11": { name: "서울특별시", shortName: "서울" },
  "26": { name: "부산광역시", shortName: "부산" },
  "27": { name: "대구광역시", shortName: "대구" },
  "28": { name: "인천광역시", shortName: "인천" },
  "29": { name: "광주광역시", shortName: "광주" },
  "30": { name: "대전광역시", shortName: "대전" },
  "31": { name: "울산광역시", shortName: "울산" },
  "36": { name: "세종특별자치시", shortName: "세종" },
  "41": { name: "경기도", shortName: "경기" },
  "42": { name: "강원특별자치도", shortName: "강원" },
  "43": { name: "충청북도", shortName: "충북" },
  "44": { name: "충청남도", shortName: "충남" },
  "45": { name: "전북특별자치도", shortName: "전북" },
  "46": { name: "전라남도", shortName: "전남" },
  "47": { name: "경상북도", shortName: "경북" },
  "48": { name: "경상남도", shortName: "경남" },
  "50": { name: "제주특별자치도", shortName: "제주" },
};

export const STATUS_META: Record<
  ChargerStatusCode,
  { label: string; group: "available" | "charging" | "issue"; badgeClass: string; dotColor: string }
> = {
  "2": {
    label: "충전대기",
    group: "available",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    dotColor: "#10b981",
  },
  "3": {
    label: "충전중",
    group: "charging",
    badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
    dotColor: "#f59e0b",
  },
  "1": {
    label: "통신이상",
    group: "issue",
    badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    dotColor: "#f43f5e",
  },
  "4": {
    label: "운영중지",
    group: "issue",
    badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    dotColor: "#f43f5e",
  },
  "5": {
    label: "점검중",
    group: "issue",
    badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    dotColor: "#f43f5e",
  },
  "9": {
    label: "상태미확인",
    group: "issue",
    badgeClass: "bg-slate-100 text-slate-600 ring-1 ring-slate-200",
    dotColor: "#94a3b8",
  },
};

export const CHARGER_TYPE_MAP: Record<string, string> = {
  "01": "DC차데모",
  "02": "AC완속",
  "03": "DC차데모+AC3상",
  "04": "DC콤보",
  "05": "DC차데모+DC콤보",
  "06": "DC차데모+AC3상+DC콤보",
  "07": "AC3상",
  "08": "DC콤보(완속)",
};

export const FACILITY_KIND_MAP: Record<string, string> = {
  A0: "공공시설",
  B0: "주차시설",
  C0: "휴게시설",
  D0: "관광시설",
  E0: "상업시설",
  F0: "차량정비시설",
  G0: "기타시설",
  H0: "공동주택",
  I0: "근린생활시설",
  J0: "교육문화시설",
};

export function getSpeedCategory(output: number): ChargerSpeedCategory {
  if (output >= 200) return "ultrafast";
  if (output >= 50) return "fast";
  return "slow";
}

export function getSpeedLabel(output: number): string {
  if (output >= 200) return `초급속 (${output}kW)`;
  if (output >= 50) return `급속 (${output}kW)`;
  return `완속 (${output || 7}kW)`;
}

export function formatStatUpdDt(raw: string): string {
  if (!raw || raw.length < 12) return "-";
  const yyyy = raw.slice(0, 4);
  const mm = raw.slice(4, 6);
  const dd = raw.slice(6, 8);
  const hh = raw.slice(8, 10);
  const mi = raw.slice(10, 12);
  return `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
}
