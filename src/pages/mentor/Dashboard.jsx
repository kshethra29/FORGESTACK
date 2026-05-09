import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { Users, Calendar as CalendarIcon, Activity, CheckCircle, Clock, BarChart3, AlertCircle, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // Ticker State
  const [stats, setStats] = useState({ totalSessions: 0, activeStudents: 0, lastSessionDate: null, loading: true });
  const [overallAttendancePct, setOverallAttendancePct] = useState('0%');
  
  // Today's Session State
  const [todaySession, setTodaySession] = useState({ session: null, loading: true });

  useEffect(() => {
    async function fetchStats() {
      try {
        const [
          { count: studentCount }, 
          { count: sessionCount }, 
          { data: lastSessions },
          { count: totalAtt }, 
          { count: presentAtt }
        ] = await Promise.all([
          supabase.from('students').select('*', { count: 'exact', head: true }).eq('is_active', true),
          supabase.from('sessions').select('*', { count: 'exact', head: true }),
          supabase.from('sessions').select('date').order('date', { ascending: false }).limit(1),
          supabase.from('attendance').select('*', { count: 'exact', head: true }),
          supabase.from('attendance').select('*', { count: 'exact', head: true }).eq('present', true)
        ]);
        
        setStats({
          totalSessions: sessionCount || 0,
          activeStudents: studentCount || 0,
          lastSessionDate: lastSessions?.[0]?.date || null,
          loading: false
        });

        if (totalAtt && totalAtt > 0 && presentAtt != null) {
          setOverallAttendancePct(Math.round((presentAtt / totalAtt) * 100) + '%');
        }
      } catch (e) {
        console.error(e);
        setStats(s => ({ ...s, loading: false }));
      }
    }
    
    async function fetchTodaySession() {
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        const { data } = await supabase
          .from('sessions')
          .select('*')
          .eq('date', today)
          .order('created_at', { ascending: false })
          .limit(1);
        setTodaySession({ session: data?.[0] || null, loading: false });
      } catch (e) {
        setTodaySession({ session: null, loading: false });
      }
    }

    fetchStats();
    fetchTodaySession();
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-[1200px] mx-auto pb-12">
      {/* Hero Section */}
      <div>
        <h1 className="text-display-lg text-primary font-display font-medium tracking-tight">
          Welcome Back, {user?.display_name?.split(' ')[0]}
        </h1>
        <p className="text-body-lg text-secondary mt-2">Here is what is happening today at The Forge.</p>
      </div>

      {/* Ticker Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <TickerBox icon={CalendarIcon} label="Total Sessions" value={stats.loading ? '--' : stats.totalSessions} />
        <TickerBox icon={Activity} label="Overall Attendance" value={overallAttendancePct} />
        <TickerBox icon={Users} label="Active Students" value={stats.loading ? '--' : stats.activeStudents} />
        <TickerBox icon={Clock} label="Last Session" value={stats.lastSessionDate ? format(new Date(stats.lastSessionDate), 'MMM d, yyyy') : '--'} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Today's Session */}
        <Card 
          className={`h-full flex flex-col transition-all duration-300 ${todaySession.session ? 'hover:shadow-glow-sm hover:border-accent-glow/30 cursor-pointer active:scale-[0.99]' : ''}`}
          onClick={() => todaySession.session && navigate('/attendance')}
        >
          <CardHeader className="pb-3 border-b border-subtle bg-surface-inset rounded-t-xl shrink-0">
            <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" /> Today's Session
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 flex-1 flex flex-col justify-center">
            {todaySession.loading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-surface rounded w-1/3"></div>
                <div className="h-6 bg-surface rounded w-2/3"></div>
              </div>
            ) : todaySession.session ? (
              <div className="group">
                <p className="text-h3 text-primary tracking-tight mb-2 group-hover:text-accent-glow transition-colors">{todaySession.session.topic}</p>
                <div className="flex gap-2">
                  <span className="pill pill-outline">{todaySession.session.session_type?.toUpperCase() || 'SESSION'}</span>
                  <span className="pill pill-default">{todaySession.session.duration_hours} HRS</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-secondary mb-4">No session scheduled for today.</p>
                <Button className="btn-primary" onClick={(e) => { e.stopPropagation(); navigate('/attendance'); }}>Create Session</Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card 2: Today's Attendance */}
        <div 
          className="h-full cursor-pointer transition-all duration-300 hover:shadow-glow-sm hover:border-accent-glow/30 active:scale-[0.99]"
          onClick={() => navigate('/attendance')}
        >
          <CardTodayAttendance sessionId={todaySession.session?.id} sessionLoading={todaySession.loading} />
        </div>
        
        {/* Card 3: Program Overview */}
        <div 
          className="h-full cursor-pointer transition-all duration-300 hover:shadow-glow-sm hover:border-accent-glow/30 active:scale-[0.99]"
          onClick={() => navigate('/history')}
        >
          <CardProgramOverview />
        </div>

        {/* Card 4: Recent Activity */}
        <div className="h-full">
          <CardRecentActivity />
        </div>
      </div>
    </div>
  );
}

function TickerBox({ icon: Icon, label, value }) {
  return (
    <div className="p-5 rounded-2xl bg-surface-inset border border-subtle flex items-center gap-4 transition-all hover:bg-surface-raised">
      <div className="w-12 h-12 rounded-full bg-surface shadow-inset flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-accent-glow" />
      </div>
      <div>
        <p className="text-caption text-secondary uppercase tracking-tight">{label}</p>
        <p className="text-h3 text-primary mt-1">{value}</p>
      </div>
    </div>
  );
}

function CardTodayAttendance({ sessionId, sessionLoading }) {
  const [data, setData] = useState({ loading: true, marked: false, total: 0, present: 0, absentStudents: [] });

  useEffect(() => {
    async function fetchData() {
      if (sessionLoading) return;
      if (!sessionId) {
        setData({ loading: false, marked: false, total: 0, present: 0, absentStudents: [] });
        return;
      }
      try {
        const { data: attData } = await supabase
          .from('attendance')
          .select('present, student_id, students(name, usn)')
          .eq('session_id', sessionId);
          
        if (!attData || attData.length === 0) {
          setData({ loading: false, marked: false, total: 0, present: 0, absentStudents: [] });
          return;
        }

        const total = attData.length;
        const present = attData.filter(a => a.present).length;
        const absentStudents = attData.filter(a => !a.present).map(a => a.students);

        setData({ loading: false, marked: true, total, present, absentStudents });
      } catch (e) {
        setData(d => ({ ...d, loading: false }));
      }
    }
    fetchData();
  }, [sessionId, sessionLoading]);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 border-b border-subtle bg-surface-inset rounded-t-xl shrink-0">
        <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
          <CheckCircle className="w-4 h-4" /> Today's Attendance
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6 flex-1 flex flex-col justify-center">
        {data.loading || sessionLoading ? (
           <div className="animate-pulse space-y-3">
             <div className="h-4 bg-surface rounded w-full"></div>
             <div className="h-4 bg-surface rounded w-2/3"></div>
           </div>
        ) : !data.marked ? (
          <div className="text-center py-6">
            <p className="text-secondary mb-4">You haven't marked attendance yet.</p>
            <Button className="btn-secondary" onClick={() => window.location.href = '/attendance'}>Mark Now</Button>
          </div>
        ) : (
          <div className="w-full">
            <div className="flex justify-between items-end mb-2">
              <span className="text-h2 text-primary leading-none">{data.present}<span className="text-body text-tertiary">/{data.total}</span></span>
              <span className="text-label text-success-fg">PRESENT</span>
            </div>
            <div className="w-full h-2 bg-surface rounded-full overflow-hidden mb-6">
              <div className="h-full bg-success-border transition-all" style={{ width: `${(data.present / data.total) * 100}%` }}></div>
            </div>
            
            {data.absentStudents.length > 0 ? (
              <div>
                <p className="text-label text-tertiary mb-3">ABSENT STUDENTS</p>
                <div className="space-y-2">
                  {data.absentStudents.slice(0, 5).map(s => (
                    <div key={s.usn} className="flex justify-between items-center bg-surface-inset p-2 rounded-md">
                      <span className="text-body-sm text-secondary">{s.name}</span>
                      <span className="text-caption text-tertiary">{s.usn}</span>
                    </div>
                  ))}
                  {data.absentStudents.length > 5 && (
                    <p className="text-caption text-tertiary mt-2">+ {data.absentStudents.length - 5} more</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-body-sm text-success-fg flex items-center gap-2"><CheckCircle className="w-4 h-4"/> 100% Attendance today!</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CardProgramOverview() {
  const [data, setData] = useState({ loading: true, totalSessions: 0, highest: [], lowest: [] });

  useEffect(() => {
    async function fetchData() {
      try {
        const { count: sessionCount } = await supabase.from('sessions').select('*', { count: 'exact', head: true });
        
        // Complex aggregation: we'll fetch all students and all attendance, compute per student.
        // In a real huge app, we'd use a postgres view or RPC. Here it's fine.
        const [ { data: students }, { data: attendance } ] = await Promise.all([
          supabase.from('students').select('id, name').eq('is_active', true),
          supabase.from('attendance').select('student_id, present')
        ]);
        
        if (!students || !attendance) {
          setData(d => ({ ...d, loading: false }));
          return;
        }

        const stats = students.map(s => {
          const sAtt = attendance.filter(a => a.student_id === s.id);
          const total = sAtt.length;
          const present = sAtt.filter(a => a.present).length;
          const pct = total === 0 ? 0 : (present / total) * 100;
          return { name: s.name, pct, total };
        }).filter(s => s.total > 0).sort((a, b) => b.pct - a.pct);
        
        setData({
          loading: false,
          totalSessions: sessionCount || 0,
          highest: stats.slice(0, 3),
          lowest: stats.slice().reverse().slice(0, 3)
        });
      } catch (e) {
        setData(d => ({ ...d, loading: false }));
      }
    }
    fetchData();
  }, []);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 border-b border-subtle bg-surface-inset rounded-t-xl shrink-0">
        <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
          <BarChart3 className="w-4 h-4" /> Program Overview
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6 flex-1 flex flex-col">
        {data.loading ? (
          <div className="animate-pulse space-y-4">
             <div className="h-10 bg-surface rounded w-full"></div>
             <div className="h-20 bg-surface rounded w-full"></div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <p className="text-label text-tertiary mb-1">TOTAL SESSIONS HELD</p>
              <p className="text-h2 text-primary">{data.totalSessions}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-label text-success-fg mb-2">HIGHEST ATTENDANCE</p>
                <div className="space-y-2">
                  {data.highest.map((s, i) => (
                    <div key={i} className="flex justify-between items-center text-body-sm">
                      <span className="text-secondary truncate pr-2">{s.name}</span>
                      <span className="text-primary font-medium">{Math.round(s.pct)}%</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-label text-danger-fg mb-2">LOWEST ATTENDANCE</p>
                <div className="space-y-2">
                  {data.lowest.map((s, i) => (
                    <div key={i} className="flex justify-between items-center text-body-sm">
                      <span className="text-secondary truncate pr-2">{s.name}</span>
                      <span className="text-danger-fg font-medium">{Math.round(s.pct)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CardRecentActivity() {
  const navigate = useNavigate();
  const [data, setData] = useState({ loading: true, activities: [] });

  useEffect(() => {
    async function fetchData() {
      try {
        const [{ data: attData }, { data: impData }] = await Promise.all([
          supabase.from('attendance')
            .select('marked_at, marked_by, sessions!inner(topic)')
            .order('marked_at', { ascending: false })
            .limit(20),
          supabase.from('import_log')
            .select('uploaded_at, uploaded_by, filename')
            .order('uploaded_at', { ascending: false })
            .limit(5)
        ]);

        // Dedupe attendance by session topic and marked_at proximity (rough dedupe for batch saves)
        const uniqueAtt = [];
        const seenTokens = new Set();
        (attData || []).forEach(a => {
           // We just want one log entry per batch marked
           const token = a.sessions.topic + '_' + a.marked_by;
           if (!seenTokens.has(token)) {
             seenTokens.add(token);
             uniqueAtt.push({
               type: 'attendance',
               timestamp: a.marked_at,
               desc: `Attendance marked for ${a.sessions.topic} by ${a.marked_by}`
             });
           }
        });

        const imports = (impData || []).map(i => ({
          type: 'import',
          timestamp: i.uploaded_at,
          desc: `CSV Import: ${i.filename} by ${i.uploaded_by}`
        }));

        const combined = [...uniqueAtt, ...imports]
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
          .slice(0, 5);

        setData({ loading: false, activities: combined });
      } catch (e) {
        setData(d => ({ ...d, loading: false }));
      }
    }
    fetchData();
  }, []);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 border-b border-subtle bg-surface-inset rounded-t-xl shrink-0">
        <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
          <Activity className="w-4 h-4" /> Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 flex-1 flex flex-col">
        {data.loading ? (
          <div className="pt-6 animate-pulse space-y-4">
             <div className="h-8 bg-surface rounded w-full"></div>
             <div className="h-8 bg-surface rounded w-full"></div>
          </div>
        ) : data.activities.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-6 text-tertiary">
            No recent activity.
          </div>
        ) : (
          <div className="pt-4 space-y-0">
            {data.activities.map((act, i) => (
              <div 
                key={i} 
                className="flex gap-4 py-3 border-b border-subtle last:border-0 relative before:absolute before:left-[11px] before:top-8 before:bottom-0 before:w-px before:bg-subtle last:before:hidden cursor-pointer group hover:bg-surface-raised transition-colors"
                onClick={() => {
                  if (act.type === 'attendance') navigate('/attendance');
                  if (act.type === 'import') navigate('/upload');
                }}
              >
                <div className="mt-1 w-6 h-6 rounded-full bg-surface-inset border border-subtle flex items-center justify-center z-10 shrink-0 group-hover:border-accent-glow transition-colors">
                  <div className="w-2 h-2 rounded-full bg-accent-glow group-hover:shadow-glow-sm transition-all"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-body-sm text-secondary leading-snug group-hover:text-primary transition-colors line-clamp-2">{act.desc}</p>
                  <p className="text-caption text-tertiary mt-1">{format(new Date(act.timestamp), 'MMM d, h:mm a')}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-tertiary group-hover:text-accent-glow self-center opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
