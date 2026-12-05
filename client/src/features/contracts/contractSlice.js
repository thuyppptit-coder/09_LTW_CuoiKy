import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';
import { notifyOwnerCountsChanged } from '../../hooks/useOwnerNotifications';

// api tự gắn token và trả thẳng JSON { data: ... }, lỗi ném Error có message từ server
export const fetchContracts = createAsyncThunk('contracts/fetchAll', async (params = {}, thunkAPI) => {
  try {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, value]) => value !== "" && value !== undefined && value !== null)
    ).toString();
    const res = await api(`/contracts${query ? `?${query}` : ""}`);
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.message || 'Lỗi tải hợp đồng');
  }
});

export const createContract = createAsyncThunk('contracts/create', async (payload, thunkAPI) => {
  try {
    const res = await api('/contracts', { method: 'POST', body: payload });
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.message || 'Lỗi tạo hợp đồng');
  }
});

export const endContract = createAsyncThunk('contracts/end', async ({ contractId, ...body }, thunkAPI) => {
  try {
    const res = await api(`/contracts/${contractId}/end`, { method: 'PATCH', body });
    notifyOwnerCountsChanged();
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.message || 'Lỗi kết thúc hợp đồng');
  }
});

export const updateContractRent = createAsyncThunk('contracts/updateRent', async ({ contractId, ...body }, thunkAPI) => {
  try {
    const res = await api(`/contracts/${contractId}/rent`, { method: 'PATCH', body });
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.message || 'Không thể cập nhật giá thuê');
  }
});

export const fetchActiveTenantContracts = createAsyncThunk('contracts/fetchTenantActive', async (_, thunkAPI) => {
  try {
    const res = await api('/tenant/contracts/active');
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.message || 'Không thể tải hợp đồng đang hiệu lực');
  }
});

const contractSlice = createSlice({
  name: 'contracts',
  initialState: { items: [], tenantActiveItems: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchContracts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchContracts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchContracts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchActiveTenantContracts.fulfilled, (state, action) => {
        state.tenantActiveItems = action.payload || [];
      })
      .addCase(createContract.fulfilled, (state, action) => {
        if (action.payload) state.items.unshift(action.payload);
      })
      .addCase(updateContractRent.fulfilled, (state, action) => {
        const index = state.items.findIndex((item) => item._id === action.payload._id);
        if (index !== -1) state.items[index] = action.payload;
      })
      .addCase(endContract.fulfilled, (state, action) => {
        const idx = state.items.findIndex((item) => item._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      });
  },
});

export default contractSlice.reducer;