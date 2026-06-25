import { supabase } from '../lib/supabase';
import { validate } from '../lib/validation';
import type { Fee } from '../types';

interface FeeRow {
  id: string;
  student_id: string;
  student_name: string;
  amount: number;
  due_date: string;
  paid_amount: number;
  status: Fee['status'];
  description: string;
}

const toFee = (r: FeeRow): Fee => ({
  id: r.id,
  studentId: r.student_id,
  studentName: r.student_name,
  amount: Number(r.amount),
  dueDate: r.due_date,
  paidAmount: Number(r.paid_amount),
  status: r.status,
  description: r.description,
});

export const feesService = {
  async list(): Promise<Fee[]> {
    const { data, error } = await supabase
      .from('fees')
      .select('*')
      .order('due_date', { ascending: true });
    if (error) throw error;
    return (data as FeeRow[]).map(toFee);
  },

  // paid_amount and status are managed by the database (recompute trigger from
  // fee_payments). A new fee starts at 0 paid; record payments via recordPayment.
  async create(input: Omit<Fee, 'id' | 'paidAmount' | 'status'> & { status?: Fee['status'] }): Promise<Fee> {
    validate.fee(input);
    const { data, error } = await supabase
      .from('fees')
      .insert({
        student_id: input.studentId,
        student_name: input.studentName,
        amount: input.amount,
        due_date: input.dueDate,
        description: input.description,
        status: input.status ?? 'pending',
      })
      .select()
      .single();
    if (error) throw error;
    return toFee(data as FeeRow);
  },

  async update(id: string, patch: Partial<Fee>): Promise<Fee> {
    const row: Record<string, unknown> = {};
    if (patch.studentId !== undefined) row.student_id = patch.studentId;
    if (patch.studentName !== undefined) row.student_name = patch.studentName;
    if (patch.amount !== undefined) row.amount = patch.amount;
    if (patch.dueDate !== undefined) row.due_date = patch.dueDate;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.status !== undefined) row.status = patch.status;
    // Note: paid_amount is intentionally NOT settable directly; use recordPayment.
    const { data, error } = await supabase
      .from('fees')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toFee(data as FeeRow);
  },

  // Record a payment against a fee. The DB trigger recomputes paid_amount and
  // status. Returns the refreshed fee so the UI reflects the new totals.
  async recordPayment(feeId: string, amount: number, note = ''): Promise<Fee> {
    // Load the fee to validate against the outstanding balance.
    const { data: feeData, error: feeErr } = await supabase
      .from('fees')
      .select('*')
      .eq('id', feeId)
      .single();
    if (feeErr) throw feeErr;
    const current = toFee(feeData as FeeRow);
    validate.payment(amount, current.amount - current.paidAmount);

    const { data: userData } = await supabase.auth.getUser();
    const { error: payErr } = await supabase.from('fee_payments').insert({
      fee_id: feeId,
      amount,
      note,
      recorded_by: userData.user?.id ?? null,
    });
    if (payErr) throw payErr;
    const { data, error } = await supabase
      .from('fees')
      .select('*')
      .eq('id', feeId)
      .single();
    if (error) throw error;
    return toFee(data as FeeRow);
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('fees').delete().eq('id', id);
    if (error) throw error;
  },
};
