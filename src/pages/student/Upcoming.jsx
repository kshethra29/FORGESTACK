import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { format, isAfter, isBefore, isToday, startOfToday } from 'date-fns';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function Upcoming() {
  const [data, setData] = useState({ loading: true, nextSession: null, upcoming: [], past: [] });

  useEffect(() => {
    async function fetchSessions() {
      try {
        const { data: sessions } = await supabase.from('sessions').select('*').order('date', { ascending: true });
        
        if (!sessions) {
          setData({ loading: false, nextSession: null, upcoming: [], past: [] });
          return;
        }

        const today = startOfToday();
        
        // Past sessions (reverse to get most recent first)
        const past = sessions.filter(s => isBefore(new Date(s.date), today)).reverse().slice(0, 3);
        
        // Future sessions (including today if it's considered future/current)
        // Let's treat today or later as upcoming
        const future = sessions.filter(s => !isBefore(new Date(s.date), today));
        
        const nextSession = future.length > 0 ? future[0] : null;
        const upcomingList = future.length > 1 ? future.slice(1, 6) : [];

        setData({ loading: false, nextSession, upcoming: upcomingList, past });
      } catch (e) {
        setData(d => ({ ...d, loading: false }));
      }
    }
    fetchSessions();
  }, []);

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-display-md text-primary font-display font-medium tracking-tight">Schedule</h1>
        <p className="text-body-lg text-secondary mt-1">Stay updated on your upcoming bootcamp sessions.</p>
      </div>

      {data.loading ? (
        <div className="animate-pulse space-y-6">
           <div className="h-40 bg-surface rounded-xl w-full"></div>
           <div className="h-64 bg-surface rounded-xl w-full"></div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Next Session Hero */}
          <section>
            <h2 className="text-label text-tertiary mb-3">NEXT SESSION</h2>
            {data.nextSession ? (
              <Card className="bg-surface-inset border-accent-glow/30 shadow-[0_0_15px_rgba(100,255,218,0.05)] relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-accent-glow group-hover:shadow-[0_0_10px_rgba(100,255,218,0.5)] transition-shadow"></div>
                <CardContent className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="pill pill-default text-accent-glow border-accent-glow/30 bg-accent-glow/5">
                        {isToday(new Date(data.nextSession.date)) ? 'TODAY' : format(new Date(data.nextSession.date), 'MMM d, yyyy')}
                      </span>
                      <span className="flex items-center gap-1 text-caption text-tertiary">
                        <Clock className="w-3 h-3" /> {data.nextSession.duration_hours}H
                      </span>
                    </div>
                    <h3 className="text-display-sm text-primary tracking-tight">{data.nextSession.topic}</h3>
                  </div>
                  <div className="shrink-0 flex items-center justify-center w-16 h-16 rounded-full bg-surface-raised border border-subtle">
                    <CalendarIcon className="w-6 h-6 text-accent-glow" />
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="p-8 rounded-xl border border-dashed border-subtle bg-transparent text-center text-secondary">
                No upcoming sessions scheduled at the moment.
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Upcoming List */}
            <section>
              <h2 className="text-label text-tertiary mb-3">UPCOMING</h2>
              <div className="space-y-3">
                {data.upcoming.length > 0 ? (
                  data.upcoming.map(s => (
                    <Card key={s.id} className="transition-colors hover:bg-surface-raised">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div>
                          <p className="text-body-sm text-primary font-medium">{s.topic}</p>
                          <p className="text-caption text-secondary mt-1">{format(new Date(s.date), 'MMM d, yyyy')}</p>
                        </div>
                        <span className="pill pill-outline">{s.duration_hours}H</span>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <p className="text-body-sm text-tertiary p-4 rounded-lg bg-surface">No further sessions mapped.</p>
                )}
              </div>
            </section>

            {/* Past List */}
            <section>
              <h2 className="text-label text-tertiary mb-3">RECENTLY COMPLETED</h2>
              <div className="space-y-3">
                {data.past.length > 0 ? (
                  data.past.map(s => (
                    <Card key={s.id} className="bg-surface opacity-80 border-transparent">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div>
                          <p className="text-body-sm text-secondary font-medium">{s.topic}</p>
                          <p className="text-caption text-tertiary mt-1">{format(new Date(s.date), 'MMM d, yyyy')}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <p className="text-body-sm text-tertiary p-4 rounded-lg bg-surface">No past sessions found.</p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
