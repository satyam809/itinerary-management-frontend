"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useAuth } from "@/features/auth/components/AuthProvider"

export default function SignOutButton() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const initials = user?.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()

  return (
    <div className="account-menu" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="account-menu-trigger"
        aria-label="Open account menu"
        aria-expanded={isOpen}
        aria-controls="account-menu-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        {user?.image && user.image !== failedImage ? (
          <Image
            src={user.image}
            alt=""
            className="account-menu-avatar"
            width={44}
            height={44}
            unoptimized
            onError={() => setFailedImage(user.image)}
          />
        ) : (
          <span className="account-menu-avatar account-menu-initials" aria-hidden="true">
            {initials || "U"}
          </span>
        )}
      </button>

      {isOpen ? (
        <div
          id="account-menu-panel"
          className="account-menu-panel"
          role="group"
          aria-label="Account"
        >
          <div className="account-menu-details">
            <p className="account-menu-name">{user?.name || "User"}</p>
            <p className="account-menu-email">{user?.email}</p>
          </div>
          <button
            type="button"
            className="account-menu-sign-out"
            onClick={() => {
              setIsOpen(false)
              signOut()
              router.push("/login")
            }}
          >
            Sign Out
          </button>
        </div>
      ) : null}
    </div>
  )
}
