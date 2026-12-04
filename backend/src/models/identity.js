import { model, makeSchema, ref, req, str, ObjectId, Schema } from './base.js';

const userSchema = makeSchema(
  {
    name: req(120),
    email: req(160, { lowercase: true, unique: true }),
    phone: str(20),
    passwordHash: { type: String, required: true, select: false },
    userType: { type: String, enum: ['staff', 'volunteer'], required: true, index: true },
    role: ref('Role'),
    status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
    isEmailVerified: { type: Boolean, default: false },
    mustChangePassword: { type: Boolean, default: false },
    lastLoginAt: Date,
    passwordChangedAt: Date,
    failedLogins: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, select: false },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String, select: false },
    twoFactorPendingSecret: { type: String, select: false },
    twoFactorLastStep: { type: Number, select: false },
    recoveryCodes: { type: [String], select: false },
    notifications: {
      inquiries: { type: Boolean, default: true },
      donations: { type: Boolean, default: true },
      volunteers: { type: Boolean, default: true },
    },
  },
  {
    toJSON: {
      transform: (_doc, out) => {
        for (const k of ['passwordHash', 'twoFactorSecret', 'twoFactorPendingSecret', 'recoveryCodes', 'failedLogins', 'lockedUntil', 'twoFactorLastStep']) delete out[k];
        return out;
      },
    },
  },
);
export const User = model('User', userSchema);

export const Role = model('Role', makeSchema({
  key: req(60, { unique: true }),
  name: req(60),
  description: str(300),
  permissions: [{ type: String }],
  isSystem: { type: Boolean, default: false },
}));

const sessionSchema = makeSchema({
  user: ref('User', { required: true, index: true }),
  tokenHash: { type: String, required: true, unique: true },
  family: { type: String, required: true, index: true },
  expiresAt: { type: Date, required: true },
  rotatedAt: Date,
  revokedAt: Date,
  ip: str(64),
  userAgent: str(300),
});
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const Session = model('Session', sessionSchema);

const authTokenSchema = makeSchema({
  user: ref('User', { required: true, index: true }),
  type: { type: String, enum: ['verify-email', 'reset-password'], required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  usedAt: Date,
});
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const AuthToken = model('AuthToken', authTokenSchema);

const auditSchema = new Schema(
  {
    actor: ref('User', { index: true }),
    actorName: str(160),
    action: req(60, { index: true }),
    resource: req(60, { index: true }),
    resourceId: str(60),
    ip: str(64),
    metadata: Schema.Types.Mixed,
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
auditSchema.index({ createdAt: -1 });
// Audit entries are append-only: every mutating model operation is refused.
const refuse = () => { throw new Error('Audit logs are immutable'); };
auditSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete', 'replaceOne', 'findOneAndReplace'], refuse);
auditSchema.pre('save', function guard() { if (!this.isNew) refuse(); });
auditSchema.pre('deleteOne', { document: true, query: false }, refuse);
export const AuditLog = model('AuditLog', auditSchema);
export { ObjectId };
