import type { Metadata } from "next";
import ServiceDetail from "@/components/ServiceDetail";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta("creative", "/services/creative/");

export default function Page() {
  return <ServiceDetail slug="creative" />;
}
