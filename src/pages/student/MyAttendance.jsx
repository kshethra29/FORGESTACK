import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { format } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';

export default function MyAttendance() {
  const { user } = useAuth();
  const [data, setData] = useState({ loading: true, attendance: [], student: null, percentage: 0, presentCount: 0, total: 0 });

  useEffect(() => {
    async function fetchData() {
      if (!user?.student_id) return;
      try {
        const [ { data: student }, { data: attendance } ] = await Promise.all([
          supabase.from('students').select('*').eq('id', user.student_id).single(),
          supabase.from('attendance').select('*, sessions(*)').eq('student_id', user.student_id).order('sessions(date)', { ascending: false })
        ]);

        const total = attendance?.length || 0;
        const presentCount = attendance?.filter(a => a.present).length || 0;
        const percentage = total === 0 ? 0 : Math.round((presentCount / total) * 100);

        setData({
          loading: false,
          student,
          attendance: attendance || [],
          percentage,
          presentCount,
          total
        });
      } catch (e) {
        setData(d => ({ ...d, loading: false }));
      }
    }
    fetchData();
  }, [user]);

  if (data.loading) {
    return <div className="p-8 text-secondary">Loading...</div>;
  }

  if (!data.student) return <div className="p-8 text-danger-fg">Student profile not found.</div>;

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-display-lg text-primary font-display font-medium tracking-tight">{data.student.name}</h1>
          <p className="text-body-sm text-tertiary mt-2 uppercase tracking-widest">{data.student.usn} • {data.student.branch_code} • {data.student.batch}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 bg-surface-inset border-subtle">
          <CardContent className="pt-8 flex flex-col items-center justify-center h-full text-center min-h-[300px]">
             <h2 className={`text-[80px] font-display font-medium leading-none ${data.percentage >= 75 ? 'text-success-fg' : data.percentage >= 60 ? 'text-warning-fg' : 'text-danger-fg'}`}>
               {data.percentage}%
             </h2>
             <p className="text-body-lg text-primary mt-4 tracking-tight">Overall Attendance</p>
             <p className="text-body-sm text-secondary mt-1">{data.presentCount} of {data.total} sessions attended</p>
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2">
          <div className="p-4 border-b border-subtle bg-surface-inset">
            <h3 className="text-body font-medium text-secondary">Attendance Heatmap</h3>
          </div>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-2">
              {[...(data.attendance)].reverse().map(record => (
                <div 
                  key={record.id} 
                  title={`${format(new Date(record.sessions.date), 'MMM d, yyyy')} - ${record.sessions.topic} (${record.present ? 'Present' : 'Absent'})`}
                  className={`w-8 h-8 rounded-sm transition-all hover:scale-110 ${record.present ? 'bg-success-border border border-success-fg/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-surface-raised border border-subtle'}`}
                />
              ))}
              {data.attendance.length === 0 && (
                 <p className="text-body-sm text-tertiary">No sessions tracked yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-subtle bg-surface-inset flex justify-between items-center">
          <h3 className="text-body font-medium text-secondary">Session Log</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-sm">
            <thead>
              <tr className="border-b border-subtle bg-canvas">
                <th className="px-6 py-4 text-label text-tertiary font-medium">DATE</th>
                <th className="px-6 py-4 text-label text-tertiary font-medium">TOPIC</th>
                <th className="px-6 py-4 text-label text-tertiary font-medium">DURATION</th>
                <th className="px-6 py-4 text-label text-tertiary font-medium">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {data.attendance.length === 0 ? (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-tertiary">No records found.</td></tr>
              ) : (
                data.attendance.map(record => (
                  <tr key={record.id} className="border-b border-subtle hover:bg-surface-raised transition-colors">
                    <td className="px-6 py-4 text-secondary whitespace-nowrap">{format(new Date(record.sessions.date), 'MMM d, yyyy')}</td>
                    <td className="px-6 py-4 text-primary font-medium">{record.sessions.topic}</td>
                    <td className="px-6 py-4 text-secondary">{record.sessions.duration_hours}h</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${record.present ? 'bg-success-bg text-success-fg border border-success-border' : 'bg-danger-bg text-danger-fg border border-danger-border'}`}>
                        {record.present ? 'Present' : 'Absent'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
