import { useCallback } from 'react';
import { useSelector } from 'react-redux';

/** Interface permissions only hide controls. The API enforces every permission itself. */
export function useAuth() {
  const { user, status, mustEnrollTwoFactor } = useSelector((state) => state.auth);
  const can = useCallback((...permissions) => {
    const held = user?.permissions ?? [];
    return held.includes('*') || permissions.length === 0 || permissions.some((p) => held.includes(p));
  }, [user]);
  return { user, status, mustEnrollTwoFactor, can, isStaff: user?.userType === 'staff', isVolunteer: user?.userType === 'volunteer' };
}
