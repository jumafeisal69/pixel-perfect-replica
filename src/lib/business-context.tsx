import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getWorkspace } from "@/lib/workspace.functions";
import { subscriptionAllowsOperations } from "@/lib/financial-rules";

type Workspace = Awaited<ReturnType<typeof getWorkspace>>;
type Business = Workspace["businesses"][number];
type Role = Workspace["roles"][number];
type Branch = Workspace["branches"][number];
type Subscription = Workspace["subscriptions"][number];

type BusinessContextValue = {
  workspace: Workspace | undefined;
  loading: boolean;
  business: Business | null;
  role: Role | null;
  branches: Branch[];
  subscription: Subscription | null;
  setBusinessId: (id: string) => void;
  refetch: () => Promise<unknown>;
  hasAccess: boolean;
};

const BusinessContext = createContext<BusinessContextValue | null>(null);
const STORAGE_KEY = "biasharapro.business";

export function BusinessProvider({ children }: { children: ReactNode }) {
  const {
    data: workspace,
    isLoading,
    refetch,
  } = useQuery({ queryKey: ["workspace"], queryFn: () => getWorkspace() });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) setSelectedId(stored);
  }, []);

  const business =
    workspace?.businesses.find((item) => item.id === selectedId) ??
    workspace?.businesses[0] ??
    null;
  const role = workspace?.roles.find((item) => item.business_id === business?.id) ?? null;
  const branches = workspace?.branches.filter((item) => item.business_id === business?.id) ?? [];
  const subscription =
    workspace?.subscriptions.find(
      (item) => item.business_id === business?.id && ["trialing", "active"].includes(item.status),
    ) ??
    workspace?.subscriptions.find((item) => item.business_id === business?.id) ??
    null;
  const hasAccess =
    !!business &&
    !!subscription &&
    subscriptionAllowsOperations(
      subscription.status,
      business.status,
      subscription.expires_at,
      subscription.grace_days,
      Date.now(),
    );

  const setBusinessId = (id: string) => {
    setSelectedId(id);
    window.localStorage.setItem(STORAGE_KEY, id);
  };

  const value = useMemo(
    () => ({
      workspace,
      loading: isLoading,
      business: business ?? null,
      role: role ?? null,
      branches,
      subscription: subscription ?? null,
      setBusinessId,
      refetch,
      hasAccess,
    }),
    [workspace, isLoading, business, role, branches, subscription, hasAccess, refetch],
  );
  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const value = useContext(BusinessContext);
  if (!value) throw new Error("useBusiness must be used inside BusinessProvider");
  return value;
}

export function formatMoney(value: number, currency = "TZS") {
  return new Intl.NumberFormat("en-TZ", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}
