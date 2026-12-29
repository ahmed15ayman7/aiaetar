"use client";

import { ErrorPage } from "@/components/error-page";

// Outside the dashboard's shell: the sign-in pages, and the shell itself when it is what broke.
export default function RootError(props: { error: unknown; retry: () => void }) {
  return <ErrorPage {...props} full />;
}
