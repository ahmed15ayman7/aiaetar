import type { Metadata } from "next";

import { NotFoundPage } from "@/components/status-page";

import AppLayout from "./(app)/layout";

export const metadata: Metadata = { title: "Page not found | الصفحة غير موجودة" };

// Every missing address, and every page that calls notFound(). It stands above the (app) layout, so it brings the
// site's header and footer itself.
export default function NotFound() {
  return <AppLayout><NotFoundPage /></AppLayout>;
}
