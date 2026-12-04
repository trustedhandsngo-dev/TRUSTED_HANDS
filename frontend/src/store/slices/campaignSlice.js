import { publicDataSlice } from './publicDataSlice';
/** Campaigns that currently accept donations, used by campaign selectors. */
const slice = publicDataSlice('campaign', '/campaigns/options');
export const fetchCampaignOptions = slice.fetch;
export default slice.reducer;
