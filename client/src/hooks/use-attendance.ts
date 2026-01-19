import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type MonthlyStats, type HistoryResponse } from "@shared/routes";
import { getAuthHeaders } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export function useMonthlyStats() {
  return useQuery<MonthlyStats>({
    queryKey: [api.attendance.monthStats.path],
    queryFn: async () => {
      const res = await fetch(api.attendance.monthStats.path, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return await res.json();
    },
  });
}

export function useHistory() {
  return useQuery<HistoryResponse>({
    queryKey: [api.attendance.history.path],
    queryFn: async () => {
      const res = await fetch(api.attendance.history.path, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error("Failed to fetch history");
      return await res.json();
    },
  });
}

export function useCheckIn() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data?: { date?: string; time?: string }) => {
      const res = await fetch(api.attendance.checkIn.path, {
        method: api.attendance.checkIn.method,
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: data ? JSON.stringify(data) : undefined,
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Check-in failed");
      }
      
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.attendance.monthStats.path] });
      queryClient.invalidateQueries({ queryKey: [api.attendance.history.path] });
      toast({
        title: "Checked In!",
        description: data.message,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
