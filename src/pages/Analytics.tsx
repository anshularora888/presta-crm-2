import { useCRMStore } from '../store';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Analytics() {
  const { leads, students, fees } = useCRMStore();

  const leadsTrend = [
    { month: 'Jan', leads: 5 },
    { month: 'Feb', leads: 8 },
    { month: 'Mar', leads: 12 },
    { month: 'Apr', leads: leads.length },
  ];

  const revenueTrend = [
    { month: 'Jan', revenue: 10000 },
    { month: 'Feb', revenue: 15000 },
    { month: 'Mar', revenue: 20000 },
    { month: 'Apr', revenue: fees.reduce((sum, f) => sum + f.paidAmount, 0) },
  ];

  const studentsByCourse = Object.entries(
    students.reduce((acc: any, s) => {
      acc[s.course] = (acc[s.course] || 0) + 1;
      return acc;
    }, {})
  ).map(([course, count]) => ({ course, count: count as number }));

  return (
    <div className="p-8 space-y-8">
      <h1 className="text-3xl font-bold">Analytics</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Leads Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={leadsTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="leads" stroke="#3B82F6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Revenue Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="revenue" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">Students by Course</h2>
        <div className="space-y-3">
          {studentsByCourse.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between">
              <span>{item.course}</span>
              <div className="flex items-center space-x-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{width: `${(item.count / students.length) * 100}%`}}></div>
                </div>
                <span className="font-semibold">{item.count}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
