// Mirrors the backend's Bean Validation rules. The backend remains authoritative.
import { z } from 'zod';
import { ATTACHMENT_EXTENSIONS, ATTACHMENT_MAX_BYTES, PRIORITIES } from '../constants';

const required = (max) => z.string().trim().min(1, 'Required').max(max, `At most ${max} characters`);
const optional = (max) => z.string().trim().max(max, `At most ${max} characters`);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date');
const password = z.string().regex(/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/, '8-72 characters with at least one letter and one digit');
const email = z.email('Enter a valid email').max(200);
// Number inputs deliver strings.
const wholeNumber = z
  .string()
  .trim()
  .regex(/^\d{1,9}$/, 'Enter a whole number, 0 or more');
const notFuture = (today) => date.refine((d) => d <= today, 'Date cannot be in the future');

// The username is the email address; accounts created before that still sign in with their old username.
export const loginSchema = z.object({ username: required(200), password: z.string().min(1, 'Required').max(72) });

export const incidentSchema = (today) =>
  z.object({
    date: notFuture(today),
    summary: required(250),
    description: required(4000),
    usersImpacted: wholeNumber,
    priority: z.enum(PRIORITIES, 'Choose a priority'),
  });
export const problemSchema = (today) =>
  z.object({
    date: notFuture(today),
    summary: required(250),
    description: required(4000),
    usersImpacted: wholeNumber,
  });
export const enhancementSchema = () => z.object({ date, summary: required(250), description: required(4000) });

export const editTicketSchema = z.object({
  summary: required(250),
  description: required(4000),
  usersImpacted: z.union([z.literal(''), wholeNumber]),
  priority: z.string(),
});
export const reopenSchema = z.object({ reason: required(1000) });
export const commentSchema = z.object({ comments: optional(1000) });

export const worklogSchema = (today, allowOvernight) =>
  z
    .object({
      workDate: notFuture(today),
      startTime: z.string().regex(/^\d{2}:\d{2}/, 'Required'),
      endTime: z.string().regex(/^\d{2}:\d{2}/, 'Required'),
      description: required(2000),
    })
    .superRefine((v, ctx) => {
      const issue = (message) => ctx.addIssue({ code: 'custom', path: ['endTime'], message });
      if (!v.startTime || !v.endTime) return;
      if (v.startTime.slice(0, 5) === v.endTime.slice(0, 5)) issue('Start and end time cannot be the same');
      else if (!allowOvernight && v.endTime < v.startTime) issue('End time must be after start time');
    });

export const projectSchema = z.object({
  name: required(150),
  code: z.string().regex(/^[A-Z][A-Z0-9]{1,19}$/, '2-20 upper-case letters or digits, starting with a letter'),
  description: optional(1000),
  timeZone: required(60),
  allowOvernightWorklogs: z.boolean(),
});
export const createUserSchema = z.object({
  email,
  fullName: required(150),
  password,
});
export const editUserSchema = z.object({ email, fullName: required(150), newPassword: z.union([z.literal(''), password]) });
export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, 'Required'), newPassword: password, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });
export const roleSchema = z.object({
  code: z.string().regex(/^[A-Z][A-Z0-9_]{2,49}$/, '3-50 upper-case letters, digits or underscore'),
  name: required(100),
  description: optional(500),
  scope: z.enum(['PROJECT', 'GLOBAL']),
});

export function fileError(file) {
  const extension = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
  if (!ATTACHMENT_EXTENSIONS.includes(extension)) return `${file.name}: file type is not allowed`;
  if (file.size === 0) return `${file.name}: file is empty`;
  if (file.size > ATTACHMENT_MAX_BYTES) return `${file.name}: larger than 10 MB`;
  return null;
}

// Phase 2
const code = z.string().trim().regex(/^[A-Za-z0-9._-]{2,30}$/, '2-30 letters, digits, dot, underscore or hyphen');
// Name, code and contact email follow the business user; only these details are editable.
export const customerSchema = z.object({
  description: optional(1000),
  contactPhone: optional(40),
  address: optional(500),
});
export const applicationSchema = z.object({ applicationName: required(150), applicationCode: code, description: optional(1000) });
export const groupSchema = z.object({ groupName: required(150), groupCode: code, description: optional(1000) });
