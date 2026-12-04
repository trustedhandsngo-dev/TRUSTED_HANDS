import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { get } from '@/services/api';
import { logout, sessionEnded } from './authSlice';

/** Items waiting for an administrator's attention. */
export const fetchNotifications = createAsyncThunk('notification/fetch', () => get('/admin/notifications'));

const initialState = { items: [], total: 0 };
const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.fulfilled, (state, { payload }) => {
        state.items = payload;
        state.total = payload.reduce((sum, item) => sum + item.count, 0);
      })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionEnded, () => initialState);
  },
});
export default notificationSlice.reducer;
