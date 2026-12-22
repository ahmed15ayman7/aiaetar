import { titled } from "@/lib/metadata";

export const generateMetadata = titled("nav", "findings");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
