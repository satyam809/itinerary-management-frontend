"use client"

import {
  useCallback,
  useEffect,
} from "react"
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch } from "@/store"
import {
  dismissToast,
  enqueueToast,
  selectToasts,
  type ToastNotification,
  type ToastType,
} from "@/store/toastSlice"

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
  const dispatch = useDispatch<AppDispatch>()
  const toasts = useSelector(selectToasts)

  const handleDismiss = useCallback(
    (id: number) => dispatch(dismissToast(id)),
    [dispatch],
  )

  return (
    <>
      {children}
      <div className="app-toast-container" aria-label="Notifications">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={handleDismiss} />
        ))}
      </div>
    </>
  )
}

export function useToast() {
  const dispatch = useDispatch<AppDispatch>()
  return {
    showToast: useCallback(
      (message: string, type: ToastType = "success") => {
        dispatch(enqueueToast({ message, type }))
      },
      [dispatch],
    ),
  }
}
