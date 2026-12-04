import { Router } from 'express';
import { z } from 'zod';
import { StaffRecord, AdminRecord } from '../models/index.js';
import { manageRouter } from '../controllers/crud.js';
import { assertRecordDocuments } from '../services/media.js';
import { STAFF_TYPES, STAFF_STATUS, ADMIN_RECORD_TYPES } from '../config/constants.js';
import { badRequest } from '../utils/ApiError.js';
import { email, idList, optionalDate, optionalId, optionalPhone, optionalText, text, date } from '../validators/common.js';

/* Private HR and administrative records. Nothing here is ever served publicly. */
const documents = idList(20).optional();

const staffSchema = z.strictObject({
  fullName: text(120, 2),
  employeeCode: optionalText(40),
  designation: optionalText(120),
  department: optionalText(120),
  employmentType: z.enum(STAFF_TYPES).optional(),
  status: z.enum(STAFF_STATUS).optional(),
  email: z.union([z.literal(''), email]).optional(),
  phone: optionalPhone,
  address: optionalText(500),
  emergencyContact: z.strictObject({ name: optionalText(120), phone: optionalText(20) }).optional(),
  joinedOn: optionalDate,
  endedOn: optionalDate,
  teamMember: optionalId,
  documents,
  notes: optionalText(3000),
});

const adminSchema = z.strictObject({
  title: text(180, 2),
  recordType: z.enum(ADMIN_RECORD_TYPES),
  referenceNumber: optionalText(80),
  recordDate: date.optional(),
  expiresOn: optionalDate,
  description: optionalText(3000),
  documents,
});

const guard = (from, to, message) => async (req, data, doc) => {
  const start = data[from] === undefined ? doc?.[from] : data[from];
  const end = data[to] === undefined ? doc?.[to] : data[to];
  if (start && end && new Date(end) < new Date(start)) throw badRequest(message, [{ field: to, message }]);
  if (data.documents) await assertRecordDocuments(data.documents);
};

const shared = { view: ['records.view', 'records.manage'], manage: ['records.manage'], populate: ['documents'] };

export const staffRecordRoutes = Router();
staffRecordRoutes.use('/manage', manageRouter({
  ...shared,
  model: StaffRecord,
  name: 'staff-record',
  schema: staffSchema,
  searchFields: ['fullName', 'employeeCode', 'designation', 'department', 'email'],
  filters: { status: 'string', employmentType: 'string', department: 'string' },
  sortable: ['fullName', 'joinedOn', 'createdAt'],
  defaultSort: 'fullName',
  check: guard('joinedOn', 'endedOn', 'The end date cannot be before the joining date'),
}));

export const adminRecordRoutes = Router();
adminRecordRoutes.use('/manage', manageRouter({
  ...shared,
  model: AdminRecord,
  name: 'admin-record',
  schema: adminSchema,
  searchFields: ['title', 'referenceNumber', 'description'],
  filters: { recordType: 'string' },
  sortable: ['title', 'recordDate', 'expiresOn', 'createdAt'],
  dateField: 'recordDate',
  check: guard('recordDate', 'expiresOn', 'The expiry date cannot be before the record date'),
}));
