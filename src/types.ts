// Shared domain types for the CRM.
// Extracted from store.ts so services and the store can both import them
// without creating a circular dependency. The app uses camelCase field names
// throughout; the database uses snake_case. The services layer maps between them.

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: 'google' | 'referral' | 'social' | 'direct';
  status: 'new' | 'contacted' | 'qualified' | 'converted';
  value: number;
  createdAt: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  batch: string;
  guardian: string;
  guardianPhone: string;
  status: 'active' | 'inactive' | 'completed';
  enrollmentDate: string;
}

export interface Attendance {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
}

export interface Fee {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  dueDate: string;
  paidAmount: number;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  description: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignee: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'inprogress' | 'done';
  createdAt: string;
}

export type UserRole = 'admin' | 'manager';

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
  email: string;
}
