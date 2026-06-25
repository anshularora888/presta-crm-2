import { useState } from 'react';
import { useCRMStore, useAuthStore } from '../store';
import type { Fee } from '../types';
import { Plus, Trash2, IndianRupee } from 'lucide-react';

export default function Fees() {
  const { fees, students, addFee, recordPayment, deleteFee, currency } = useCRMStore();
  const role = useAuthStore((s) => s.user?.role);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState({ studentId: '', amount: 0, dueDate: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === formData.studentId);
    if (!student) return;
    setSaving(true);
    await addFee({ studentId: formData.studentId, studentName: student.name, amount: formData.amount, dueDate: formData.dueDate, description: formData.description });
    setSaving(false);
    setFormData({ studentId: '', amount: 0, dueDate: '', description: '' });
    setIsFormOpen(false);
  };

  const submitPayment = async (fee: Fee) => {
    if (payAmount <= 0) return;
    await recordPayment(fee.id, payAmount);
    setPayingId(null);
    setPayAmount(0);
  };

  const totalAmount = fees.reduce((sum, f) => sum + f.amount, 0);
  const totalPaid = fees.reduce((sum, f) => sum + f.paidAmount, 0);
  const totalPending = totalAmount - totalPaid;

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Fees Management</h1>
        <button onClick={() => setIsFormOpen(!isFormOpen)} className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
          <Plus size={20} /> Add Fee
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Total Amount</p>
          <p className="text-3xl font-bold text-blue-600 mt-2">{currency} {totalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Total Paid</p>
          <p className="text-3xl font-bold text-green-600 mt-2">{currency} {totalPaid.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Pending</p>
          <p className="text-3xl font-bold text-red-600 mt-2">{currency} {totalPending.toLocaleString()}</p>
        </div>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
          <select value={formData.studentId} onChange={(e) => setFormData({...formData, studentId: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required>
            <option value="">Select Student</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input type="number" placeholder="Amount" value={formData.amount} onChange={(e) => setFormData({...formData, amount: Number(e.target.value)})} className="w-full px-4 py-2 border rounded-lg" required />
          <input type="date" value={formData.dueDate} onChange={(e) => setFormData({...formData, dueDate: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
          <input type="text" placeholder="Description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
          <button type="submit" disabled={saving} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
            {saving ? 'Saving…' : 'Add Fee'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left">Student</th>
              <th className="px-6 py-3 text-left">Amount</th>
              <th className="px-6 py-3 text-left">Paid</th>
              <th className="px-6 py-3 text-left">Due Date</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {fees.map(fee => {
              const outstanding = fee.amount - fee.paidAmount;
              return (
                <tr key={fee.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-3">{fee.studentName}</td>
                  <td className="px-6 py-3">{currency} {fee.amount}</td>
                  <td className="px-6 py-3">{currency} {fee.paidAmount}</td>
                  <td className="px-6 py-3">{fee.dueDate}</td>
                  <td className="px-6 py-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      fee.status === 'paid' ? 'bg-green-100 text-green-800' :
                      fee.status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                      fee.status === 'overdue' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>{fee.status}</span>
                  </td>
                  <td className="px-6 py-3">
                    {payingId === fee.id ? (
                      <div className="flex items-center gap-2">
                        <input type="number" autoFocus value={payAmount} max={outstanding}
                          onChange={(e) => setPayAmount(Number(e.target.value))}
                          className="w-24 px-2 py-1 border rounded" placeholder="Amount" />
                        <button onClick={() => submitPayment(fee)} className="text-xs px-2 py-1 bg-green-600 text-white rounded">Save</button>
                        <button onClick={() => { setPayingId(null); setPayAmount(0); }} className="text-xs px-2 py-1 bg-gray-200 rounded">Cancel</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        {outstanding > 0 && (
                          <button onClick={() => { setPayingId(fee.id); setPayAmount(outstanding); }} className="flex items-center gap-1 text-xs px-2 py-1 bg-blue-600 text-white rounded" title="Record payment">
                            <IndianRupee size={14} /> Pay
                          </button>
                        )}
                        {role === 'admin' && (
                          <button onClick={() => { if (confirm('Delete this fee record?')) deleteFee(fee.id); }} className="text-red-600 hover:text-red-800" title="Delete"><Trash2 size={16} /></button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
