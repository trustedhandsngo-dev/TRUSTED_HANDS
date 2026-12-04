import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { get, readError } from '@/services/api';

/** A slice for one small public resource that many screens read: fetched once, refreshed on demand. */
export function publicDataSlice(name, url) {
  const fetch = createAsyncThunk(
    `${name}/fetch`,
    async (_, { rejectWithValue }) => {
      try { return await get(url); } catch (error) { return rejectWithValue(readError(error)); }
    },
    { condition: (options, { getState }) => options?.force || ['idle', 'failed'].includes(getState()[name].status) },
  );
  const slice = createSlice({
    name,
    initialState: { status: 'idle', data: null, error: null },
    reducers: {},
    extraReducers: (builder) => {
      builder
        .addCase(fetch.pending, (state) => { if (!state.data) state.status = 'loading'; })
        .addCase(fetch.fulfilled, (state, { payload }) => { state.status = 'ready'; state.data = payload; state.error = null; })
        .addCase(fetch.rejected, (state, { payload }) => { state.status = state.data ? 'ready' : 'failed'; state.error = payload?.message; });
    },
  });
  return { reducer: slice.reducer, fetch };
}
