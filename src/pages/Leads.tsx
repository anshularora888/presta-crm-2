import { useState } from 'react';
import { useCRMStore, useAuthStore } from '../store';
import type { Lead } from '../types';
import { Trash2, Plus, Pencil } from 'lucide-react';

const empty = { name: '', email: '', phone: '', source: 'google' as Lead['source'], status: 'new' as Lead['status'], value: 0 };

export default function Leads() {
  const { leads, addLead, updateLead, deleteLead } = useCRMStore();
  const role = useAuthStore((s) => s.user?.role);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(empty);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredLeads = leads.filter(l =>
    l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openAdd = () => { setEditingId(null); setFormData(empty); setIsFormOpen(true); };
  const openEdit = (lead: Lead) => {
    setEditingId(lead.id);
    setFormData({ name: lead.name, email: lead.email, phone: lead.phone, source: lead.source, status: lead.status, value: lead.value });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    if (editingId) {
      await updateLead(editingId, formData);
    } else {
      await addLead(formData);
    }
    setSaving(false);
    setFormData(empty);
    setEditingId(null);
    setIsFormOpen(false);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Leads</h1>
        <button onClick={openAdd} className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          <Plus size={20} /> Add Lead
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
          <h2 className="font-semibold text-lg">{editingId ? 'Edit Lead' : 'New Lead'}</h2>
          <input type="text" placeholder="Name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
          <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
          <input type="tel" placeholder="Phone" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
          <select value={formData.source} onChange={(e) => setFormData({...formData, source: e.target.value as Lead['source']})} className="w-full px-4 py-2 border rounded-lg">
            <option value="google">Google</option>
            <option value="referral">Referral</option>
            <option value="social">Social</option>
            <option value="direct">Direct</option>
          </select>
          <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value as Lead['status']})} className="w-full px-4 py-2 border rounded-lg">
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="converted">Converted</option>
          </select>
          <input type="number" placeholder="Value" value={formData.value} onChange={(e) => setFormData({...formData, value: Number(e.target.value)})} className="w-full px-4 py-2 border rounded-lg" />
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving…' : editingId ? 'Update Lead' : 'Save Lead'}
            </button>
            <button type="button" onClick={() => { setIsFormOpen(false); setEditingId(null); }} className="px-4 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      )}

      <input type="text" placeholder="Search leads..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />

      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left">Name</th>
              <th className="px-6 py-3 text-left">Email</th>
              <th className="px-6 py-3 text-left">Phone</th>
              <th className="px-6 py-3 text-left">Source</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Value</th>
              <th className="px-6 py-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredLeads.map(lead => (
              <tr key={lead.id} className="border-b hover:bg-gray-50">
                <td className="px-6 py-3">{lead.name}</td>
                <td className="px-6 py-3">{lead.email}</td>
                <td className="px-6 py-3">{lead.phone}</td>
                <td className="px-6 py-3">{lead.source}</td>
                <td className="px-6 py-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    lead.status === 'converted' ? 'bg-green-100 text-green-800' :
                    lead.status === 'qualified' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {lead.status}
                  </span>
                </td>
                <td className="px-6 py-3">₹{lead.value}</td>
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <button onClick={() => openEdit(lead)} className="text-blue-600 hover:text-blue-800" title="Edit">
                      <Pencil size={18} />
                    </button>
                    {role === 'admin' && (
                      <button onClick={() => { if (confirm('Delete this lead?')) deleteLead(lead.id); }} className="text-red-600 hover:text-red-800" title="Delete">
                        <Trash2 size={18} />
                      </button>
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
