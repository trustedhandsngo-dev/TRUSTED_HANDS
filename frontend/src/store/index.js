import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { onSessionEvent } from '@/services/api';
import auth, { passwordChangeRequired, sessionEnded, sessionRefreshed, twoFactorRequired } from './slices/authSlice';
import organization from './slices/organizationSlice';
import settings from './slices/settingsSlice';
import campaign from './slices/campaignSlice';
import donation from './slices/donationSlice';
import volunteer from './slices/volunteerSlice';
import event from './slices/eventSlice';
import notification from './slices/notificationSlice';

const reducer = combineReducers({ auth, organization, campaign, donation, volunteer, event, notification, settings });

export const createStore = (preloadedState) => configureStore({ reducer, preloadedState });
export const store = createStore();

onSessionEvent((type, payload) => {
  if (type === 'refreshed') store.dispatch(sessionRefreshed(payload));
  if (type === 'ended' && store.getState().auth.status === 'authenticated') store.dispatch(sessionEnded());
  if (type === 'password-change') store.dispatch(passwordChangeRequired());
  if (type === 'two-factor') store.dispatch(twoFactorRequired());
});
