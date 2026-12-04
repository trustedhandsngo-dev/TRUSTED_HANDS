/* Which staff member created, changed or uploaded something is not for visitors or volunteers. */
const STAFF_ONLY = new Set(['createdBy', 'updatedBy', 'uploadedBy']);
function visibleTo(res, data) {
  if (data === null || typeof data !== 'object' || res.req.user?.userType === 'staff') return data;
  return JSON.parse(JSON.stringify(data, (key, value) => (STAFF_ONLY.has(key) ? undefined : value)));
}

export function ok(res, data = {}, message = 'Operation completed successfully', status = 200) {
  return res.status(status).json({ success: true, message, data: visibleTo(res, data) });
}
export const created = (res, data, message = 'Created successfully') => ok(res, data, message, 201);
export function paged(res, { items, meta }, message = 'Records retrieved') {
  return res.json({ success: true, message, data: visibleTo(res, items), meta });
}
