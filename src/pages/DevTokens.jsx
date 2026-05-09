import React from 'react';
import { CheckSquare, Upload, Users } from 'lucide-react';

export default function DevTokens() {
  return (
    <div className="p-8 space-y-12 max-w-4xl mx-auto">
      <h1 className="text-display-lg text-primary mb-8">Design Tokens Test</h1>
      
      {/* Test Card */}
      <section>
        <h2 className="text-h2 text-primary mb-4">1. Card & Surface</h2>
        <div className="card max-w-sm">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-label text-tertiary">LIVE UPDATES</span>
            <Users className="w-5 h-5 text-secondary" />
          </div>
          <h3 className="text-h3 text-primary mb-6">Market Overview</h3>
          <p className="text-display-md tabular-nums text-primary mb-2">$109,687.6</p>
          <span className="pill pill-success">+ 1.09%</span>
        </div>
      </section>

      {/* Test Button */}
      <section>
        <h2 className="text-h2 text-primary mb-4">2. Buttons</h2>
        <div className="flex gap-4 items-center">
          <button className="btn-primary flex items-center gap-2">
            <CheckSquare className="w-4 h-4" /> Save Attendance
          </button>
          <button className="btn-secondary flex items-center gap-2">
            <Upload className="w-4 h-4" /> Upload
          </button>
        </div>
      </section>

      {/* Test Input */}
      <section>
        <h2 className="text-h2 text-primary mb-4">3. Inputs</h2>
        <div className="max-w-sm space-y-2">
          <label className="block text-label text-secondary">STUDENT USN</label>
          <input type="text" className="input w-full" placeholder="e.g. 4SH24CS001" />
          <p className="text-caption text-tertiary">Enter the 10-character USN</p>
        </div>
      </section>

      {/* Test Pills */}
      <section>
        <h2 className="text-h2 text-primary mb-4">4. Status Pills</h2>
        <div className="flex gap-4">
          <span className="pill pill-success">Present</span>
          <span className="pill pill-danger">Absent</span>
        </div>
      </section>
    </div>
  );
}
