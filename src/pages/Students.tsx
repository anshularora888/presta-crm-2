import { useState } from 'react';
import { useCRMStore, useAuthStore } from '../store';
import type { Student } from '../types';
import { Plus, Trash2, Pencil } from 'lucide-react';

const empty = {
  name: '', email: '', phone: '', course: '', batch: '', guardian: '', guardianPhone: '',
  status: 'active' as Student['status'], enrollmentDate: new Date().toISOString().split('T')[0],
};

export default function Students() {
  const { students, addStudent, updateStudent, deleteStudent } = useCRMStore();
  const role = useAuthStore((s) => s.user?.role);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(empty);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.course.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openAdd = () => { setEditingId(null); setFormData(empty); setIsFormOpen(true); };
  const openEdit = (s: Student) => {
    setEditingId(s.id);
    setFormData({ name: s.name, email: s.email, phone: s.phone, course: s.course, batch: s.batch, guardian: s.guardian, guardianPhone: s.guardianPhone, status: s.status, enrollmentDate: s.enrollmentDate });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (editingId) {
      await updateStudent(editingId, formData);
    } else {
      await addStudent(formData);
    }
    setSaving(false);
    setFormData(empty);
    setEditingId(null);
    setIsFormOpen(false);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Students</h1>
        <button onClick={openAdd} className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          <Plus size={20} /> Add Student
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow grid grid-cols-2 gap-4">
          <h2 className="col-span-2 font-semibold text-lg">{editingId ? 'Edit Student' : 'New Student'}</h2>
          <input type="text" placeholder="Name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="col-span-2 px-4 py-2 border rounded-lg" required />
          <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="px-4 py-2 border rounded-lg" required />
          <input type="tel" placeholder="Phone" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="px-4 py-2 border rounded-lg" required />
          <input type="text" placeholder="Course" value={formData.course} onChange={(e) => setFormData({...formData, course: e.target.value})} className="px-4 py-2 border rounded-lg" required />
          <input type="text" placeholder="Batch" value={formData.batch} onChange={(e) => setFormData({...formData, batch: e.target.value})} className="px-4 py-2 border rounded-lg" required />
          <input type="text" placeholder="Guardian Name" value={formData.guardian} onChange={(e) => setFormData({...formData, guardian: e.target.value})} className="px-4 py-2 border rounded-lg" required />
          <input type="tel" placeholder="Guardian Phone" value={formData.guardianPhone} onChange={(e) => setFormData({...formData, guardianPhone: e.target.value})} className="px-4 py-2 border rounded-lg" required />
          <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value as Student['status']})} className="px-4 py-2 border rounded-lg">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="completed">Completed</option>
          </select>
          <input type="date" value={formData.enrollmentDate} onChange={(e) => setFormData({...formData, enrollmentDate: e.target.value})} className="px-4 py-2 border rounded-lg" />
          <div className="col-span-2 flex gap-3">
            <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving…' : editingId ? 'Update Student' : 'Save Student'}
            </button>
            <button type="button" onClick={() => { setIsFormOpen(false); setEditingId(null); }} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      )}

      <input type="text" placeholder="Search students..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />

      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left">Name</th>
              <th className="px-6 py-3 text-left">Course</th>
              <th className="px-6 py-3 text-left">Batch</th>
              <th className="px-6 py-3 text-left">Guardian</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map(student => (
              <tr key={student.id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{student.name}</td>
                <td className="px-6 py-3">{student.course}</td>
                <td className="px-6 py-3">{student.batch}</td>
                <td className="px-6 py-3">{student.guardian}</td>
                <td className="px-6 py-3"><span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">{student.status}</span></td>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <button onClick={() => openEdit(student)} className="text-blue-600 hover:text-blue-800" title="Edit"><Pencil size={18} /></button>
                    {role === 'admin' && (
                      <button onClick={() => { if (confirm('Delete this student? This also removes their attendance and fees.')) deleteStudent(student.id); }} className="text-red-600 hover:text-red-800" title="Delete"><Trash2 size={18} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
