import { createSlice } from '@reduxjs/toolkit';

/** Holds only what must survive navigation: the last submission, so the confirmation page can show it. */
const donationSlice = createSlice({
  name: 'donation',
  initialState: { lastSubmission: null },
  reducers: {
    submissionRecorded(state, { payload }) { state.lastSubmission = payload; },
    submissionCleared(state) { state.lastSubmission = null; },
  },
});
export const { submissionRecorded, submissionCleared } = donationSlice.actions;
export default donationSlice.reducer;
