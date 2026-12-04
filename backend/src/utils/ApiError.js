export class ApiError extends Error {
  constructor(status, message, errors, code) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}
export const badRequest = (m, errors) => new ApiError(400, m, errors);
export const unauthorized = (m = 'Authentication required', code) => new ApiError(401, m, undefined, code);
export const forbidden = (m = 'You do not have permission to do this', code) => new ApiError(403, m, undefined, code);
export const notFound = (what = 'Record') => new ApiError(404, `${what} not found`);
export const conflict = (m) => new ApiError(409, m);
