import { describe, expect, it } from 'vitest';
import { storageError } from '../src/services/storage.js';

describe('storage errors', () => {
  it('explains a file that is over the storage plan limit', () => {
    const e = storageError({ http_code: 400, message: 'File size too large. Got 20971520. Maximum is 10485760.' });
    expect(e.status).toBe(413);
    expect(e.message).toContain('10 MB');
  });
  it('explains wrong storage credentials', () => {
    expect(storageError({ http_code: 401, message: 'Invalid api_key abc' }).message).toContain('CLOUDINARY_');
  });
  it('passes on the storage service reason for anything else', () => {
    const e = storageError({ http_code: 400, message: 'Invalid image file' });
    expect(e.status).toBe(502);
    expect(e.message).toContain('Invalid image file');
  });
});
