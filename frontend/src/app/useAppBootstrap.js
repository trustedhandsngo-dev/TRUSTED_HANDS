import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { restoreSession, sessionEnded } from '@/store/slices/authSlice';
import { fetchOrganization } from '@/store/slices/organizationSlice';
import { fetchSettings } from '@/store/slices/settingsSlice';
import { applyBrandColors } from '@/utils/colors';
import { imageUrl } from '@/services/files';

const HINT = 'ngo.signed-in';
const storage = {
  get: () => { try { return window.localStorage.getItem(HINT) === '1'; } catch { return false; } },
  set: (on) => { try { if (on) window.localStorage.setItem(HINT, '1'); else window.localStorage.removeItem(HINT); } catch { /* storage unavailable */ } },
};
const needsSession = (path) => /^\/(admin(?!\/(login|setup))|volunteer\/dashboard)/.test(path);

/**
 * Loads shared data and restores a signed-in session. Visitors who have never signed in on this
 * browser do not trigger a refresh request.
 */
export function useAppBootstrap() {
  const dispatch = useDispatch();
  const status = useSelector((s) => s.auth.status);
  const organization = useSelector((s) => s.organization.data);

  useEffect(() => {
    dispatch(fetchOrganization());
    dispatch(fetchSettings());
    if (storage.get() || needsSession(window.location.pathname)) dispatch(restoreSession());
    else dispatch(sessionEnded());
  }, [dispatch]);

  useEffect(() => {
    if (status === 'authenticated') storage.set(true);
    if (status === 'anonymous') storage.set(false);
  }, [status]);

  useEffect(() => {
    applyBrandColors(organization?.colors);
    if (organization?.colors?.primary) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', organization.colors.primary);
    const icon = document.getElementById('favicon');
    if (icon && organization?.favicon) {
      icon.setAttribute('href', imageUrl(organization.favicon));
      icon.setAttribute('type', organization.favicon.mimeType);
    }
  }, [organization]);
}
