import { publicDataSlice } from './publicDataSlice';
const slice = publicDataSlice('settings', '/settings/public');
export const fetchSettings = slice.fetch;
export default slice.reducer;
