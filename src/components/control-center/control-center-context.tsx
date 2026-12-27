import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

export type ControlCenterTab = "overview" | "academies" | "subscriptions" | "activity";

export interface ControlCenterShellCounts {
  total: number;
  attention: number;
}

interface ControlCenterShellContextValue {
  activeTab: ControlCenterTab;
  setActiveTab: (tab: ControlCenterTab) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  counts: ControlCenterShellCounts;
  setCounts: (counts: ControlCenterShellCounts) => void;
  registerProvisionTrigger: (fn: (() => void) | null) => void;
  openProvisionModal: () => void;
}

const ControlCenterShellContext = createContext<ControlCenterShellContextValue | null>(null);

export const CONTROL_CENTER_TAB_LABELS: Record<ControlCenterTab, string> = {
  overview: "Overview",
  academies: "Academies",
  subscriptions: "Subscriptions",
  activity: "Activity Log",
};

export function ControlCenterShellProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<ControlCenterTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [counts, setCounts] = useState<ControlCenterShellCounts>({ total: 0, attention: 0 });
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const provisionTriggerRef = useRef<(() => void) | null>(null);

  const registerProvisionTrigger = useCallback((fn: (() => void) | null) => {
    provisionTriggerRef.current = fn;
  }, []);

  const openProvisionModal = useCallback(() => {
    provisionTriggerRef.current?.();
  }, []);

  const value = useMemo<ControlCenterShellContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      searchQuery,
      setSearchQuery,
      searchInputRef,
      counts,
      setCounts,
      registerProvisionTrigger,
      openProvisionModal,
    }),
    [activeTab, searchQuery, counts, registerProvisionTrigger, openProvisionModal],
  );

  return (
    <ControlCenterShellContext.Provider value={value}>
      {children}
    </ControlCenterShellContext.Provider>
  );
}

export function useControlCenterShell(): ControlCenterShellContextValue {
  const ctx = useContext(ControlCenterShellContext);
  if (!ctx) {
    throw new Error("useControlCenterShell must be used inside ControlCenterShellProvider.");
  }
  return ctx;
}
