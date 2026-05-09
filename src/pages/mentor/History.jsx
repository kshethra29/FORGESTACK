import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, User, BarChart, History as HistoryIcon, TrendingUp } from 'lucide-react';

export default function History() {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsn, setSelectedUsn] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    const { data } = await supabase.from('students').select('*').eq('is_active', true).order('name');
    setStudents(data || []);
  };

  useEffect(() => {
    if (selectedUsn) fetchHistory();
    else setHistoryData(null);
  }, [selectedUsn]);

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.usn.toLowerCase().includes(searchTerm.toLowerCase())
  );

  async function fetchHistory() {
    setLoading(true);
    const student = students.find(s => s.usn === selectedUsn);
    if (!student) return;

    try {
      const { data: attendance } = await supabase
        .from('attendance')
        .select('*, sessions(*)')
        .eq('student_id', student.id)
        .order('sessions(date)', { ascending: false });

      const total = attendance?.length || 0;
      const presentCount = attendance?.filter(a => a.present).length || 0;
      const percentage = total === 0 ? 0 : Math.round((presentCount / total) * 100);

      // Streaks
      let tempStreak = 0;
      let maxStreak = 0;
      const chron = [...(attendance || [])].reverse();
      chron.forEach(a => {
        if (a.present) {
          tempStreak++;
          if (tempStreak > maxStreak) maxStreak = tempStreak;
        } else {
          tempStreak = 0;
        }
      });

      setHistoryData({ 
        student, 
        attendance: attendance || [], 
        percentage, 
        total, 
        presentCount, 
        currentStreak: tempStreak, 
        maxStreak 
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-display-md text-primary font-display font-medium tracking-tight">Student History</h1>
        <p className="text-body-lg text-secondary mt-1">Review long-term performance and attendance streaks.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar: Student Selector */}
        <div className="lg:col-span-1 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-tertiary" />
            <input 
              type="text" 
              placeholder="Search USN or Name..." 
              className="input w-full input-search bg-surface-inset"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="bg-surface-raised/30 border border-subtle rounded-xl overflow-hidden max-h-[600px] overflow-y-auto custom-scrollbar">
            {filteredStudents.map(s => (
              <button
                key={s.usn}
                onClick={() => setSelectedUsn(s.usn)}
                className={`w-full text-left p-4 transition-all border-b border-subtle last:border-0 hover:bg-surface-raised flex items-center gap-3 ${selectedUsn === s.usn ? 'bg-accent-glow/10 border-l-4 border-l-accent-glow' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${selectedUsn === s.usn ? 'bg-accent-glow text-void' : 'bg-surface-inset text-tertiary'}`}>
                  {s.name.charAt(0)}
                </div>
                <div className="truncate">
                  <p className={`text-body-sm font-medium truncate ${selectedUsn === s.usn ? 'text-primary' : 'text-secondary'}`}>{s.name}</p>
                  <p className="text-[10px] text-tertiary font-mono">{s.usn}</p>
                </div>
              </button>
            ))}
            {filteredStudents.length === 0 && (
              <div className="p-8 text-center text-tertiary text-caption italic">No students found</div>
            )}
          </div>
        </div>

        {/* Main Content: History Display */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="h-full flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent-glow"></div>
            </div>
          ) : historyData ? (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Stats Card */}
                <Card className="md:col-span-1 bg-surface-inset/50">
                  <CardContent className="pt-8 flex flex-col items-center text-center">
                    <div className="relative flex items-center justify-center mb-6">
                      <svg className="w-40 h-40 transform -rotate-90">
                        <circle cx="80" cy="80" r="72" className="stroke-surface-raised" strokeWidth="12" fill="none" />
                        <circle 
                          cx="80" cy="80" r="72" 
                          className={`transition-all duration-1000 ease-out ${historyData.percentage >= 75 ? 'stroke-success-fg' : historyData.percentage >= 60 ? 'stroke-warning-fg' : 'stroke-danger-fg'}`}
                          strokeWidth="12" fill="none" 
                          strokeDasharray={2 * Math.PI * 72} 
                          strokeDashoffset={2 * Math.PI * 72 * (1 - historyData.percentage / 100)} 
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-display-sm text-primary leading-none">{historyData.percentage}%</span>
                        <span className="text-[10px] text-tertiary uppercase mt-1 font-bold tracking-widest">Attendance</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 w-full pt-6 border-t border-subtle">
                      <div className="text-left">
                        <p className="text-[10px] text-tertiary uppercase font-bold flex items-center gap-1 mb-1"><TrendingUp className="w-3 h-3 text-accent-glow" /> Current</p>
                        <p className="text-h3 text-primary">{historyData.currentStreak} <span className="text-caption text-tertiary">strk</span></p>
                      </div>
                      <div className="text-left">
                        <p className="text-[10px] text-tertiary uppercase font-bold flex items-center gap-1 mb-1"><BarChart className="w-3 h-3 text-success-fg" /> Max</p>
                        <p className="text-h3 text-primary">{historyData.maxStreak} <span className="text-caption text-tertiary">strk</span></p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="md:col-span-2 space-y-6">
                  {/* Student Details */}
                  <div className="p-6 rounded-xl bg-surface-raised/30 border border-subtle flex items-center gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-accent-glow flex items-center justify-center text-void text-h2 font-display">
                      {historyData.student.name.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-h3 text-primary tracking-tight">{historyData.student.name}</h2>
                      <p className="text-body-sm text-secondary">{historyData.student.usn} • <span className="text-accent-glow font-medium">{historyData.student.branch_code} Branch</span></p>
                      <div className="flex gap-2 mt-2">
                        <span className="pill pill-outline py-0.5 text-[10px]">{historyData.student.batch} Batch</span>
                        <span className={`pill py-0.5 text-[10px] ${historyData.student.is_active ? 'bg-success-bg text-success-fg' : 'bg-surface-inset text-tertiary'}`}>
                          {historyData.student.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Heatmap Card */}
                  <Card>
                    <CardHeader className="bg-surface-inset border-b border-subtle py-3">
                      <CardTitle className="text-caption font-bold text-tertiary uppercase flex items-center gap-2">
                        <BarChart className="w-3 h-3" /> Attendance Heatmap
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="flex flex-wrap gap-2">
                        {[...(historyData.attendance || [])].reverse().map(record => (
                          <div 
                            key={record.id} 
                            title={`${format(new Date(record.sessions.date), 'MMM d, yyyy')} - ${record.sessions.topic} (${record.present ? 'Present' : 'Absent'})`}
                            className={`w-6 h-6 rounded-sm transition-transform hover:scale-125 cursor-pointer ${record.present ? 'bg-accent-glow shadow-[0_0_8px_rgba(var(--accent-glow-rgb),0.4)]' : 'bg-surface-inset border border-subtle'}`}
                          />
                        ))}
                      </div>
                      <div className="mt-4 flex gap-4 text-[10px] text-tertiary uppercase font-bold">
                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-accent-glow rounded-sm"></div> Present</div>
                        <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-surface-inset border border-subtle rounded-sm"></div> Absent</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Sessions Table */}
              <Card className="overflow-hidden">
                <CardHeader className="bg-surface-inset border-b border-subtle flex flex-row justify-between items-center py-3">
                  <CardTitle className="text-caption font-bold text-tertiary uppercase flex items-center gap-2">
                    <HistoryIcon className="w-3 h-3" /> Detailed Session Log
                  </CardTitle>
                  <span className="text-caption text-secondary font-medium">{historyData.presentCount} / {historyData.total} sessions attended</span>
                </CardHeader>
                <div className="overflow-auto max-h-[400px] custom-scrollbar">
                  <table className="w-full text-left text-body-sm">
                    <thead>
                      <tr className="border-b border-subtle bg-canvas/50 sticky top-0 z-10">
                        <th className="px-6 py-3 text-label text-tertiary font-bold uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-label text-tertiary font-bold uppercase tracking-wider">Topic</th>
                        <th className="px-6 py-3 text-label text-tertiary font-bold uppercase tracking-wider text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle">
                      {historyData.attendance.map(record => (
                        <tr key={record.id} className="hover:bg-surface-raised/50 transition-colors">
                          <td className="px-6 py-4 text-secondary font-mono">{format(new Date(record.sessions.date), 'MMM d, yyyy')}</td>
                          <td className="px-6 py-4">
                            <p className="text-primary font-medium">{record.sessions.topic}</p>
                            <p className="text-[10px] text-tertiary">{record.sessions.duration_hours}h Session • Marked by {record.marked_by}</p>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold tracking-tight uppercase border ${
                              record.present ? 'bg-success-bg text-success-fg border-success-border/50' : 'bg-danger-bg text-danger-fg border-danger-border/50'
                            }`}>
                              {record.present ? 'Present' : 'Absent'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center py-20 text-center space-y-4 bg-surface-inset/20 rounded-2xl border border-dashed border-subtle">
              <div className="w-16 h-16 bg-surface-inset rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-tertiary" />
              </div>
              <div>
                <h3 className="text-h3 text-secondary">No Student Selected</h3>
                <p className="text-body-sm text-tertiary">Select a student from the left panel to view their records.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
