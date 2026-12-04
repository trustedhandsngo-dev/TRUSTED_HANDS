import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { api, readError, refreshSession, setAccessToken } from '@/services/api';

const rejected = (error, { rejectWithValue }) => rejectWithValue(readError(error));
const thunk = (name, run) => createAsyncThunk(`auth/${name}`, async (arg, helpers) => {
  try { return await run(arg, helpers); } catch (error) { return rejected(error, helpers); }
});

/** Restores a session from the refresh cookie when the application first loads. */
export const restoreSession = createAsyncThunk('auth/restore', async (_, helpers) => {
  try { return await refreshSession(); } catch (error) { return helpers.rejectWithValue(readError(error)); }
}, { condition: (_, { getState }) => getState().auth.status === 'idle' });

const signIn = (data) => { if (data.accessToken) setAccessToken(data.accessToken); return data; };
export const login = thunk('login', async (body) => signIn((await api.post('/auth/login', body)).data.data));
export const verifyTwoFactor = thunk('verifyTwoFactor', async (body) => signIn((await api.post('/auth/2fa/verify', body)).data.data));
export const logout = createAsyncThunk('auth/logout', async ({ everywhere = false } = {}) => {
  try {
    await api.post(everywhere ? '/auth/logout-all' : '/auth/logout');
  } finally {
    // The local session is cleared even if the server cannot be reached.
    setAccessToken(null);
  }
});

const anonymous = { status: 'anonymous', user: null, mustEnrollTwoFactor: false };

const authSlice = createSlice({
  name: 'auth',
  initialState: { status: 'idle', user: null, mustEnrollTwoFactor: false },
  reducers: {
    userUpdated(state, { payload }) {
      state.user = payload;
      if (payload?.twoFactorEnabled) state.mustEnrollTwoFactor = false;
    },
    sessionEnded: () => ({ ...anonymous }),
    sessionRefreshed(state, { payload }) {
      state.status = 'authenticated';
      state.user = payload.user ?? state.user;
      if (payload.mustEnrollTwoFactor !== undefined) state.mustEnrollTwoFactor = payload.mustEnrollTwoFactor;
    },
    twoFactorRequired(state) { state.mustEnrollTwoFactor = true; },
    passwordChangeRequired(state) { if (state.user) state.user.mustChangePassword = true; },
  },
  extraReducers: (builder) => {
    const signedIn = (state, { payload }) => {
      if (!payload.user) return;
      state.status = 'authenticated';
      state.user = payload.user;
      state.mustEnrollTwoFactor = Boolean(payload.mustEnrollTwoFactor);
    };
    builder
      .addCase(restoreSession.pending, (state) => { state.status = 'loading'; })
      .addCase(restoreSession.fulfilled, signedIn)
      .addCase(restoreSession.rejected, (state, { meta }) => (meta.condition ? state : { ...anonymous }))
      .addCase(login.fulfilled, signedIn)
      .addCase(verifyTwoFactor.fulfilled, signedIn)
      .addCase(logout.fulfilled, () => ({ ...anonymous }))
      .addCase(logout.rejected, () => ({ ...anonymous }));
  },
});

export const { userUpdated, sessionEnded, sessionRefreshed, twoFactorRequired, passwordChangeRequired } = authSlice.actions;
export default authSlice.reducer;
