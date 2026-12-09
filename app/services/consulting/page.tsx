import type { Metadata } from "next";
import ServiceDetail from "@/components/ServiceDetail";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("consulting", "/services/consulting/");

export default function Page() {
  return <ServiceDetail slug="consulting" />;
}
