import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertOpeningBalance } from "@shared/schema";

export function useOpeningBalances() {
  return useQuery({
    queryKey: [api.openingBalances.list.path],
    queryFn: async () => {
      const res = await fetch(api.openingBalances.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch opening balances");
      return api.openingBalances.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateOpeningBalance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertOpeningBalance) => {
      const res = await fetch(api.openingBalances.create.path, {
        method: api.openingBalances.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create opening balance");
      return api.openingBalances.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.openingBalances.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
    },
  });
}

export function useUpdateOpeningBalance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertOpeningBalance>) => {
      const url = buildUrl(api.openingBalances.update.path, { id });
      const res = await fetch(url, {
        method: api.openingBalances.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update opening balance");
      return api.openingBalances.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.openingBalances.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.dashboard.stats.path] });
    },
  });
}
