import { supabase } from '../lib/supabase';
import { validate } from '../lib/validation';
import type { Task } from '../types';

interface TaskRow {
  id: string;
  title: string;
  description: string;
  assignee: string;
  due_date: string | null;
  priority: Task['priority'];
  status: Task['status'];
  created_at: string;
}

const toTask = (r: TaskRow): Task => ({
  id: r.id,
  title: r.title,
  description: r.description,
  assignee: r.assignee,
  dueDate: r.due_date ?? '',
  priority: r.priority,
  status: r.status,
  createdAt: r.created_at,
});

export const tasksService = {
  async list(): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data as TaskRow[]).map(toTask);
  },

  async create(input: Omit<Task, 'id' | 'createdAt'>): Promise<Task> {
    validate.task(input);
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        title: input.title,
        description: input.description,
        assignee: input.assignee,
        due_date: input.dueDate || null,
        priority: input.priority,
        status: input.status,
      })
      .select()
      .single();
    if (error) throw error;
    return toTask(data as TaskRow);
  },

  async update(id: string, patch: Partial<Task>): Promise<Task> {
    validate.task(patch);
    const row: Record<string, unknown> = {};
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.assignee !== undefined) row.assignee = patch.assignee;
    if (patch.dueDate !== undefined) row.due_date = patch.dueDate || null;
    if (patch.priority !== undefined) row.priority = patch.priority;
    if (patch.status !== undefined) row.status = patch.status;
    const { data, error } = await supabase
      .from('tasks')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return toTask(data as TaskRow);
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw error;
  },
};
