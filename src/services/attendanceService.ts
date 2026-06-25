import { supabase } from '../lib/supabase';
import type { Attendance } from '../types';

interface AttendanceRow {
  id: string;
  student_id: string;
  student_name: string;
  date: string;
  status: Attendance['status'];
}

const toAttendance = (r: AttendanceRow): Attendance => ({
  id: r.id,
  studentId: r.student_id,
  studentName: r.student_name,
  date: r.date,
  status: r.status,
});

export const attendanceService = {
  async list(): Promise<Attendance[]> {
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return (data as AttendanceRow[]).map(toAttendance);
  },

  // Upsert on (student_id, date): marks today's attendance, creating the row
  // if it does not exist or updating the status if it does. This fixes the
  // original localStorage behaviour, which silently did nothing when no record
  // existed yet for a student.
  async mark(
    studentId: string,
    studentName: string,
    date: string,
    status: Attendance['status']
  ): Promise<Attendance> {
    const { data, error } = await supabase
      .from('attendance')
      .upsert(
        { student_id: studentId, student_name: studentName, date, status },
        { onConflict: 'student_id,date' }
      )
      .select()
      .single();
    if (error) throw error;
    return toAttendance(data as AttendanceRow);
  },
};
