import { useState } from 'react';
import { useCRMStore } from '../store';
import type { Task } from '../types';
import { Plus, Pencil } from 'lucide-react';

const empty = { title: '', description: '', assignee: '', dueDate: '', priority: 'medium' as Task['priority'], status: 'todo' as Task['status'] };

export default function Tasks() {
  const { tasks, addTask, updateTask, deleteTask } = useCRMStore();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(empty);
  const [saving, setSaving] = useState(false);

  const openAdd = () => { setEditingId(null); setFormData(empty); setIsFormOpen(true); };
  const openEdit = (t: Task) => {
    setEditingId(t.id);
    setFormData({ title: t.title, description: t.description, assignee: t.assignee, dueDate: t.dueDate, priority: t.priority, status: t.status });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (editingId) {
      await updateTask(editingId, formData);
    } else {
      await addTask(formData);
    }
    setSaving(false);
    setFormData(empty);
    setEditingId(null);
    setIsFormOpen(false);
  };

  const statuses: Task['status'][] = ['todo', 'inprogress', 'done'];

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Tasks</h1>
        <button onClick={openAdd} className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          <Plus size={20} /> Add Task
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
          <h2 className="font-semibold text-lg">{editingId ? 'Edit Task' : 'New Task'}</h2>
          <input type="text" placeholder="Title" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
          <textarea placeholder="Description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-4 py-2 border rounded-lg h-24"></textarea>
          <input type="text" placeholder="Assignee" value={formData.assignee} onChange={(e) => setFormData({...formData, assignee: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
          <input type="date" value={formData.dueDate} onChange={(e) => setFormData({...formData, dueDate: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
          <select value={formData.priority} onChange={(e) => setFormData({...formData, priority: e.target.value as Task['priority']})} className="w-full px-4 py-2 border rounded-lg">
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving…' : editingId ? 'Update Task' : 'Add Task'}
            </button>
            <button type="button" onClick={() => { setIsFormOpen(false); setEditingId(null); }} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statuses.map(status => (
          <div key={status} className="bg-gray-100 p-4 rounded-lg">
            <h2 className="font-semibold mb-4 capitalize text-lg">{status === 'inprogress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}</h2>
            <div className="space-y-3">
              {tasks.filter(t => t.status === status).map(task => (
                <div key={task.id} className="bg-white p-4 rounded-lg shadow hover:shadow-md transition">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-sm">{task.title}</h3>
                    <button onClick={() => openEdit(task)} className="text-blue-600 hover:text-blue-800" title="Edit"><Pencil size={14} /></button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{task.assignee}</p>
                  <p className="text-xs text-gray-500">Due: {task.dueDate}</p>
                  <div className="flex gap-2 mt-2">
                    {statuses.map(s => (
                      <button key={s} onClick={() => updateTask(task.id, { status: s })} className={`text-xs px-2 py-1 rounded ${status === s ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}>
                        {s.charAt(0).toUpperCase()}
                      </button>
                    ))}
                    <button onClick={() => { if (confirm('Delete this task?')) deleteTask(task.id); }} className="text-xs px-2 py-1 bg-red-100 text-red-600 rounded">Del</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
