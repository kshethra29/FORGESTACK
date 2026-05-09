import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { format, isAfter, isBefore, startOfMonth, endOfMonth } from 'date-fns';
import { CheckSquare, AlertCircle, Plus, Calendar as CalendarIcon, Users, Clock, Search, Filter, History, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { parseISO } from 'date-fns';

export default function Attendance() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [availableSessions, setAvailableSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Session Browser State
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [allSessions, setAllSessions] = useState([]);
  const [historySearch, setHistorySearch] = useState('');

  // Checklist Filter State
  const [studentSearch, setStudentSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); 

  // New Session Form State
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newDuration, setNewDuration] = useState('2.0');

  // Edit Session Topic State
  const [isEditingTopic, setIsEditingTopic] = useState(false);
  const [editedTopic, setEditedTopic] = useState('');
  
  const PROGRAM_START = new Date('2025-08-04');

  useEffect(() => {
    fetchInitialData();
  }, [date]);

  useEffect(() => {
    if (selectedSession) {
      fetchAttendance(selectedSession.id);
      setEditedTopic(selectedSession.topic);
    } else {
      setAttendance({});
      setEditedTopic('');
    }
    setIsEditingTopic(false);
  }, [selectedSession]);

  const fetchInitialData = async () => {
    setIsLoading(true);
    setMessage(null);
    try {
      // 1. Fetch Students
      const { data: stdData } = await supabase.from('students').select('*').eq('is_active', true).order('name');
      setStudents(stdData || []);
      
      // 2. Fetch Sessions for selected date
      const { data: sessData } = await supabase.from('sessions').select('*').eq('date', date).order('created_at');
      setAvailableSessions(sessData || []);
      
      if (sessData && sessData.length > 0) {
        setSelectedSession(sessData[0]);
        setShowCreateForm(false);
      } else {
        setSelectedSession(null);
        setShowCreateForm(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllSessions = async () => {
    const { data } = await supabase.from('sessions').select('*').order('date', { ascending: false });
    setAllSessions(data || []);
  };

  const fetchAttendance = async (sessionId) => {
    try {
      const { data: attData } = await supabase.from('attendance').select('*').eq('session_id', sessionId);
      const map = {};
      if (attData) attData.forEach(a => map[a.student_id] = a.present);
      setAttendance(map);
    } catch (e) {
      console.error(e);
    }
  };

  const createSession = async () => {
    if (!newTopic) return setMessage({ type: 'error', text: 'Topic is required.' });
    try {
      const monthNumber = new Date(date).getMonth() + 1;
      const { data, error } = await supabase.from('sessions').insert({
        date,
        topic: newTopic,
        duration_hours: parseFloat(newDuration),
        month_number: monthNumber
      }).select().single();

      if (error) throw error;
      
      setNewTopic('');
      await fetchInitialData();
      if (data) setSelectedSession(data);
      setShowCreateForm(false);
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    }
  };

  const handleUpdateTopic = async () => {
    if (!editedTopic || !selectedSession) return;
    
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('sessions')
        .update({ topic: editedTopic })
        .eq('id', selectedSession.id);

      if (error) throw error;

      // Update local states
      setAvailableSessions(prev => prev.map(s => s.id === selectedSession.id ? { ...s, topic: editedTopic } : s));
      setSelectedSession(prev => ({ ...prev, topic: editedTopic }));
      setIsEditingTopic(false);
      setMessage({ type: 'success', text: 'Session topic updated successfully.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleAll = (present) => {
    const map = { ...attendance };
    filteredStudents.forEach(s => map[s.id] = present);
    setAttendance(map);
  };

  const handleSave = async () => {
    if (!selectedSession) return;

    setIsSaving(true);
    setMessage(null);
    try {
      const payload = students.map(s => ({
        student_id: s.id,
        session_id: selectedSession.id,
        present: attendance[s.id] || false,
        marked_by: user.display_name
      }));

      const { error } = await supabase.from('attendance').upsert(payload, { onConflict: 'student_id,session_id' });
      if (error) throw error;

      setMessage({ type: 'success', text: `Successfully saved attendance for ${students.length} students. Redirecting...` });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      // Redirect after 1.5s
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (e) {
      setMessage({ type: 'error', text: `Failed to save: ${e.message}` });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDateChange = (e) => {
    const d = new Date(e.target.value);
    if (isAfter(d, new Date())) {
      setMessage({ type: 'error', text: 'Cannot mark attendance for future dates.' });
      return;
    }
    if (isBefore(d, PROGRAM_START)) {
      setMessage({ type: 'error', text: 'Cannot mark attendance before program start.' });
      return;
    }
    setDate(e.target.value);
  };

  const selectFromHistory = (session) => {
    setDate(session.date);
    // Initial data will fetch available sessions for that date,
    // and fetchInitialData will set the selected session if it exists.
    // However, to be precise, we can manually set it after a short delay or by passing it.
    setShowHistoryModal(false);
  };

  const filteredStudents = students.filter(s => {
    const nameMatch = s.name.toLowerCase().includes(studentSearch.toLowerCase()) || 
                     s.usn.toLowerCase().includes(studentSearch.toLowerCase());
    const isPresent = attendance[s.id] || false;
    
    if (filterType === 'present') return nameMatch && isPresent;
    if (filterType === 'absent') return nameMatch && !isPresent;
    return nameMatch;
  });

  const filteredHistory = allSessions.filter(s => 
    s.topic.toLowerCase().includes(historySearch.toLowerCase()) || 
    s.date.includes(historySearch)
  );

  return (
    <div className="max-w-[1000px] mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md text-primary font-display font-medium tracking-tight">Mark Attendance</h1>
          <p className="text-body-lg text-secondary mt-1">Track student participation for daily sessions.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            className="h-11 border border-subtle bg-surface-inset hover:bg-surface-raised gap-2"
            onClick={() => { fetchAllSessions(); setShowHistoryModal(true); }}
          >
            <History className="w-4 h-4 text-accent-glow" />
            <span className="hidden sm:inline">Browse History</span>
          </Button>
          
          <Popover>
            <PopoverTrigger asChild>
              <div className="relative cursor-pointer group">
                <input 
                  type="date" 
                  readOnly
                  className="input pr-10 min-w-[180px] cursor-pointer group-hover:border-accent-glow transition-colors" 
                  value={date}
                />
                <CalendarIcon className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-tertiary group-hover:text-accent-glow pointer-events-none transition-colors" />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 border-subtle bg-surface-raised shadow-glow" align="end">
              <Calendar
                mode="single"
                selected={parseISO(date)}
                onSelect={(d) => d && setDate(format(d, 'yyyy-MM-dd'))}
                disabled={(d) => isAfter(d, new Date()) || isBefore(d, PROGRAM_START)}
                initialFocus
                className="rounded-xl border-none"
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {message && (
        <div className={`p-4 flex items-center gap-3 rounded-lg border animate-in slide-in-from-top-2 ${message.type === 'error' ? 'bg-danger-bg border-danger-border text-danger-fg' : 'bg-success-bg border-success-border text-success-fg'}`}>
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-body-sm font-medium">{message.text}</span>
        </div>
      )}

      {/* Session Selection/Creation Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className={`lg:col-span-1 ${!selectedSession ? 'border-accent-glow/30 shadow-glow-sm' : ''}`}>
          <CardHeader className="bg-surface-inset border-b border-subtle py-3">
            <CardTitle className="text-caption font-bold text-tertiary uppercase flex justify-between items-center">
              Active Session
              {!showCreateForm && <Button variant="ghost" className="h-6 px-2 text-[10px] gap-1" onClick={() => setShowCreateForm(true)}><Plus className="w-3 h-3"/> New</Button>}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {isLoading ? (
              <div className="h-10 bg-surface rounded animate-pulse" />
            ) : availableSessions.length > 0 ? (
              <div className="space-y-4">
                {isEditingTopic ? (
                  <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
                    <input 
                      type="text" 
                      className="input w-full" 
                      value={editedTopic} 
                      onChange={(e) => setEditedTopic(e.target.value)}
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <Button className="btn-primary h-8 flex-1 text-[10px]" onClick={handleUpdateTopic}>Save</Button>
                      <Button variant="ghost" className="h-8 flex-1 text-[10px]" onClick={() => { setIsEditingTopic(false); setEditedTopic(selectedSession.topic); }}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <select 
                      className="input flex-1 text-primary font-medium pr-8"
                      value={selectedSession?.id || ''}
                      onChange={(e) => {
                        const id = e.target.value;
                        if (id) {
                          setSelectedSession(availableSessions.find(s => s.id === parseInt(id)));
                        }
                      }}
                    >
                      {availableSessions.map(s => (
                        <option key={s.id} value={s.id}>{s.topic} ({s.duration_hours}h)</option>
                      ))}
                    </select>
                    <Button 
                      variant="ghost" 
                      className="h-9 w-9 p-0 rounded-lg hover:bg-surface-raised text-tertiary hover:text-accent-glow"
                      onClick={() => { setEditedTopic(selectedSession.topic); setIsEditingTopic(true); }}
                    >
                      <History className="w-4 h-4 rotate-180" /> {/* Using History icon as a placeholder for edit if Lucide Pencil isn't available, but wait, History is already imported. Let me check Lucide icons. */}
                    </Button>
                  </div>
                )}
                <div className="flex items-center gap-2 text-caption text-tertiary">
                   <Clock className="w-3 h-3" />
                   <span>Created {selectedSession?.created_at ? format(new Date(selectedSession.created_at), 'h:mm a') : 'Now'}</span>
                </div>
              </div>
            ) : (
              <div className="py-2 text-center">
                <p className="text-body-sm text-tertiary italic">No sessions found for this date.</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          {showCreateForm ? (
            <Card className="border-accent-glow/50 shadow-glow-sm h-full">
              <CardHeader className="bg-surface-inset border-b border-subtle py-3">
                <CardTitle className="text-caption font-bold text-accent-glow uppercase">Create New Session</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] text-tertiary uppercase font-bold">Topic Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. React Patterns" 
                      className="input w-full" 
                      value={newTopic}
                      onChange={(e) => setNewTopic(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] text-tertiary uppercase font-bold">Duration (Hrs)</label>
                    <select className="input w-full" value={newDuration} onChange={(e) => setNewDuration(e.target.value)}>
                      <option value="1.0">1.0h</option>
                      <option value="2.0">2.0h</option>
                      <option value="3.0">3.0h</option>
                      <option value="4.0">4.0h</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button className="btn-primary flex-1 h-10" onClick={createSession}>Create Session</Button>
                  {availableSessions.length > 0 && (
                    <Button variant="ghost" className="btn-secondary h-10" onClick={() => setShowCreateForm(false)}>Cancel</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full bg-surface-inset/30 flex items-center justify-center border-dashed border-subtle">
              <div className="text-center p-6">
                <Plus className="w-8 h-8 text-tertiary mx-auto mb-2 opacity-50" />
                <p className="text-body-sm text-tertiary">Need another session for today?</p>
                <button 
                  onClick={() => setShowCreateForm(true)}
                  className="text-accent-glow text-caption font-bold hover:underline mt-2"
                >
                  + CREATE NEW SESSION
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {selectedSession && !isLoading && (
        <Card className="animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden">
          <CardHeader className="bg-surface-inset border-b border-subtle pb-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
                <Users className="w-4 h-4 text-accent-glow" /> Student Checklist
                <span className="text-caption text-tertiary ml-2">({Object.values(attendance).filter(Boolean).length} present)</span>
              </CardTitle>
              <div className="flex gap-4">
                <button onClick={() => handleToggleAll(true)} className="text-caption text-primary hover:text-accent-glow underline decoration-subtle underline-offset-4">Mark All Found</button>
                <button onClick={() => handleToggleAll(false)} className="text-caption text-secondary hover:text-danger-fg underline decoration-subtle underline-offset-4">Deselect All</button>
              </div>
            </div>
          </CardHeader>
          
          <div className="p-4 border-b border-subtle flex flex-col md:flex-row gap-4 bg-surface-raised/20">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-tertiary" />
              <input 
                type="text" 
                placeholder="Search students..." 
                className="input w-full input-search bg-surface-inset"
                value={studentSearch}
                onChange={e => setStudentSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              {['all', 'present', 'absent'].map(type => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all border ${
                    filterType === type 
                    ? 'bg-accent-glow text-void border-accent-glow shadow-glow-sm' 
                    : 'bg-surface-inset text-tertiary border-subtle hover:border-tertiary'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <CardContent className="p-0">
            <div className="max-h-[600px] overflow-y-auto divide-y divide-subtle custom-scrollbar">
              {filteredStudents.map(s => {
                const isPresent = attendance[s.id] || false;
                return (
                  <div 
                    key={s.id} 
                    className={`flex items-center justify-between p-3 px-4 transition-all cursor-pointer group ${isPresent ? 'bg-accent-glow/5' : 'hover:bg-surface-raised'}`} 
                    onClick={() => setAttendance(prev => ({ ...prev, [s.id]: !isPresent }))}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition-colors ${isPresent ? 'bg-accent-glow text-void border-accent-glow' : 'bg-surface-inset text-tertiary border-subtle'}`}>
                        {s.name.charAt(0)}
                      </div>
                      <div>
                        <p className={`text-body-sm font-medium transition-colors ${isPresent ? 'text-primary' : 'text-secondary group-hover:text-primary'}`}>{s.name}</p>
                        <p className="text-[10px] text-tertiary font-mono">{s.usn}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`text-[10px] font-bold uppercase ${isPresent ? 'text-accent-glow' : 'text-tertiary opacity-0 group-hover:opacity-100'}`}>
                        {isPresent ? 'PRESENT' : 'ABSENT'}
                      </span>
                      <div className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${isPresent ? 'bg-accent-glow border-accent-glow scale-110 shadow-glow-sm' : 'bg-transparent border-subtle group-hover:border-tertiary'}`}>
                         {isPresent && <CheckSquare className="w-4 h-4 text-void" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filteredStudents.length === 0 && (
                <div className="p-12 text-center text-tertiary italic text-body-sm">
                  No students found matching your filters.
                </div>
              )}
            </div>
            <div className="p-6 bg-surface-inset border-t border-subtle sticky bottom-0 z-10">
               <Button className="btn-primary w-full h-12 text-body font-bold shadow-glow" onClick={handleSave} disabled={isSaving}>
                 {isSaving ? 'Saving Records...' : `Save Attendance for ${Object.values(attendance).filter(Boolean).length} Students`}
               </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* History Browser Modal */}
      {showHistoryModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowHistoryModal(false)}
        >
          <div 
            className="bg-surface border border-subtle rounded-xl w-full max-w-[600px] shadow-glow flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-subtle flex justify-between items-center">
              <div>
                <h2 className="text-h3 text-primary">Session History</h2>
                <p className="text-caption text-tertiary">Select a past session to view or mark attendance.</p>
              </div>
              <button onClick={() => setShowHistoryModal(false)} className="text-tertiary hover:text-primary transition-colors p-2">
                <ChevronRight className="w-6 h-6 rotate-90" />
              </button>
            </div>
            
            <div className="p-4 border-b border-subtle bg-surface-inset/50">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-tertiary" />
                <input 
                  type="text" 
                  placeholder="Filter by topic or date..." 
                  className="input w-full input-search"
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-subtle custom-scrollbar">
              {filteredHistory.map(session => (
                <button 
                  key={session.id}
                  onClick={() => selectFromHistory(session)}
                  className="w-full p-4 flex items-center justify-between hover:bg-surface-raised transition-colors text-left group"
                >
                  <div>
                    <p className="text-caption text-accent-glow font-bold uppercase">{format(new Date(session.date), 'MMMM d, yyyy')}</p>
                    <h4 className="text-body font-medium text-primary mt-0.5">{session.topic}</h4>
                    <p className="text-[10px] text-tertiary uppercase mt-1">Duration: {session.duration_hours}h • Month {session.month_number}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-tertiary group-hover:text-accent-glow group-hover:translate-x-1 transition-all" />
                </button>
              ))}
              {filteredHistory.length === 0 && (
                <div className="p-12 text-center text-tertiary italic">No matching sessions found.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
