"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"

type ConfirmationOptions = {
  title: string
  message: string
  confirmLabel: string
  tone?: "danger" | "primary"
}

type PendingConfirmation = ConfirmationOptions & {
  resolve: (confirmed: boolean) => void
}

type ConfirmationContextValue = {
  confirm: (options: ConfirmationOptions) => Promise<boolean>
}

const ConfirmationContext = createContext<ConfirmationContextValue | null>(null)

function ConfirmationDialog({
  pending,
  onResolve,
}: {
  pending: PendingConfirmation
  onResolve: (confirmed: boolean) => void
}) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const isDanger = pending.tone === "danger"

  useEffect(() => {
    cancelButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onResolve(false)
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [onResolve])

  return (
    <div
      className="confirmation-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onResolve(false)
      }}
    >
      <section
        className="confirmation-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        aria-describedby="confirmation-message"
      >
        <div className={`confirmation-icon ${isDanger ? "confirmation-icon-danger" : "confirmation-icon-primary"}`} aria-hidden="true">
          {isDanger ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
              <path d="M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13a2 2 0 0 0-3.4-.1Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 7 10 17l-5-5" />
              <path d="M12 22a10 10 0 1 0-10-10" />
            </svg>
          )}
        </div>
        <h2 id="confirmation-title" className="confirmation-title">{pending.title}</h2>
        <p id="confirmation-message" className="confirmation-message">{pending.message}</p>
        <div className="confirmation-actions">
          <button
            ref={cancelButtonRef}
            type="button"
            className="confirmation-cancel"
            onClick={() => onResolve(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`confirmation-accept ${isDanger ? "confirmation-accept-danger" : "confirmation-accept-primary"}`}
            onClick={() => onResolve(true)}
          >
            {pending.confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

export default function ConfirmationProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<PendingConfirmation | null>(null)
  const resolver = useRef<((confirmed: boolean) => void) | null>(null)

  const confirm = useCallback((options: ConfirmationOptions) => {
    if (resolver.current) {
      resolver.current(false)
    }

    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
      setPending({ ...options, resolve })
    })
  }, [])

  const resolveConfirmation = useCallback((confirmed: boolean) => {
    const resolve = resolver.current
    resolver.current = null
    setPending(null)
    resolve?.(confirmed)
  }, [])

  useEffect(() => () => resolver.current?.(false), [])

  return (
    <ConfirmationContext.Provider value={{ confirm }}>
      {children}
      {pending ? <ConfirmationDialog pending={pending} onResolve={resolveConfirmation} /> : null}
    </ConfirmationContext.Provider>
  )
}

export function useConfirmation() {
  const context = useContext(ConfirmationContext)
  if (!context) {
    throw new Error("useConfirmation must be used within ConfirmationProvider")
  }
  return context
}
