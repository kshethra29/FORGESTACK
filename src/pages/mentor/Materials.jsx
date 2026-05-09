import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { BookOpen, Video, Link as LinkIcon, FileText, Search, Plus, X, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Materials() {
  const [sessions, setSessions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [filterMonth, setFilterMonth] = useState('');
  const [search, setSearch] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ session_id: '', title: '', type: 'link', url: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    const [sessRes, matRes] = await Promise.all([
      supabase.from('sessions').select('*').order('date', { ascending: false }),
      supabase.from('materials').select('*')
    ]);
    if (sessRes.data) setSessions(sessRes.data);
    if (matRes.data) setMaterials(matRes.data);
  };

  const availableMonths = [...new Set(sessions.map(s => format(new Date(s.date), 'MMMM yyyy')))];

  const filteredSessions = sessions.filter(s => {
    const monthMatch = filterMonth ? format(new Date(s.date), 'MMMM yyyy') === filterMonth : true;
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

  const normalizeUrl = (url) => {
    if (!url) return '';
    if (!/^https?:\/\//i.test(url)) {
      return `https://${url}`;
    }
    return url;
  };

  const isValidUrl = (string) => {
    try {
      new URL(normalizeUrl(string));
      return true;
    } catch (_) {
      return false;
    }
  };

  const handleOpenLink = (url) => {
    const normalized = normalizeUrl(url);
    window.open(normalized, '_blank', 'noopener,noreferrer');
  };

  const handleAddMaterial = async () => {
    setModalError('');
    if (!formData.session_id || !formData.title || !formData.url) {
      setModalError('Please fill in all required fields.');
      return;
    }
    if (!isValidUrl(formData.url)) {
      setModalError('Please enter a valid URL.');
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedUrl = normalizeUrl(formData.url);
      const { data, error } = await supabase.from('materials').insert([
        {
          session_id: parseInt(formData.session_id),
          title: formData.title,
          type: formData.type,
          url: normalizedUrl,
          description: formData.description
        }
      ]).select();

      if (error) throw error;

      if (data && data.length > 0) {
        setMaterials(prev => [...prev, data[0]]);
      } else {
        await fetchMaterials();
      }

      setShowModal(false);
      setFormData({ session_id: '', title: '', type: 'link', url: '', description: '' });
    } catch (e) {
      setModalError(e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openAddModal = (sessionId = '') => {
    setFormData({ ...formData, session_id: sessionId });
    setShowModal(true);
  };

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto animate-in fade-in duration-500 pb-12 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md text-primary font-display font-medium tracking-tight">Material Library</h1>
          <p className="text-body-lg text-secondary mt-1">Browse, search, and attach assets to sessions.</p>
        </div>
        <Button className="btn-primary flex items-center gap-2" onClick={() => openAddModal()}>
          <Plus className="w-4 h-4" /> Add Material
        </Button>
      </div>

      <div className="flex gap-4 p-4 rounded-xl border border-subtle bg-surface-inset">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-tertiary" />
          <input 
            type="text" 
            placeholder="Search topics..." 
            className="input w-full input-search bg-canvas"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select 
          className="input bg-canvas w-[200px]"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
        >
          <option value="">All Periods</option>
          {availableMonths.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSessions.map(session => {
          const sessionMaterials = materials.filter(m => m.session_id === session.id);
          
          return (
            <div key={session.id} className="card p-6 flex flex-col transition-all hover:border-border-hover bg-surface-raised/20">
              <div className="flex justify-between items-start mb-1">
                <p className="text-label text-tertiary">{format(new Date(session.date), 'MMMM d, yyyy')}</p>
                <span className="text-[10px] bg-surface-inset px-2 py-0.5 rounded border border-subtle text-tertiary font-bold uppercase">M{session.month_number}</span>
              </div>
              <h3 className="text-h3 text-primary mb-4 leading-tight min-h-[3rem]">{session.topic}</h3>
              
              <div className="flex-1 space-y-2 mt-2">
                {sessionMaterials.length > 0 ? (
                  sessionMaterials.map(mat => (
                    <button 
                      key={mat.id} 
                      onClick={() => handleOpenLink(mat.url)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-surface hover:bg-surface-raised border border-transparent hover:border-subtle transition-all group text-left"
                    >
                      <div className="shrink-0">{getIcon(mat.type)}</div>
                      <span className="text-body-sm text-secondary group-hover:text-primary transition-colors flex-1 truncate">
                        {mat.title}
                      </span>
                      <ExternalLink className="w-3 h-3 text-tertiary opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))
                ) : (
                  <div className="py-4 border-2 border-dashed border-subtle rounded-lg text-center flex flex-col items-center justify-center gap-2">
                    <p className="text-caption text-tertiary">No materials attached</p>
                  </div>
                )}
              </div>

              <Button 
                variant="ghost" 
                className="mt-4 w-full border border-subtle text-caption hover:bg-accent-glow/10 hover:text-accent-glow hover:border-accent-glow/30 gap-2"
                onClick={() => openAddModal(session.id)}
              >
                <Plus className="w-3 h-3" /> Add Asset
              </Button>
            </div>
          );
        })}
        {filteredSessions.length === 0 && (
          <div className="col-span-full py-20 text-center bg-surface-inset/50 rounded-2xl border border-dashed border-subtle">
            <BookOpen className="w-12 h-12 text-tertiary mx-auto mb-4 opacity-20" />
            <p className="text-body text-tertiary">No sessions found matching your filters.</p>
            {(search || filterMonth) && (
              <button 
                onClick={() => { setSearch(''); setFilterMonth(''); }}
                className="mt-4 text-accent-glow text-caption font-bold hover:underline uppercase"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Add Material Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface border border-subtle rounded-xl w-full max-w-[500px] shadow-glow flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-subtle flex justify-between items-center shrink-0">
              <h2 className="text-h3 text-primary">Add Material</h2>
              <button onClick={() => setShowModal(false)} className="text-tertiary hover:text-primary transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {modalError && (
                <div className="p-3 rounded-md bg-danger-bg border border-danger-border text-danger-fg text-body-sm">
                  {modalError}
                </div>
              )}
              
              <div className="space-y-1">
                <label className="text-label text-secondary">SESSION *</label>
                <select 
                  className="input w-full"
                  value={formData.session_id}
                  onChange={e => setFormData({...formData, session_id: e.target.value})}
                >
                  <option value="">Select a session</option>
                  {sessions.map(s => (
                    <option key={s.id} value={s.id}>{format(new Date(s.date), 'MMM d')} - {s.topic}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-label text-secondary">TITLE *</label>
                <input 
                  type="text" 
                  className="input w-full" 
                  placeholder="e.g. Session Slides"
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-label text-secondary">TYPE</label>
                  <select 
                    className="input w-full"
                    value={formData.type}
                    onChange={e => setFormData({...formData, type: e.target.value})}
                  >
                    <option value="slides">Slides</option>
                    <option value="recording">Recording</option>
                    <option value="document">Document</option>
                    <option value="link">Link</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-label text-secondary">URL *</label>
                <input 
                  type="text" 
                  className="input w-full" 
                  placeholder="e.g. google.com or https://..."
                  value={formData.url}
                  onChange={e => setFormData({...formData, url: e.target.value})}
                />
                <p className="text-[10px] text-tertiary italic">Tip: We'll automatically add https:// if you forget it.</p>
              </div>
            </div>

            <div className="p-4 border-t border-subtle flex justify-end gap-3 bg-surface-inset shrink-0 rounded-b-xl">
              <Button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button className="btn-primary" onClick={handleAddMaterial} disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Material'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
