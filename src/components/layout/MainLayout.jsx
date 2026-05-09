import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function MainLayout() {
  return (
    <div className="flex h-screen bg-canvas overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col relative w-full h-full text-primary bg-canvas">
        {/* Cosmic Glow exactly per Design System rule: Applied once, top-center */}
        <div className="absolute top-0 left-0 right-0 bottom-0 pointer-events-none opacity-100" style={{ backgroundImage: 'var(--glow-cosmic)' }} />
        
        <TopBar />
        <main className="flex-1 overflow-auto relative p-6 md:p-12 z-10 w-full max-w-[1440px] mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
