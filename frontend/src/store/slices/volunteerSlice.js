import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { get, readError } from '@/services/api';
import { logout, sessionEnded } from './authSlice';

/** The signed-in volunteer's dashboard, shared by the dashboard sections. */
export const fetchVolunteer = createAsyncThunk('volunteer/fetch', async (_, { rejectWithValue }) => {
  try { return await get('/volunteers/me'); } catch (error) { return rejectWithValue(readError(error)); }
});

const initialState = { status: 'idle', data: null, error: null };
const volunteerSlice = createSlice({
  name: 'volunteer',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchVolunteer.pending, (state) => { if (!state.data) state.status = 'loading'; state.error = null; })
      .addCase(fetchVolunteer.fulfilled, (state, { payload }) => { state.status = 'ready'; state.data = payload; })
      .addCase(fetchVolunteer.rejected, (state, { payload }) => { state.status = state.data ? 'ready' : 'failed'; state.error = payload?.message; })
      .addCase(logout.fulfilled, () => initialState)
      .addCase(sessionEnded, () => initialState);
  },
});
export default volunteerSlice.reducer;
