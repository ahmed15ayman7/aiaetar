import { titled } from "@/lib/metadata";

export const generateMetadata = titled("facilityCohorts", "title");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
