import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/api';
import { notifyOwnerCountsChanged } from '../../hooks/useOwnerNotifications';

// api tự gắn token và trả thẳng JSON { data: ... }, lỗi ném Error có message từ server
export const fetchContracts = createAsyncThunk('contracts/fetchAll', async (_, thunkAPI) => {
  try {
    const res = await api('/contracts');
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

export const endContract = createAsyncThunk('contracts/end', async (id, thunkAPI) => {
  try {
    const res = await api(`/contracts/${id}/end`, { method: 'PATCH' });
    notifyOwnerCountsChanged();
    return res.data;
  } catch (err) {
    return thunkAPI.rejectWithValue(err.message || 'Lỗi kết thúc hợp đồng');
  }
});

const contractSlice = createSlice({
  name: 'contracts',
  initialState: { items: [], loading: false, error: null },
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
      .addCase(createContract.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(endContract.fulfilled, (state, action) => {
        const idx = state.items.findIndex((item) => item._id === action.payload._id);
        if (idx !== -1) state.items[idx] = action.payload;
      });
  },
});

export default contractSlice.reducer;