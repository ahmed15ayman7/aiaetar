import type { Metadata } from "next";

import { ImsRegistration } from "@/components/register/ims-registration";

// This address is printed in the diploma's QR code: it must keep answering.
export const metadata: Metadata = {
  title: "Professional Diploma in Integrated Management Systems (IMS) | دبلومة نظم الإدارة المتكاملة",
  description:
    "Register for the 60-hour Professional Diploma in Integrated Management Systems: ISO 9001, ISO 14001 and ISO 45001 in five intensive days.",
};

export default function ImsRegistrationPage() {
  return <ImsRegistration />;
}
