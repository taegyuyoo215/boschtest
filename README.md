# EV Charge Korea — 전국 전기차 충전소 · 주차장 현황 대시보드

공공데이터포털(한국환경공단 전기자동차 충전소 정보 API)과 카카오맵 JavaScript SDK를 연동한 실시간 전기차 충전소·주차장 현황 웹 대시보드입니다.

## 주요 기능

- **실시간 공공데이터 API 서버 프록시** (`/api/chargers`)
  - Next.js App Router Route Handler를 통해 CORS 문제 및 인증키 노출을 방지합니다.
  - 지역별 60초 메모리 캐시와 15초 타임아웃, API 미연동/지연 시 샘플 데이터 자동 폴백을 지원합니다.
- **카카오맵 인터랙티브 위치 맵**
  - 일반지도/스카이뷰 전환, 줌 컨트롤, 충전 상태별 컬러 마커(충전대기/충전중/점검·장애/200kW+ 초급속), 선택 충전소 말풍선 오버레이, 지역별 자동 영역 맞춤을 지원합니다.
  - 카카오맵 키 미설정 시 OpenStreetMap(Leaflet) 실지도로 자동 폴백됩니다.
- **KPI 요약 & 시각화 차트 (Recharts)**
  - 조회 충전기 수, 즉시 충전 가능 가용률, 현재 충전 중 이용률, 무료 주차 지원 및 점검 현황 KPI
  - 지역별 가동 현황 누적 막대 차트, 출력 속도별 도넛 차트, 주요 운영기관별 가용 현황
- **상세 목록 테이블 & CSV 내보내기**
  - 시·도, 상태, 충전 속도, 시설 유형, 무료주차 필터, 키워드 검색, 정렬, 페이지네이션, UTF-8 BOM CSV 다운로드
- **좌측 자동 숨김 네비게이션 & 관리자 전용 설정 페이지 (`/settings`)**
  - 마우스 호버 시 펼쳐지고 벗어나면 숨겨지는 좌측 사이드바
  - API 연결 상태 점검·실시간 테스트·서버 캐시 초기화, 데이터 소스/기본 지역/자동 새로고침 설정, 관리자 PIN 잠금 기능

## 기술 스택

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4
- **Charts & Icons**: Recharts, Lucide React
- **Maps**: Kakao Maps JavaScript SDK (Fallback: Leaflet + OpenStreetMap)

## 실행 방법

### 1. 패키지 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env.example`을 복사해 `.env.local` 파일을 만들고 API 키를 입력합니다.

```bash
cp .env.example .env.local
```

```env
# 공공데이터포털(data.go.kr) - 한국환경공단_전기자동차 충전소 정보 API 인증키
DATA_GO_KR_API_KEY=여기에_공공데이터포털_인증키

# 카카오 디벨로퍼스(developers.kakao.com) - JavaScript 키
NEXT_PUBLIC_KAKAO_MAPS_API_KEY=여기에_카카오_JavaScript_키
```

> **카카오맵 설정 체크리스트**
> 1. `Kakao Developers → 앱 → 플랫폼 키 → JavaScript 키`에서 **JavaScript SDK 도메인**에 `http://localhost:3000` 등록
> 2. `제품 설정 → 카카오맵 → 사용 설정`을 **ON**으로 활성화

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속합니다.
