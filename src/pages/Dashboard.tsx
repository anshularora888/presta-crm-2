import { useCRMStore } from '../store';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const { leads, students, fees, tasks, currency } = useCRMStore();

  const totalLeads = leads.length;
  const convertedLeads = leads.filter(l => l.status === 'converted').length;
  const totalStudents = students.length;
  const totalRevenue = fees.reduce((sum, f) => sum + f.paidAmount, 0);

  const leadsBySource = Object.entries(
    leads.reduce((acc: any, l) => {
      acc[l.source] = (acc[l.source] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }));

  const feesByStatus = Object.entries(
    fees.reduce((acc: any, f) => {
      acc[f.status] = (acc[f.status] || 0) + f.amount;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }));

  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <p className="text-gray-500 text-sm">Total Leads</p>
          <p className="text-3xl font-bold text-blue-600 mt-2">{totalLeads}</p>
          <p className="text-xs text-green-600 mt-1">↑ {convertedLeads} converted</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <p className="text-gray-500 text-sm">Active Students</p>
          <p className="text-3xl font-bold text-green-600 mt-2">{totalStudents}</p>
          <p className="text-xs text-gray-500 mt-1">Enrolled & active</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <p className="text-gray-500 text-sm">Total Revenue</p>
          <p className="text-3xl font-bold text-purple-600 mt-2">{currency} {totalRevenue.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1">Paid fees</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <p className="text-gray-500 text-sm">Pending Tasks</p>
          <p className="text-3xl font-bold text-orange-600 mt-2">{tasks.filter(t => t.status === 'todo').length}</p>
          <p className="text-xs text-gray-500 mt-1">To be completed</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Source */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Leads by Source</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={leadsBySource} cx="50%" cy="50%" labelLine={false} label={{ position: 'insideBottomRight', fill: '#fff' }} outerRadius={100} fill="#8884d8" dataKey="value">
                {leadsBySource.map((_, index) => <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Fees by Status */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Fees by Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={feesByStatus}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Tasks */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">Upcoming Tasks</h2>
        <div className="space-y-3">
          {tasks.slice(0, 5).map(task => (
            <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <div className="flex-1">
                <p className="font-medium">{task.title}</p>
                <p className="text-sm text-gray-500">{task.assignee} • Due: {task.dueDate}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                task.priority === 'high' ? 'bg-red-100 text-red-800' :
                task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-green-100 text-green-800'
              }`}>
                {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
