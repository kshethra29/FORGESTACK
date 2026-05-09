import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut } from 'lucide-react';
import { useLocation } from 'react-router-dom';

export default function TopBar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const pathName = location.pathname.split('/').pop() || 'dashboard';
  const formattedPath = pathName.charAt(0).toUpperCase() + pathName.slice(1);

  return (
    <header className="h-[72px] flex flex-shrink-0 items-center justify-between px-8 border-b border-subtle z-20 bg-canvas/80 backdrop-blur-sm">
      <div className="flex items-center text-body-sm text-secondary">
        <span>Overview</span>
        <span className="mx-3 text-tertiary">/</span>
        <span className="text-primary font-medium">{formattedPath}</span>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-3 p-1 px-2 rounded-xl hover:bg-surface-raised transition-all cursor-pointer group border border-transparent hover:border-default">
          <div className="text-right hidden sm:block">
            <p className="text-body-sm text-primary font-medium group-hover:text-accent-glow transition-colors">{user?.display_name}</p>
            <p className="text-caption text-tertiary capitalize">{user?.role}</p>
          </div>
          <div className="w-[36px] h-[36px] rounded-full bg-surface-raised flex items-center justify-center text-body font-medium border border-default text-primary group-hover:shadow-glow-sm transition-all group-hover:border-accent-glow/50">
            {user?.display_name?.charAt(0) || 'U'}
          </div>
        </div>
        
        <div className="h-6 w-px bg-border-subtle mx-1"></div>

        <button 
          onClick={() => logout()}
          className="p-[6px] text-tertiary hover:text-danger-fg transition-colors rounded-md hover:bg-danger-bg"
          title="Logout"
        >
          <LogOut className="w-[18px] h-[18px]" strokeWidth={2} />
        </button>
      </div>
    </header>
  );
}
