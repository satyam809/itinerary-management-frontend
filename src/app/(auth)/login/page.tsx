"use client"

import Script from "next/script"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { useAuth } from "@/features/auth/components/AuthProvider"

type GoogleCredentialResponse = {
  credential: string
}

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string
        callback: (response: GoogleCredentialResponse) => void
      }) => void
      renderButton: (
        element: HTMLElement,
        options: {
          theme: "outline"
          size: "large"
          text: "continue_with"
          shape: "rectangular"
          width: number
        },
      ) => void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

export default function LoginPage() {
  const { isAuthenticated, isLoading, signInWithGoogle } = useAuth()
  const router = useRouter()
  const buttonContainer = useRef<HTMLDivElement>(null)
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (!clientId || !scriptLoaded || !buttonContainer.current || !window.google) return

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async ({ credential }) => {
        setError(null)
        setSubmitting(true)
        try {
          await signInWithGoogle(credential)
          router.replace("/dashboard")
        } catch (err) {
          setError(err instanceof Error ? err.message : "Google sign-in failed")
        } finally {
          setSubmitting(false)
        }
      },
    })
    window.google.accounts.id.renderButton(buttonContainer.current, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "rectangular",
      width: 360,
    })
  }, [clientId, router, scriptLoaded, signInWithGoogle])

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-8 dark:bg-black">
      <div className="w-full max-w-md space-y-8 rounded-lg bg-white p-6 shadow-lg sm:p-8 dark:bg-zinc-900">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Welcome</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Continue with Google to create an account or sign in.
          </p>
        </div>
        {clientId ? (
          <>
            <Script
              src="https://accounts.google.com/gsi/client"
              strategy="afterInteractive"
              onReady={() => setScriptLoaded(true)}
              onError={() => setError("Google sign-in could not be loaded. Please try again later.")}
            />
            <div className="flex min-h-10 justify-center" ref={buttonContainer} />
            {scriptLoaded && !window.google ? (
              <p role="alert" className="text-center text-sm text-red-600">
                Google sign-in could not be initialized. Please try again later.
              </p>
            ) : null}
          </>
        ) : (
          <p role="alert" className="text-center text-sm text-red-600">
            Google sign-in is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to enable it.
          </p>
        )}
        {submitting ? (
          <p role="status" className="text-center text-sm text-zinc-600 dark:text-zinc-400">
            Signing in…
          </p>
        ) : null}
        {error ? <p role="alert" className="text-center text-sm text-red-600">{error}</p> : null}
      </div>
    </div>
  )
}
