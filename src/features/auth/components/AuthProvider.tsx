"use client"

import { createContext, useCallback, useContext, useMemo } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiFetch, clearToken, getToken, setToken } from "@/services/api"
import { queryKeys } from "@/lib/queryKeys"

export type AuthUser = {
  id: string
  name: string | null
  email: string
  image: string | null
  role: "user" | "super_admin"
}

type AuthContextValue = {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  signInWithGoogle: (credential: string) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const hasToken = Boolean(getToken())
  const currentUserQuery = useQuery({
    queryKey: queryKeys.auth.current,
    queryFn: async () => {
      try {
        return await apiFetch("/auth/me")
      } catch (error) {
        clearToken()
        throw error
      }
    },
    enabled: hasToken,
    staleTime: 5 * 60_000,
    retry: false,
  })
  const { mutateAsync: signIn } = useMutation({
    mutationFn: (credential: string) =>
      apiFetch("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      }),
    onSuccess: (data) => {
      setToken(data.token)
      queryClient.setQueryData(queryKeys.auth.current, data)
    },
  })
  const user = (currentUserQuery.isError ? null : currentUserQuery.data?.user ?? null) as AuthUser | null
  const isLoading = hasToken && currentUserQuery.isPending

  const signInWithGoogle = useCallback(
    async (credential: string) => {
      await signIn(credential)
    },
    [signIn],
  )

  const signOut = useCallback(() => {
    clearToken()
    queryClient.clear()
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      signInWithGoogle,
      signOut,
    }),
    [user, isLoading, signInWithGoogle, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
