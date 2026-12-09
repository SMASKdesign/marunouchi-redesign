import type { Metadata } from "next";
import ServiceDetail from "@/components/ServiceDetail";
import { meta } from "@/lib/content";

export const metadata: Metadata = meta["web-system"];

export default function Page() {
  return <ServiceDetail slug="web-system" />;
}
