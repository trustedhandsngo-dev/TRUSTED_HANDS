import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `No API route for ${req.method} ${req.path}` });
}

function normalise(error) {
  if (error instanceof ApiError) return error;
  if (error instanceof multer.MulterError) {
    return new ApiError(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400, error.code === 'LIMIT_FILE_SIZE' ? 'The file is too large' : 'The upload was not accepted');
  }
  if (error.name === 'ValidationError' && error.errors) {
    return new ApiError(400, 'Please correct the highlighted fields', Object.values(error.errors).map((e) => ({ field: e.path, message: e.message })));
  }
  if (error.name === 'CastError') return new ApiError(400, `Invalid value for ${error.path}`);
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
    return new ApiError(409, `A record with this ${field} already exists`);
  }
  if (error.type === 'entity.too.large') return new ApiError(413, 'The request is too large');
  if (error.type === 'entity.parse.failed') return new ApiError(400, 'The request body is not valid JSON');
  return null;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const known = normalise(error);
  if (!known) logger.error('Unhandled error', { path: req.path, method: req.method, error: error.message, stack: error.stack });
  const status = known?.status ?? 500;
  return res.status(status).json({
    success: false,
    message: known?.message ?? 'Something went wrong on our side. Please try again.',
    ...(known?.errors && { errors: known.errors }),
    ...(known?.code && typeof known.code === 'string' && { code: known.code }),
  });
}
