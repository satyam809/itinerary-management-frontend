"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react"

type ToastType = "success" | "error"
type ToastNotification = {
  id: number
  message: string
  type: ToastType
}
type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastNotification
  onDismiss: (id: number) => void
}) {
  useEffect(() => {
    const timeout = window.setTimeout(() => onDismiss(toast.id), 5000)
    return () => window.clearTimeout(timeout)
  }, [onDismiss, toast.id])

  const isError = toast.type === "error"

  return (
    <div
      className={`toast show align-items-center text-bg-${isError ? "danger" : "success"} border-0`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <div className="d-flex">
        <div className="toast-body">{toast.message}</div>
        <button
          type="button"
          className="btn-close btn-close-white me-2 m-auto"
          aria-label="Dismiss notification"
          onClick={() => onDismiss(toast.id)}
        />
      </div>
    </div>
  )
}

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastNotification[]>([])
  const nextId = useRef(0)

  const showToast = useCallback((message: string, type: ToastType = "success") => {
    nextId.current += 1
    setToasts((current) => [...current, { id: nextId.current, message, type }])
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="app-toast-container" aria-label="Notifications">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used within ToastProvider")
  }
  return context
}
