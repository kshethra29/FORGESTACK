import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Upload as UploadIcon, FileText, CheckCircle, AlertCircle, Clock, Trash2, ChevronRight, X, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import AIUploadWizard from '../../components/AIUploadWizard';

export default function Upload() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [importLogs, setImportLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    fetchImportLogs();
  }, []);

  const fetchImportLogs = async () => {
    const { data } = await supabase
      .from('import_log')
      .select('*')
      .order('uploaded_at', { ascending: false })
      .limit(10);
    setImportLogs(data || []);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && (selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls'))) {
      setFile(selectedFile);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-display-md text-primary font-display font-medium tracking-tight flex items-center gap-3">
          AI Data Import <Sparkles className="w-6 h-6 text-accent-glow" />
        </h1>
        <p className="text-body-lg text-secondary mt-1">Intelligently import attendance sheets, resolve anomalies, and sync records.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          
          {file ? (
            <AIUploadWizard 
              file={file} 
              onComplete={() => {
                setFile(null);
                fetchImportLogs();
              }}
              onCancel={() => setFile(null)}
            />
          ) : (
            <Card className="border-accent-glow/20 bg-surface-raised/30 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
                  <UploadIcon className="w-4 h-4" /> Spreadsheet Upload
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-subtle rounded-xl p-10 text-center hover:border-accent-glow/50 transition-colors group relative cursor-pointer">
                  <input 
                    type="file" 
                    accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" 
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="space-y-4">
                    <div className="w-16 h-16 bg-surface-inset rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                      <FileText className="w-8 h-8 text-accent-glow" />
                    </div>
                    <div>
                      <p className="text-body font-medium text-primary">Click to upload or drag and drop</p>
                      <p className="text-caption text-tertiary mt-1">.csv and .xlsx files supported</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Template Info */}
          {!file && (
            <div className="p-6 rounded-xl bg-surface-inset border border-subtle">
              <h3 className="text-body font-medium text-primary flex items-center gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-accent-glow" /> AI Features Supported
              </h3>
              <ul className="text-body-sm text-secondary space-y-2 list-disc list-inside">
                <li>Multiple sheets detection and selection.</li>
                <li>Automatic detection of Names, USNs, and Dates.</li>
                <li>Conversion of raw Excel Serial Dates.</li>
                <li>Interactive resolution of missing names and dates.</li>
                <li>Duplicate session prevention.</li>
              </ul>
            </div>
          )}
        </div>

        {/* Recent Logs */}
        <div className="space-y-6">
          <Card className="h-full">
            <CardHeader className="pb-3 border-b border-subtle">
              <CardTitle className="text-body font-medium text-secondary flex items-center gap-2">
                <Clock className="w-4 h-4" /> Recent Imports
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-0">
              <div className="divide-y divide-subtle">
                {importLogs.map((log) => (
                  <div 
                    key={log.id} 
                    className="p-4 space-y-2 hover:bg-surface-raised transition-colors cursor-pointer group"
                    onClick={() => setSelectedLog(log)}
                  >
                    <div className="flex justify-between items-start">
                      <p className="text-body-sm font-medium text-primary truncate max-w-[150px] group-hover:text-accent-glow transition-colors">{log.filename}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-tight ${
                        log.status === 'completed' ? 'bg-success-bg text-success-fg border border-success-border' : 'bg-warning-bg text-warning-fg border border-warning-border'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-caption text-tertiary">
                      <span>{format(new Date(log.uploaded_at), 'MMM d, h:mm a')}</span>
                      <span>{log.imported_rows} rows</span>
                    </div>
                  </div>
                ))}
                {importLogs.length === 0 && (
                  <div className="p-8 text-center text-tertiary text-caption">
                    No import logs found.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-void/80 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setSelectedLog(null)}>
          <div className="bg-surface border border-subtle rounded-2xl w-full max-w-[420px] shadow-glow overflow-hidden animate-in zoom-in-95 duration-300" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-subtle flex justify-between items-center bg-surface-inset shrink-0">
              <div className="pr-4 min-w-0">
                <h3 className="text-body font-bold text-primary leading-tight truncate">Import Details</h3>
                <p className="text-[10px] text-tertiary mt-0.5 truncate">File: {selectedLog.filename}</p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="w-8 h-8 flex items-center justify-center hover:bg-surface-raised rounded-full transition-colors border border-subtle shrink-0">
                <X className="w-4 h-4 text-tertiary" />
              </button>
            </div>
            
            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {/* Status Section */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-inset border border-subtle">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedLog.status === 'completed' ? 'bg-success-bg border border-success-border text-success-fg' : 'bg-warning-bg border border-warning-border text-warning-fg'}`}>
                    {selectedLog.status === 'completed' ? <CheckCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-caption text-tertiary uppercase font-bold tracking-widest">Job Status</p>
                    <p className="text-body font-medium text-primary capitalize">{selectedLog.status}</p>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-surface shadow-inset border border-subtle text-center">
                  <p className="text-body font-bold text-primary font-display">{selectedLog.total_rows || 0}</p>
                  <p className="text-[9px] text-tertiary uppercase">Total</p>
                </div>
                <div className="p-3 rounded-xl bg-surface shadow-inset border border-subtle text-center">
                  <p className="text-body font-bold text-success-fg font-display">{selectedLog.imported_rows || 0}</p>
                  <p className="text-[9px] text-tertiary uppercase">Success</p>
                </div>
                <div className="p-3 rounded-xl bg-surface shadow-inset border border-subtle text-center">
                  <p className="text-body font-bold text-danger-fg font-display">{selectedLog.skipped_rows || 0}</p>
                  <p className="text-[9px] text-tertiary uppercase">Skipped</p>
                </div>
              </div>

              {/* Timeline Info */}
              <div className="space-y-3">
                <h4 className="text-[10px] text-tertiary uppercase font-bold tracking-widest">Activity Log</h4>
                <div className="p-3 rounded-xl border border-subtle bg-surface-inset/30">
                  <div className="flex gap-3">
                     <div className="w-1.5 h-1.5 rounded-full bg-accent-glow mt-1.5 shrink-0" />
                     <div>
                       <p className="text-[11px] text-secondary">By <span className="text-primary font-medium">{selectedLog.uploaded_by}</span></p>
                       <p className="text-[10px] text-tertiary">{format(new Date(selectedLog.uploaded_at), 'MMM d, h:mm a')}</p>
                     </div>
                  </div>
                </div>
              </div>

              {/* Warnings Section */}
              {selectedLog.warnings?.warnings?.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-caption text-tertiary uppercase font-bold tracking-widest">Row Warnings</h4>
                    <span className="pill pill-default text-[10px]">{selectedLog.warnings.warnings.length} issues</span>
                  </div>
                  <div className="space-y-2">
                    {selectedLog.warnings.warnings.map((w, i) => (
                      <div key={i} className="p-3 rounded-xl bg-danger-bg/10 border border-danger-border/20 flex gap-3">
                        <AlertCircle className="w-4 h-4 text-danger-fg shrink-0 mt-0.5" />
                        <p className="text-caption text-secondary leading-relaxed font-mono">{w}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-subtle bg-surface-inset">
              <Button className="btn-primary w-full h-12 shadow-glow" onClick={() => setSelectedLog(null)}>Done</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
