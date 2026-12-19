import { configureStore } from "@reduxjs/toolkit"
import toastReducer from "@/store/toastSlice"
import userDirectoryReducer from "@/store/userDirectorySlice"

export function makeStore() {
  return configureStore({
    reducer: {
      toasts: toastReducer,
      userDirectory: userDirectoryReducer,
    },
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type RootState = ReturnType<AppStore["getState"]>
export type AppDispatch = AppStore["dispatch"]
