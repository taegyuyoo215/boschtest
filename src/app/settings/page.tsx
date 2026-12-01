import { getServerApiMeta } from "@/lib/evApi";
import { AdminSettingsClient } from "@/components/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const meta = getServerApiMeta();
  return <AdminSettingsClient initialMeta={meta} />;
}
