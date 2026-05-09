import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { BookOpen, Video, Link as LinkIcon, FileText, Search } from 'lucide-react';

export default function MyMaterials() {
  const [sessions, setSessions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [filterMonth, setFilterMonth] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    // Read-only access to all sessions and materials via RLS
    const [sessRes, matRes] = await Promise.all([
      supabase.from('sessions').select('*').order('date', { ascending: false }),
      supabase.from('materials').select('*')
    ]);
    if (sessRes.data) setSessions(sessRes.data);
    if (matRes.data) setMaterials(matRes.data);
  };

  const filteredSessions = sessions.filter(s => {
    const monthMatch = filterMonth ? s.month_number.toString() === filterMonth : true;
    const searchMatch = search ? s.topic.toLowerCase().includes(search.toLowerCase()) : true;
    return monthMatch && searchMatch;
  });

  const getIcon = (type) => {
    switch (type) {
      case 'slides': return <BookOpen className="w-4 h-4 text-accent-glow" />;
      case 'recording': return <Video className="w-4 h-4 text-success-fg" />;
      case 'document': return <FileText className="w-4 h-4 text-warning-fg" />;
      default: return <LinkIcon className="w-4 h-4 text-secondary" />;
    }
  };

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-display-md text-primary font-display font-medium tracking-tight">Material Library</h1>
        <p className="text-body-lg text-secondary mt-1">Access all class recordings, slides, and resources.</p>
      </div>

      <div className="flex gap-4 p-4 rounded-xl border border-subtle bg-surface-inset">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-tertiary" />
          <input 
            type="text" 
            placeholder="Search topics..." 
            className="input w-full pl-9 bg-canvas"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select 
          className="input bg-canvas w-[140px]"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
        >
          <option value="">All Months</option>
          <option value="4">Month 4</option>
          <option value="5">Month 5</option>
          <option value="6">Month 6</option>
          <option value="7">Month 7</option>
          <option value="8">Month 8</option>
          <option value="9">Month 9</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSessions.map(session => {
          const sessionMaterials = materials.filter(m => m.session_id === session.id);
          if (sessionMaterials.length === 0) return null;
          
          return (
            <div key={session.id} className="card p-6 flex flex-col transition-all hover:border-border-hover">
              <p className="text-label text-tertiary mb-1">{format(new Date(session.date), 'MMMM d, yyyy')}</p>
              <h3 className="text-h3 text-primary mb-4 leading-tight">{session.topic}</h3>
              
              <div className="mt-auto space-y-3 pt-4 border-t border-subtle">
                {sessionMaterials.map(mat => (
                  <a 
                    key={mat.id} 
                    href={mat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg bg-surface hover:bg-surface-raised border border-transparent hover:border-subtle transition-colors group"
                  >
                    {getIcon(mat.type)}
                    <span className="text-body-sm text-secondary group-hover:text-primary transition-colors flex-1 truncate">
                      {mat.title}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          );
        })}
        {filteredSessions.length === 0 && (
          <div className="col-span-full py-16 text-center text-tertiary text-body">
            No materials found matching your filters.
          </div>
        )}
      </div>
    </div>
  );
}
