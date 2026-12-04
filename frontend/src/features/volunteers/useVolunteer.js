import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchVolunteer } from '@/store/slices/volunteerSlice';

export function useVolunteer() {
  const dispatch = useDispatch();
  const state = useSelector((s) => s.volunteer);
  const reload = useCallback(() => dispatch(fetchVolunteer()), [dispatch]);
  return { ...state, reload };
}
