import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LayoutDashboard, CheckSquare, Users, BookOpen, Upload, UserCheck, Calendar } from 'lucide-react';

export default function Sidebar() {
  const { user } = useAuth();
  
  const mentorLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', group: 'Overview' },
    { to: '/attendance', icon: CheckSquare, label: 'Mark Attendance', group: 'Activity' },
    { to: '/history', icon: Users, label: 'Student History', group: 'Activity' },
    { to: '/materials', icon: BookOpen, label: 'Materials', group: 'Activity' },
    { to: '/upload', icon: Upload, label: 'Upload CSV', group: 'Data' },
  ];

  const studentLinks = [
    { to: '/me/attendance', icon: UserCheck, label: 'My Attendance', group: 'Overview' },
    { to: '/me/upcoming', icon: Calendar, label: 'Upcoming', group: 'Activity' },
    { to: '/me/materials', icon: BookOpen, label: 'Materials', group: 'Activity' },
  ];

  const links = user?.role === 'mentor' ? mentorLinks : studentLinks;

  return (
    <div className="w-[260px] h-full border-r border-subtle bg-canvas flex flex-col z-20">
      <div className="p-6 border-b border-subtle">
        <NavLink to="/dashboard" className="block hover:opacity-80 transition-opacity">
          <h1 className="text-h2 font-display text-primary tracking-tight">ForgeTrack</h1>
        </NavLink>
      </div>
      
      <div className="p-6 border-b border-subtle">
        <p className="text-caption text-secondary">Welcome Back,</p>
        <p className="text-body-lg text-primary font-medium mt-1 truncate">{user?.display_name || 'User'}</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-8 mt-2">
        {['Overview', 'Activity', 'Data'].map(group => {
          const groupLinks = links.filter(l => l.group === group);
          if (groupLinks.length === 0) return null;
          
          return (
            <div key={group}>
              <h3 className="text-label text-tertiary mb-3 ml-3">{group.toUpperCase()}</h3>
              <div className="space-y-[2px]">
                {groupLinks.map(link => {
                  const Icon = link.icon;
                  return (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-3 py-[10px] rounded-lg transition-colors
                        ${isActive 
                          ? 'bg-surface-raised text-primary border-l-[2px] border-accent-glow' 
                          : 'text-secondary hover:bg-surface hover:text-primary'}
                      `}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={1.75} />
                      <span className="text-body font-medium">{link.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
