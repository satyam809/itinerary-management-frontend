import { apiFetch } from "@/services/api"

export function getDashboardStats() {
  return apiFetch("/itineraries/stats")
}
