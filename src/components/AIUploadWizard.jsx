import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { analyzeSpreadsheetSchema } from '../lib/ai';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { CheckCircle, AlertCircle, Sparkles, ChevronRight, Check, Eye, Trash2, Clock } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function AIUploadWizard({ file, onComplete, onCancel }) {
  const [step, setStep] = useState('sheet_selection'); // sheet_selection, analyzing, resolution, preview, committing, success
  const [workbook, setWorkbook] = useState(null);
  const [selectedSheets, setSelectedSheets] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [scheduleContext, setScheduleContext] = useState(''); // "Mondays and Wednesdays"


  // Resolution States
  const [missingProfiles, setMissingProfiles] = useState([]);
  const [dateConfirmations, setDateConfirmations] = useState([]);
  const [duplicateSessions, setDuplicateSessions] = useState([]);
  
  const [resolvedProfiles, setResolvedProfiles] = useState({});
  const [resolvedDates, setResolvedDates] = useState({});
  const [resolvedDuplicates, setResolvedDuplicates] = useState({});

  // Preview States
  const [previewData, setPreviewData] = useState([]);
  const [finalDates, setFinalDates] = useState([]);

  useEffect(() => {
    if (file) {
      loadWorkbook();
    }
  }, [file]);

  const loadWorkbook = async () => {
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      setWorkbook(wb);
      if (wb.SheetNames.length === 1) {
        setSelectedSheets([wb.SheetNames[0]]);
        setStep('schedule_input');
      }
    } catch (err) {
      setError("Failed to parse Excel file: " + err.message);
    }
  };

  const toggleSheet = (sheetName) => {
    setSelectedSheets(prev => 
      prev.includes(sheetName) ? prev.filter(s => s !== sheetName) : [...prev, sheetName]
    );
  };

  const handleSheetConfirm = () => {
    if (selectedSheets.length === 0) return;
    setStep('schedule_input');
  };

  const handleScheduleConfirm = () => {
    setStep('analyzing');
    analyzeSheets(workbook, selectedSheets, scheduleContext);
  };


  const analyzeSheets = async (wb, sheets, schedule = '') => {
    try {
      setIsProcessing(true);
      const firstSheet = wb.Sheets[sheets[0]];
      const rawJson = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, dateNF: 'dd-mm-yyyy' });
      const sampleRows = rawJson.slice(0, 10); // Take more rows for better context

      const schema = await analyzeSpreadsheetSchema({ data: sampleRows, scheduleContext: schedule });
      await processLocalData(wb, sheets, schema);

      
    } catch (err) {
      setError("AI Analysis failed: " + err.message);
      setIsProcessing(false);
    }
  };

  const processLocalData = async (wb, sheets, schema) => {
    const allDatesToConfirm = [];
    const allMissingProfiles = [];
    const sessionsToCheck = [];

    schema.sessionColumns.forEach(col => {
      let finalDate = col.suggestedDate;
      if (col.isSerialDate || !col.originalHeader || String(col.originalHeader).trim() === '') {
        let suggested = finalDate;
        if (col.isSerialDate && col.originalHeader) {
          const jsDate = new Date(Math.round((col.originalHeader - 25569) * 86400 * 1000));
          const iso = jsDate.toISOString().split('T')[0];
          const [year, month, day] = iso.split('-');
          suggested = `${day}-${month}-${year}`;
        } else if (suggested) {
          const parts = suggested.split(/[-/]/);
          if (parts.length === 3) {
             const year = parts[0].length === 4 ? parts[0] : parts[2];
             const month = parts[1];
             const day = parts[0].length === 4 ? parts[2] : parts[0];
             suggested = `${day}-${month}-${year}`;
          }
        }
        allDatesToConfirm.push({ 
          index: col.index, 
          original: col.originalHeader, 
          suggested: suggested || '',
          reason: col.inferenceReason 
        });
      } else {
        let parsed = col.originalHeader;
        if (typeof parsed === 'string') {
          const parts = parsed.split(/[-/]/);
          if (parts.length === 3) {
             const year = parts[2].length === 2 ? '20' + parts[2] : parts[2];
             const month = parts[1].padStart(2, '0');
             const day = parts[0].padStart(2, '0');
             finalDate = `${year}-${month}-${day}`;
          }
        }
        sessionsToCheck.push({ date: finalDate, original: col.originalHeader });
      }
    });

    const existingStudentsMap = {};
    const { data: dbStudents } = await supabase.from('students').select('id, usn, name');
    dbStudents?.forEach(s => existingStudentsMap[s.usn] = s);

    for (const sheetName of sheets) {
      const sheet = wb.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, dateNF: 'dd-mm-yyyy' });
      
      if (typeof schema.usnColIndex !== 'number' || schema.usnColIndex < 0) {
        const firstRow = json[schema.headerRowIndex || 0];
        if (firstRow) {
          const usnIdx = firstRow.findIndex(h => String(h).toLowerCase().includes('usn') || String(h).toLowerCase().includes('roll'));
          if (usnIdx !== -1) schema.usnColIndex = usnIdx;
        }
      }

      for (let i = schema.headerRowIndex + 1; i < json.length; i++) {
        const row = json[i];
        if (!row || row.length === 0) continue;

        let usn = row[schema.usnColIndex];
        if (usn) usn = usn.toString().trim().toUpperCase();
        let name = row[schema.nameColIndex]?.toString().trim();

        if (usn) {
          if (!name || name === '') {
            if (existingStudentsMap[usn]) {
              name = existingStudentsMap[usn].name;
            } else {
              if (!allMissingProfiles.find(p => p.usn === usn)) {
                allMissingProfiles.push({ usn, sheet: sheetName, row: i + 1 });
              }
            }
          }
        }
      }
    }

    const dates = sessionsToCheck.map(s => s.date).filter(Boolean);
    const { data: existingSessions } = await supabase.from('sessions').select('id, date').in('date', dates);
      
    const duplicateDates = existingSessions?.map(s => s.date) || [];
    const dups = duplicateDates.map(d => ({ date: d, action: 'overwrite' }));

    setMissingProfiles(allMissingProfiles);
    setDateConfirmations(allDatesToConfirm);
    setDuplicateSessions(dups);
    setAnalysis(schema);
    
    const initialResolvedDates = {};
    allDatesToConfirm.forEach(d => initialResolvedDates[d.index] = d.suggested);
    setResolvedDates(initialResolvedDates);

    const initialResolvedDups = {};
    dups.forEach(d => initialResolvedDups[d.date] = 'overwrite');
    setResolvedDuplicates(initialResolvedDups);

    setStep('resolution');
    setIsProcessing(false);
  };

  const generatePreview = () => {
    setIsProcessing(true);
    
    const extractedDates = [];
    const datesMap = {}; // colIndex -> final YYYY-MM-DD

    for (const col of analysis.sessionColumns) {
      let finalDate = col.originalHeader;
      if (dateConfirmations.find(d => d.index === col.index)) {
        const rawDate = resolvedDates[col.index];
        if (rawDate) {
          const parts = rawDate.split(/[-/]/);
          if (parts.length === 3) {
            finalDate = `${parts[2].length === 2 ? '20'+parts[2] : parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          } else {
            finalDate = rawDate;
          }
        }
      } else {
        const parts = finalDate.toString().split(/[-/]/);
        if (parts.length === 3) {
           const year = parts[2].length === 2 ? '20' + parts[2] : parts[2];
           const month = parts[1].padStart(2, '0');
           const day = parts[0].padStart(2, '0');
           finalDate = `${year}-${month}-${day}`;
        }
      }

      if (!finalDate || resolvedDuplicates[finalDate] === 'skip') continue;
      
      datesMap[col.index] = finalDate;
      if (!extractedDates.includes(finalDate)) {
        extractedDates.push(finalDate);
      }
    }
    
    setFinalDates(extractedDates);

    const rows = [];
    let rowIdCounter = 0;

    for (const sheetName of selectedSheets) {
      const sheet = workbook.Sheets[sheetName];
      const json = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, dateNF: 'dd-mm-yyyy' });
      
      for (let i = analysis.headerRowIndex + 1; i < json.length; i++) {
        const row = json[i];
        if (!row || row.length === 0) continue;
        
        let usn = row[analysis.usnColIndex];
        if (!usn) continue;
        usn = usn.toString().trim().toUpperCase();

        let name = row[analysis.nameColIndex]?.toString().trim();
        if (!name || name === '') {
          name = resolvedProfiles[usn] || '';
        }

        const sessionsAttendance = {};
        for (const col of analysis.sessionColumns) {
          const finalDate = datesMap[col.index];
          if (!finalDate) continue;
          
          const rawVal = row[col.index];
          sessionsAttendance[finalDate] = rawVal === true || rawVal === 'P' || rawVal === 'true' || rawVal === 1 || String(rawVal).toLowerCase() === 'true';
        }

        rows.push({
          id: rowIdCounter++,
          usn,
          name,
          sessions: sessionsAttendance,
          skip: false
        });
      }
    }

    setPreviewData(rows);
    setStep('preview');
    setIsProcessing(false);
  };

  const updatePreviewRow = (id, field, value) => {
    setPreviewData(prev => prev.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ));
  };

  const togglePreviewSession = (id, date) => {
    setPreviewData(prev => prev.map(row => {
      if (row.id === id) {
        return {
          ...row,
          sessions: {
            ...row.sessions,
            [date]: !row.sessions[date]
          }
        };
      }
      return row;
    }));
  };

  const handleFinalCommit = async () => {
    setIsProcessing(true);
    setStep('committing');
    
    try {
      // 1. Resolve and Create Sessions
      const finalSessionsMap = {};
      for (const finalDate of finalDates) {
        const { data: sessionData } = await supabase.from('sessions').select('id').eq('date', finalDate).single();
        if (sessionData) {
          finalSessionsMap[finalDate] = sessionData.id;
        } else {
          const { data: newSession } = await supabase
            .from('sessions')
            .insert({ date: finalDate, topic: 'Imported Session', month_number: new Date(finalDate).getMonth() + 1 })
            .select().single();
          finalSessionsMap[finalDate] = newSession.id;
        }
      }

      // 2. Upsert All Valid Students from Preview Data
      const activeRows = previewData.filter(r => !r.skip && r.usn && r.name);
      
      // Auto-upsert to guarantee they exist in DB
      const uniqueStudents = [];
      const seenUsns = new Set();
      
      activeRows.forEach(r => {
        if (!seenUsns.has(r.usn)) {
          seenUsns.add(r.usn);
          uniqueStudents.push({
            usn: r.usn,
            name: r.name,
            branch_code: 'CS', // Default
            batch: '2024-2028',
            is_active: true
          });
        }
      });

      if (uniqueStudents.length > 0) {
        await supabase.from('students').upsert(uniqueStudents, { onConflict: 'usn' });
      }

      // Re-fetch to get IDs
      const { data: allStudents } = await supabase.from('students').select('id, usn');
      const studentIdMap = {};
      allStudents.forEach(s => studentIdMap[s.usn] = s.id);

      // 3. Insert Attendance
      const attendancePayload = [];
      let importedRows = 0;

      activeRows.forEach(row => {
        if (!studentIdMap[row.usn]) return;
        importedRows++;
        
        finalDates.forEach(date => {
          const sessionId = finalSessionsMap[date];
          if (!sessionId) return;
          
          attendancePayload.push({
            student_id: studentIdMap[row.usn],
            session_id: sessionId,
            present: row.sessions[date] || false,
            marked_by: 'AI Import'
          });
        });
      });

      if (attendancePayload.length > 0) {
        const chunkSize = 500;
        for (let i = 0; i < attendancePayload.length; i += chunkSize) {
          const chunk = attendancePayload.slice(i, i + chunkSize);
          await supabase.from('attendance').upsert(chunk, { onConflict: 'student_id,session_id' });
        }
      }

      // 4. Update Import Log
      await supabase.from('import_log').insert({
        filename: file.name,
        uploaded_by: 'Mentor', 
        total_rows: previewData.length,
        imported_rows: importedRows,
        skipped_rows: previewData.length - importedRows,
        status: 'completed'
      });

      setStep('success');

    } catch (err) {
      setError("Commit failed: " + err.message);
      setIsProcessing(false);
      setStep('preview');
    }
  };

  if (error) {
    return (
      <div className="p-6 bg-danger-bg/20 border border-danger-border rounded-xl text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-danger-fg mx-auto" />
        <p className="text-body text-danger-fg font-medium">{error}</p>
        <Button onClick={onCancel} className="btn-secondary">Go Back</Button>
      </div>
    );
  }

  return (
    <Card className="border-accent-glow/20 shadow-glow bg-surface-raised animate-in slide-in-from-bottom-4 duration-500 max-h-[80vh] flex flex-col">
      <CardContent className={`p-8 ${step === 'preview' ? 'flex-1 overflow-hidden flex flex-col p-4' : ''}`}>
        
        {step === 'sheet_selection' && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <Sparkles className="w-8 h-8 text-accent-glow mx-auto mb-2" />
              <h3 className="text-display-sm text-primary font-display font-medium">Multiple Sheets Detected</h3>
              <p className="text-body-sm text-secondary">Select which sheets you want the AI to analyze and import.</p>
            </div>
            
            <div className="space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
              {workbook?.SheetNames.map(sheet => (
                <div 
                  key={sheet}
                  onClick={() => toggleSheet(sheet)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    selectedSheets.includes(sheet) 
                      ? 'bg-accent-glow/10 border-accent-glow text-primary' 
                      : 'bg-surface-inset border-subtle text-secondary hover:border-accent-glow/50'
                  }`}
                >
                  <span className="font-medium">{sheet}</span>
                  {selectedSheets.includes(sheet) && <CheckCircle className="w-5 h-5 text-accent-glow" />}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button className="btn-secondary" onClick={onCancel}>Cancel</Button>
              <Button 
                className="btn-primary shadow-glow" 
                disabled={selectedSheets.length === 0}
                onClick={handleSheetConfirm}
              >
                Start AI Analysis <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {step === 'schedule_input' && (
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <Clock className="w-8 h-8 text-accent-glow mx-auto mb-2" />
              <h3 className="text-display-sm text-primary font-display font-medium">Schedule Context (Optional)</h3>
              <p className="text-body-sm text-secondary">If dates are missing in your sheet, tell the AI when your classes usually happen.</p>
            </div>
            
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-surface-inset border border-subtle">
                <label className="text-caption text-tertiary uppercase font-bold tracking-wider mb-2 block">Weekly Schedule</label>
                <input 
                  type="text"
                  placeholder="e.g., Every Monday and Wednesday from 10 AM"
                  value={scheduleContext}
                  onChange={(e) => setScheduleContext(e.target.value)}
                  className="w-full bg-surface border border-subtle rounded-lg px-4 py-3 text-primary focus:border-accent-glow outline-none transition-colors shadow-inset"
                />
                <p className="text-[10px] text-tertiary mt-2 italic">The AI will use this to suggest dates for columns with missing headers.</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button className="btn-secondary" onClick={() => setStep('sheet_selection')}>Back</Button>
              <Button 
                className="btn-primary shadow-glow" 
                onClick={handleScheduleConfirm}
              >
                Proceed to Analysis <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}


        {(step === 'analyzing' || step === 'committing') && (
          <div className="py-12 text-center space-y-6">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-subtle border-t-accent-glow rounded-full animate-spin mx-auto" />
              <Sparkles className="w-6 h-6 text-accent-glow absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
            <div>
              <h3 className="text-display-sm text-primary font-display font-medium">
                {step === 'analyzing' ? 'AI Analyzing Data...' : 'Committing Records...'}
              </h3>
              <p className="text-body-sm text-secondary mt-2">
                {step === 'analyzing' ? 'Inferring schema, identifying anomalies, and checking for duplicates.' : 'Saving to database...'}
              </p>
            </div>
          </div>
        )}

        {step === 'resolution' && (
          <div className="space-y-8 overflow-y-auto max-h-[60vh] pr-4 custom-scrollbar">
            <div>
              <h3 className="text-display-sm text-primary font-display font-medium flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-accent-glow" /> AI Review Required
              </h3>
              <p className="text-body-sm text-secondary mt-1">Please resolve the following ambiguities found in your sheets.</p>
            </div>

            {dateConfirmations.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-body font-medium text-primary border-b border-subtle pb-2">📅 Missing or Ambiguous Dates</h4>
                {dateConfirmations.map((dc, i) => (
                  <div key={i} className="p-4 bg-surface-inset border border-subtle rounded-xl space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <p className="text-body-sm text-secondary">
                          {dc.original 
                            ? `Found Excel Serial Date or invalid format: "${dc.original}".` 
                            : `Found an attendance column (Index ${dc.index}) with no date header.`}
                        </p>
                        {dc.reason && (
                          <p className="text-[10px] text-accent-glow font-medium flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> AI Suggestion: {dc.reason}
                          </p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="text-caption text-tertiary uppercase font-bold tracking-wider mb-1 block">Confirm Date (DD-MM-YYYY)</label>
                      <input 
                        type="text"
                        placeholder="DD-MM-YYYY"
                        value={resolvedDates[dc.index] || ''}
                        onChange={(e) => setResolvedDates(prev => ({...prev, [dc.index]: e.target.value}))}
                        className="w-full bg-surface border border-subtle rounded-lg px-4 py-2 text-primary focus:border-accent-glow outline-none transition-colors"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {missingProfiles.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-body font-medium text-primary border-b border-subtle pb-2">👤 Missing Student Profiles</h4>
                {missingProfiles.map((mp, i) => (
                  <div key={i} className="p-4 bg-surface-inset border border-subtle rounded-xl flex items-center gap-4">
                    <div className="flex-1">
                      <p className="text-body-sm text-primary font-medium">USN: {mp.usn}</p>
                      <p className="text-caption text-tertiary">Found in sheet "{mp.sheet}" (Row {mp.row}) with a blank name.</p>
                    </div>
                    <div className="flex-1">
                      <input 
                        type="text"
                        placeholder="Enter Student Name"
                        value={resolvedProfiles[mp.usn] || ''}
                        onChange={(e) => setResolvedProfiles(prev => ({...prev, [mp.usn]: e.target.value}))}
                        className="w-full bg-surface border border-subtle rounded-lg px-4 py-2 text-primary focus:border-accent-glow outline-none transition-colors"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {duplicateSessions.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-body font-medium text-warning-fg border-b border-subtle pb-2">⚠️ Duplicate Sessions Found</h4>
                {duplicateSessions.map((ds, i) => (
                  <div key={i} className="p-4 bg-warning-bg/10 border border-warning-border rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-body-sm text-warning-fg font-medium">Session on {ds.date} already exists.</p>
                      <p className="text-caption text-warning-fg/70">What would you like to do with this column?</p>
                    </div>
                    <div className="flex gap-2 bg-surface p-1 rounded-lg border border-warning-border/30">
                      <button 
                        onClick={() => setResolvedDuplicates(prev => ({...prev, [ds.date]: 'overwrite'}))}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase transition-colors ${resolvedDuplicates[ds.date] === 'overwrite' ? 'bg-warning-bg text-warning-fg' : 'text-tertiary hover:text-secondary'}`}
                      >
                        Overwrite
                      </button>
                      <button 
                        onClick={() => setResolvedDuplicates(prev => ({...prev, [ds.date]: 'skip'}))}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase transition-colors ${resolvedDuplicates[ds.date] === 'skip' ? 'bg-surface-raised text-primary shadow-sm' : 'text-tertiary hover:text-secondary'}`}
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {dateConfirmations.length === 0 && missingProfiles.length === 0 && duplicateSessions.length === 0 && (
              <div className="p-8 text-center border border-success-border bg-success-bg/10 rounded-2xl">
                <CheckCircle className="w-8 h-8 text-success-fg mx-auto mb-3" />
                <h4 className="text-body-lg text-success-fg font-medium">Data Looks Good!</h4>
                <p className="text-body-sm text-success-fg/80 mt-1">AI found no ambiguities.</p>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-6 border-t border-subtle">
              <Button className="btn-secondary" onClick={onCancel}>Cancel</Button>
              <Button className="btn-primary shadow-glow min-w-[150px]" onClick={generatePreview}>
                Generate Preview <Eye className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="flex flex-col h-full space-y-4">
            <div className="shrink-0">
              <h3 className="text-display-sm text-primary font-display font-medium flex items-center gap-2">
                <Eye className="w-6 h-6 text-accent-glow" /> Data Preview Grid
              </h3>
              <p className="text-body-sm text-secondary mt-1">Review and inline-edit the extracted data before final commit.</p>
            </div>

            <div className="flex-1 overflow-auto max-h-[50vh] border border-subtle rounded-xl bg-surface-inset custom-scrollbar">
              <table className="w-full text-left text-sm border-collapse whitespace-nowrap">
                <thead className="bg-surface sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="p-3 border-b border-r border-subtle font-medium text-tertiary w-12 text-center">#</th>
                    <th className="p-3 border-b border-r border-subtle font-medium text-tertiary min-w-[150px]">USN</th>
                    <th className="p-3 border-b border-r border-subtle font-medium text-tertiary min-w-[200px]">Name</th>
                    {finalDates.map(date => (
                      <th key={date} className="p-3 border-b border-r border-subtle font-medium text-tertiary text-center">
                        {date}
                      </th>
                    ))}
                    <th className="p-3 border-b border-subtle font-medium text-tertiary w-20 text-center">Skip</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, index) => (
                    <tr key={row.id} className={`border-b border-subtle hover:bg-surface-raised transition-colors ${row.skip ? 'opacity-50 bg-danger-bg/5' : ''}`}>
                      <td className="p-3 border-r border-subtle text-tertiary text-center">{index + 1}</td>
                      <td className="p-2 border-r border-subtle">
                        <input 
                          type="text" 
                          value={row.usn}
                          onChange={(e) => updatePreviewRow(row.id, 'usn', e.target.value)}
                          className="w-full bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-accent-glow rounded px-2 py-1"
                          disabled={row.skip}
                        />
                      </td>
                      <td className="p-2 border-r border-subtle">
                        <input 
                          type="text" 
                          value={row.name}
                          onChange={(e) => updatePreviewRow(row.id, 'name', e.target.value)}
                          className="w-full bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-accent-glow rounded px-2 py-1"
                          disabled={row.skip}
                        />
                      </td>
                      {finalDates.map(date => (
                        <td key={date} className="p-3 border-r border-subtle text-center" onClick={() => !row.skip && togglePreviewSession(row.id, date)}>
                          <div className={`w-5 h-5 mx-auto rounded border flex items-center justify-center cursor-pointer transition-colors ${row.sessions[date] ? 'bg-accent-glow border-accent-glow text-void' : 'border-subtle hover:border-tertiary'}`}>
                            {row.sessions[date] && <Check className="w-3 h-3" />}
                          </div>
                        </td>
                      ))}
                      <td className="p-3 text-center">
                        <button 
                          onClick={() => updatePreviewRow(row.id, 'skip', !row.skip)}
                          className={`p-1.5 rounded-lg transition-colors ${row.skip ? 'text-danger-fg bg-danger-bg/20' : 'text-tertiary hover:bg-surface-raised hover:text-danger-fg'}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-subtle shrink-0">
              <span className="text-caption text-tertiary font-bold">
                {previewData.filter(r => !r.skip).length} Rows Ready
              </span>
              <div className="flex gap-3">
                <Button className="btn-secondary" onClick={onCancel}>Cancel</Button>
                <Button className="btn-primary shadow-glow min-w-[150px]" onClick={handleFinalCommit}>
                  Final Import <Check className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="space-y-8 py-6">
            <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-success-bg/20 border border-success-border rounded-full flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(var(--success-fg-rgb),0.2)]">
                <CheckCircle className="w-10 h-10 text-success-fg" />
              </div>
              <h3 className="text-display-md text-primary font-display font-medium">Import Successful!</h3>
              <p className="text-body text-success-fg/80">Successfully populated database with {previewData.filter(r => !r.skip).length} records.</p>
            </div>

            <div className="border border-success-border bg-success-bg/5 rounded-xl overflow-hidden">
              <div className="bg-surface-inset border-b border-subtle px-4 py-2">
                <span className="text-[10px] text-tertiary font-bold uppercase tracking-wider">Top Imported Entries</span>
              </div>
              <div className="divide-y divide-subtle">
                {previewData.filter(r => !r.skip).slice(0, 5).map(row => (
                  <div key={row.id} className="p-3 px-4 flex justify-between items-center text-sm">
                    <div>
                      <span className="font-medium text-primary">{row.name}</span>
                      <span className="text-tertiary font-mono ml-3 text-xs">{row.usn}</span>
                    </div>
                    <span className="text-success-fg text-xs font-bold uppercase">Imported</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center pt-4">
              <Button className="btn-primary w-full max-w-[200px]" onClick={onComplete}>Return to Dashboard</Button>
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  );
}
