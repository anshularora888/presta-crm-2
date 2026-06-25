import { supabase } from '../lib/supabase';
import { validate } from '../lib/validation';
import type { Student } from '../types';

interface StudentRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  batch: string;
  guardian: string;
  guardian_phone: string;
  status: Student['status'];
  enrollment_date: string;
}

const toStudent = (r: StudentRow): Student => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  course: r.course,
  batch: r.batch,
  guardian: r.guardian,
  guardianPhone: r.guardian_phone,
  status: r.status,
  enrollmentDate: r.enrollment_date,
});

export const studentsService = {
  async list(): Promise<Student[]> {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return (data as StudentRow[]).map(toStudent);
  },

  async create(input: Omit<Student, 'id'>): Promise<Student> {
    validate.student(input);
    const { data, error } = await supabase
      .from('students')
      .insert({
        name: input.name,
        email: input.email,
        phone: input.phone,
        course: input.course,
        batch: input.batch,
        guardian: input.guardian,
        guardian_phone: input.guardianPhone,
        status: input.status,
        enrollment_date: input.enrollmentDate,
      })
      .select()
      .single();
    if (error) throw error;
    return toStudent(data as StudentRow);
  },

  async update(id: string, patch: Partial<Student>): Promise<Student> {
    validate.student(patch);
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.email !== undefined) row.email = patch.email;
    if (patch.phone !== undefined) row.phone = patch.phone;
    if (patch.course !== undefined) row.course = patch.course;
    if (patch.batch !== undefined) row.batch = patch.batch;
    if (patch.guardian !== undefined) row.guardian = patch.guardian;
    if (patch.guardianPhone !== undefined) row.guardian_phone = patch.guardianPhone;
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.enrollmentDate !== undefined) row.enrollment_date = patch.enrollmentDate;
    const { data, error } = await supabase
      .from('students')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toStudent(data as StudentRow);
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) throw error;
  },
};
