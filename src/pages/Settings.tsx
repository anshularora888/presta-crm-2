import { useAuthStore, useCRMStore } from '../store';
import { useNavigate } from 'react-router-dom';

export default function Settings() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { currency, setCurrency, theme, setTheme, refreshData, teamList } = useCRMStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleRefreshData = async () => {
    await refreshData();
    alert('Data refreshed from server.');
  };

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold">Settings</h1>

      <div className="bg-white p-8 rounded-lg shadow max-w-2xl">
        <div className="mb-8 pb-8 border-b">
          <h2 className="text-xl font-semibold mb-4">Profile</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input type="text" value={user?.name || ''} disabled className="w-full px-4 py-2 border bg-gray-100 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={user?.email || ''} disabled className="w-full px-4 py-2 border bg-gray-100 rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <input type="text" value={user?.role || ''} disabled className="w-full px-4 py-2 border bg-gray-100 rounded-lg" />
            </div>
          </div>
        </div>

        <div className="mb-8 pb-8 border-b">
          <h2 className="text-xl font-semibold mb-4">Organization Settings</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full px-4 py-2 border rounded-lg">
                <option value="INR">Indian Rupee (₹)</option>
                <option value="USD">US Dollar ($)</option>
                <option value="EUR">Euro (€)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Theme</label>
              <select value={theme} onChange={(e) => setTheme(e.target.value as any)} className="w-full px-4 py-2 border rounded-lg">
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mb-8 pb-8 border-b">
          <h2 className="text-xl font-semibold mb-4">Team</h2>
          <div className="space-y-2">
            {teamList.map((member, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span>{member}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-8 pb-8 border-b">
          <h2 className="text-xl font-semibold mb-4">Data</h2>
          <button
            onClick={handleRefreshData}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 mb-4"
          >
            Refresh Data from Server
          </button>
          <button
            onClick={handleLogout}
            className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        <div className="text-sm text-gray-500">
          <p>© 2024 PRESTA Academy CRM. All rights reserved.</p>
          <p>Version 1.0.0</p>
        </div>
      </div>
    </div>
  );
}
