import { apiFetch } from "@/services/api"

export async function listUsers({ page, limit, sortBy, sortDirection, search }) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sortBy,
    sortDirection,
    search,
  })
  return apiFetch(`/users?${query.toString()}`)
}

export async function updateUserStatus(id, isActive) {
  const data = await apiFetch(`/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  })
  return data.user
}
