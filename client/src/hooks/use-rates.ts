import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertExchangeRate } from "@shared/schema";

export function useRates() {
  return useQuery({
    queryKey: [api.exchangeRates.list.path],
    queryFn: async () => {
      const res = await fetch(api.exchangeRates.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch rates");
      return api.exchangeRates.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertExchangeRate) => {
      const res = await fetch(api.exchangeRates.create.path, {
        method: api.exchangeRates.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create rate");
      return api.exchangeRates.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.exchangeRates.list.path] });
    },
  });
}

export function useDeleteRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.exchangeRates.delete.path, { id });
      const res = await fetch(url, {
        method: api.exchangeRates.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete rate");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.exchangeRates.list.path] });
    },
  });
}
