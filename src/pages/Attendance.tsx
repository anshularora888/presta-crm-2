import { useCRMStore } from '../store';

export default function Attendance() {
  const { students, attendance, markAttendance } = useCRMStore();
  const today = new Date().toISOString().split('T')[0];

  const todayAttendance = attendance.filter(a => a.date === today);

  return (
    <div className="p-8 space-y-6">
      <h1 className="text-3xl font-bold">Attendance - {today}</h1>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-6 py-3 text-left">Student Name</th>
              <th className="px-6 py-3 text-left">Status</th>
              <th className="px-6 py-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {students.map(student => {
              const record = todayAttendance.find(a => a.studentId === student.id);
              const status = record?.status || 'absent';
              return (
                <tr key={student.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-3">{student.name}</td>
                  <td className="px-6 py-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      status === 'present' ? 'bg-green-100 text-green-800' :
                      status === 'absent' ? 'bg-red-100 text-red-800' :
                      status === 'late' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {status}
                    </span>
                  </td>
                  <td className="px-6 py-3 space-x-2">
                    {['present', 'absent', 'late', 'excused'].map(s => (
                      <button
                        key={s}
                        onClick={() => markAttendance(student.id, student.name, s as 'present' | 'absent' | 'late' | 'excused')}
                        className={`px-3 py-1 text-sm rounded ${
                          status === s ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800'
                        }`}
                      >
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    ))}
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
