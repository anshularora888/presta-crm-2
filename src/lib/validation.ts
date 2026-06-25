// Lightweight validation used by the services layer before any write reaches
// the database. Throws Error with a human-readable message; the store catches
// it and surfaces it via the error banner. This is defense-in-depth alongside
// the database constraints and RLS.

export class ValidationError extends Error {}

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v: string) => /^[0-9+\-\s()]{7,15}$/.test(v.trim());

function req(value: unknown, field: string): string {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new ValidationError(`${field} is required.`);
  }
  return String(value).trim();
}

export const validate = {
  lead(input: { name?: string; email?: string; phone?: string; value?: number }) {
    if (input.name !== undefined) req(input.name, 'Name');
    if (input.email !== undefined && input.email !== '' && !isEmail(input.email))
      throw new ValidationError('Please enter a valid email address.');
    if (input.phone !== undefined && input.phone !== '' && !isPhone(input.phone))
      throw new ValidationError('Please enter a valid phone number.');
    if (input.value !== undefined && (isNaN(input.value) || input.value < 0))
      throw new ValidationError('Value must be zero or a positive number.');
  },

  student(input: {
    name?: string; email?: string; phone?: string; course?: string;
    batch?: string; guardianPhone?: string;
  }) {
    if (input.name !== undefined) req(input.name, 'Name');
    if (input.course !== undefined) req(input.course, 'Course');
    if (input.batch !== undefined) req(input.batch, 'Batch');
    if (input.email !== undefined && input.email !== '' && !isEmail(input.email))
      throw new ValidationError('Please enter a valid email address.');
    if (input.phone !== undefined && input.phone !== '' && !isPhone(input.phone))
      throw new ValidationError('Please enter a valid phone number.');
    if (input.guardianPhone !== undefined && input.guardianPhone !== '' && !isPhone(input.guardianPhone))
      throw new ValidationError('Please enter a valid guardian phone number.');
  },

  fee(input: { studentId?: string; amount?: number; dueDate?: string }) {
    if (input.studentId !== undefined) req(input.studentId, 'Student');
    if (input.dueDate !== undefined) req(input.dueDate, 'Due date');
    if (input.amount !== undefined && (isNaN(input.amount) || input.amount < 0))
      throw new ValidationError('Amount must be zero or a positive number.');
  },

  payment(amount: number, outstanding: number) {
    if (isNaN(amount) || amount <= 0)
      throw new ValidationError('Payment amount must be greater than zero.');
    if (amount > outstanding + 0.001)
      throw new ValidationError(
        `Payment exceeds the outstanding balance (${outstanding}).`
      );
  },

  task(input: { title?: string; assignee?: string }) {
    if (input.title !== undefined) req(input.title, 'Title');
    if (input.assignee !== undefined) req(input.assignee, 'Assignee');
  },
};
