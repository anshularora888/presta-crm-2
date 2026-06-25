import { supabase } from '../lib/supabase';
import { validate } from '../lib/validation';
import type { Lead } from '../types';

// Shape of a row as stored in Postgres (snake_case).
interface LeadRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: Lead['source'];
  status: Lead['status'];
  value: number;
  created_at: string;
}

const toLead = (r: LeadRow): Lead => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  source: r.source,
  status: r.status,
  value: Number(r.value),
  createdAt: r.created_at,
});

export const leadsService = {
  async list(): Promise<Lead[]> {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data as LeadRow[]).map(toLead);
  },

  async create(input: Omit<Lead, 'id' | 'createdAt'>): Promise<Lead> {
    validate.lead(input);
    const { data, error } = await supabase
      .from('leads')
      .insert({
        name: input.name,
        email: input.email,
        phone: input.phone,
        source: input.source,
        status: input.status,
        value: input.value,
      })
      .select()
      .single();
    if (error) throw error;
    return toLead(data as LeadRow);
  },

  async update(id: string, patch: Partial<Lead>): Promise<Lead> {
    validate.lead(patch);
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.email !== undefined) row.email = patch.email;
    if (patch.phone !== undefined) row.phone = patch.phone;
    if (patch.source !== undefined) row.source = patch.source;
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.value !== undefined) row.value = patch.value;
    const { data, error } = await supabase
      .from('leads')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toLead(data as LeadRow);
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) throw error;
  },
};
