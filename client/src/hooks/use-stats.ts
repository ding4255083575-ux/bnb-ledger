import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useStats(params?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: [api.dashboard.stats.path, params],
    queryFn: async () => {
      const url = buildUrl(api.dashboard.stats.path);
      const searchParams = new URLSearchParams();
      if (params?.from) searchParams.append("from", params.from);
      if (params?.to) searchParams.append("to", params.to);
      
      const res = await fetch(`${url}?${searchParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch dashboard stats");
      return api.dashboard.stats.responses[200].parse(await res.json());
    },
  });
}
