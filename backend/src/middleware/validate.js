import { badRequest } from '../utils/ApiError.js';

export const formatIssues = (issues) => issues.map((i) => ({ field: i.path.join('.'), message: i.message }));

export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (!result.success) throw badRequest('Please correct the highlighted fields', formatIssues(result.error.issues));
  return result.data;
}

export const validate = ({ body, params }) => Object.assign((req, _res, next) => {
  if (params) parse(params, req.params);
  if (body) req.body = parse(body, req.body);
  next();
}, { doc: { body } });
