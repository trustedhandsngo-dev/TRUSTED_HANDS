import { Router } from 'express';
import { z } from 'zod';
import * as c from '../controllers/auth.js';
import * as u from '../controllers/users.js';
import { validate } from '../middleware/validate.js';
import { authenticate, staff, permit } from '../middleware/auth.js';
import { limiter, requireCsrfHeader } from '../middleware/security.js';
import { bool, email, objectId, idParam, password, text, optionalText, optionalPhone } from '../validators/common.js';

export const authRoutes = Router();
const attempts = limiter({ limit: 10, byEmail: true, skipSuccess: true, message: 'Too many attempts. Try again in 15 minutes.' });
const sensitive = limiter({ limit: 30, skipSuccess: true });
const mail = limiter({ limit: 5, message: 'Too many requests. Try again in 15 minutes.' });
const code = z.string().trim().min(6).max(20);

authRoutes.get('/setup-status', c.setupStatus);
authRoutes.post('/setup', attempts, validate({ body: z.strictObject({ setupSecret: text(200), name: text(120), email, password }) }), c.setupFirstAdmin);
authRoutes.post('/login', attempts, validate({ body: z.strictObject({ email, password: text(200), portal: z.enum(['admin', 'volunteer']) }) }), c.login);
authRoutes.post('/2fa/verify', sensitive, validate({ body: z.strictObject({ challenge: text(1000), code }) }), c.verifyTwoFactor);
authRoutes.post('/refresh', requireCsrfHeader, c.refresh);
authRoutes.post('/logout', requireCsrfHeader, c.logout);
authRoutes.post('/forgot-password', mail, validate({ body: z.strictObject({ email }) }), c.forgotPassword);
authRoutes.post('/reset-password', sensitive, validate({ body: z.strictObject({ token: text(200), password }) }), c.resetPassword);
authRoutes.post('/verify-email', sensitive, validate({ body: z.strictObject({ token: text(200) }) }), c.verifyEmail);

authRoutes.use(authenticate);
authRoutes.get('/me', c.me);
authRoutes.patch('/me', validate({
  body: z.strictObject({
    name: text(120).optional(), phone: optionalPhone,
    notifications: z.strictObject({ inquiries: bool, donations: bool, volunteers: bool }).optional(),
  }),
}), c.updateMe);
authRoutes.post('/logout-all', c.logoutAll);
authRoutes.post('/change-password', sensitive, validate({ body: z.strictObject({ currentPassword: text(200), password }) }), c.changePassword);
authRoutes.post('/resend-verification', mail, c.resendVerification);
authRoutes.post('/2fa/setup', sensitive, validate({ body: z.strictObject({ password: text(200) }) }), c.setupTwoFactor);
authRoutes.post('/2fa/enable', sensitive, validate({ body: z.strictObject({ code }) }), c.enableTwoFactor);
authRoutes.post('/2fa/disable', sensitive, validate({ body: z.strictObject({ password: text(200), code }) }), c.disableTwoFactor);
authRoutes.post('/2fa/recovery-codes', sensitive, validate({ body: z.strictObject({ password: text(200), code }) }), c.regenerateRecoveryCodes);
authRoutes.get('/sessions', c.listSessions);
authRoutes.delete('/sessions/:id', validate({ params: idParam }), c.revokeSession);

const status = z.enum(['active', 'inactive']);
export const userRoutes = Router();
userRoutes.get('/assignees', ...staff('inquiries.manage', 'users.manage'), u.listAssignees);
userRoutes.use(...staff('users.manage'));
userRoutes.get('/', u.listUsers);
userRoutes.get('/:id', validate({ params: idParam }), u.getUser);
userRoutes.post('/', validate({ body: z.strictObject({ name: text(120), email, phone: optionalPhone, role: objectId, confirmPassword: optionalText(200) }) }), u.createUser);
userRoutes.patch('/:id', validate({ params: idParam, body: z.strictObject({ name: text(120).optional(), phone: optionalPhone, role: objectId.optional(), status: status.optional(), confirmPassword: optionalText(200) }) }), u.updateUser);
userRoutes.post('/:id/reset', validate({ params: idParam, body: z.strictObject({ resetTwoFactor: bool.optional(), confirmPassword: optionalText(200) }) }), u.resetUser);

const permissionList = z.array(z.string().max(60)).max(80);
export const roleRoutes = Router();
roleRoutes.use(...staff('roles.manage', 'users.manage'));
roleRoutes.get('/', u.listRoles);
roleRoutes.post('/', permit('roles.manage'), validate({ body: z.strictObject({ name: text(60, 2), description: optionalText(300), permissions: permissionList }) }), u.createRole);
roleRoutes.patch('/:id', permit('roles.manage'), validate({ params: idParam, body: z.strictObject({ name: text(60, 2).optional(), description: optionalText(300), permissions: permissionList.optional() }) }), u.updateRole);
roleRoutes.delete('/:id', permit('roles.manage'), validate({ params: idParam }), u.deleteRole);
