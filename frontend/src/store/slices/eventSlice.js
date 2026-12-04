import { createSlice } from '@reduxjs/toolkit';

/** Remembers how the visitor was browsing events when they return to the list. */
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const eventSlice = createSlice({
  name: 'event',
  initialState: { view: 'list', month: thisMonth() },
  reducers: {
    viewChanged(state, { payload }) { state.view = payload; },
    monthChanged(state, { payload }) { state.month = payload; },
  },
});
export const { viewChanged, monthChanged } = eventSlice.actions;
export default eventSlice.reducer;
