import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchRooms = createAsyncThunk(
  "rooms/fetchRooms",
  // publicView = true: trang công khai, gọi như khách để chỉ nhận phòng đang trống
  async ({ publicView = false, ...params } = {}, { rejectWithValue, signal }) => {
    try {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
      ).toString();
      return await api(`/rooms?${qs}`, { signal, auth: !publicView });
    } catch (err) {
      if (err.name === "AbortError") throw err;
      // TypeError = lỗi mạng/CORS; còn lại là thông báo từ api()
      return rejectWithValue(err.name === "TypeError" ? "Không thể kết nối đến máy chủ" : err.message);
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