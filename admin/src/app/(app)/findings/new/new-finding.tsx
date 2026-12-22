"use client";

import { useRouter } from "next/navigation";

import { FindingForm } from "../finding-form";

export function NewFinding({ facilities }: { facilities: { id: string; name: string }[] }) {
  const router = useRouter();
  return <FindingForm facilities={facilities} onDone={(f) => router.push(`/findings/${f.id}`)} onCancel={() => router.push("/findings")} />;
}
