import type { ReactNode } from "react";
import { DataProvider } from "@/lib/data-store";
import { AppearanceSync } from "@/lib/appearance";

export default function TenantDataBoundary({ children }: { children: ReactNode }) {
  return (
    <DataProvider>
      <AppearanceSync />
      {children}
    </DataProvider>
  );
}
