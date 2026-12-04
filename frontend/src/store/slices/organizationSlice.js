import { publicDataSlice } from './publicDataSlice';
const slice = publicDataSlice('organization', '/organization');
export const fetchOrganization = slice.fetch;
export default slice.reducer;
