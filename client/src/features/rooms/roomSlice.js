import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const fetchRooms = createAsyncThunk(
  "rooms/fetchRooms",
  async (params = {}, { rejectWithValue, signal }) => {
    try {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
      ).toString();
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/rooms?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal,
      });
      const json = await res.json();
      if (!res.ok) return rejectWithValue(json.message || "Không thể tải danh sách phòng");
      return json;
    } catch (err) {
      if (err.name === "AbortError") throw err;
      return rejectWithValue("Không thể kết nối đến máy chủ");
    }
  }
);

const roomsSlice = createSlice({
  name: "rooms",
  initialState: {
    items: [],
    pagination: { page: 1, limit: 6, total: 0, totalPages: 1 },
    loading: false,
    error: null,
    currentRequestId: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRooms.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(fetchRooms.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.items = action.payload.data || [];
        if (action.payload.pagination) state.pagination = action.payload.pagination;
        state.currentRequestId = null;
      })
      .addCase(fetchRooms.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.meta.aborted ? null : action.payload || "Không thể tải danh sách phòng";
        state.currentRequestId = null;
      });
  },
});

export default roomsSlice.reducer;