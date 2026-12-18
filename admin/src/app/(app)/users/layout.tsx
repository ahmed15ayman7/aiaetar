import { titled } from "@/lib/metadata";

export const generateMetadata = titled("nav", "users");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
