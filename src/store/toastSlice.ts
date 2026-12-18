import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { RootState } from "@/store"

export type ToastType = "success" | "error"
export type ToastNotification = {
  id: number
  message: string
  type: ToastType
}

type ToastState = {
  items: ToastNotification[]
  nextId: number
}

const initialState: ToastState = {
  items: [],
  nextId: 0,
}

const toastSlice = createSlice({
  name: "toasts",
  initialState,
  reducers: {
    enqueueToast(
      state,
      action: PayloadAction<{ message: string; type: ToastType }>,
    ) {
      state.nextId += 1
      state.items.push({ id: state.nextId, ...action.payload })
    },
    dismissToast(state, action: PayloadAction<number>) {
      state.items = state.items.filter((toast) => toast.id !== action.payload)
    },
  },
})

export const { enqueueToast, dismissToast } = toastSlice.actions
export const selectToasts = (state: RootState) => state.toasts.items
export default toastSlice.reducer
