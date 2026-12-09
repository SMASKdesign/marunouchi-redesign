import type { Metadata } from "next";
import ServiceDetail from "@/components/ServiceDetail";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("web-system", "/services/web-system/");

export default function Page() {
  return <ServiceDetail slug="web-system" />;
}
