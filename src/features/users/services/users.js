import { apiFetch } from "@/services/api"

export async function listUsers() {
  const data = await apiFetch("/users")
  return data.users
}

export async function updateUserStatus(id, isActive) {
  const data = await apiFetch(`/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  })
  return data.user
}
