import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { RootState } from "@/store"

export type UserSortField = "name" | "email" | "createdAt"

type UserDirectoryState = {
  search: string
  page: number
  limit: number
  sortBy: UserSortField
  sortDirection: "asc" | "desc"
}

const initialState: UserDirectoryState = {
  search: "",
  page: 1,
  limit: 10,
  sortBy: "createdAt",
  sortDirection: "desc",
}

const userDirectorySlice = createSlice({
  name: "userDirectory",
  initialState,
  reducers: {
    setUserSearch(state, action: PayloadAction<string>) {
      state.search = action.payload
      state.page = 1
    },
    setUserPage(state, action: PayloadAction<number>) {
      state.page = action.payload
    },
    setUserLimit(state, action: PayloadAction<number>) {
      state.limit = action.payload
      state.page = 1
    },
    toggleUserSort(state, action: PayloadAction<UserSortField>) {
      if (state.sortBy === action.payload) {
        state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc"
      } else {
        state.sortBy = action.payload
        state.sortDirection = "asc"
      }
      state.page = 1
    },
  },
})

export const {
  setUserSearch,
  setUserPage,
  setUserLimit,
  toggleUserSort,
} = userDirectorySlice.actions
export const selectUserDirectory = (state: RootState) => state.userDirectory
export default userDirectorySlice.reducer
