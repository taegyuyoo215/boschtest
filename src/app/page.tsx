import { getInstantDashboardSnapshot } from "@/lib/evApi";
import { EvDashboardClient } from "@/components/EvDashboardClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { data, needsLiveSync } = getInstantDashboardSnapshot();
  const kakaoMapsApiKey = (process.env.NEXT_PUBLIC_KAKAO_MAPS_API_KEY ?? "").trim();

  return (
    <EvDashboardClient
      initialData={data}
      needsInitialLiveSync={needsLiveSync}
      kakaoMapsApiKey={kakaoMapsApiKey}
    />
  );
}
