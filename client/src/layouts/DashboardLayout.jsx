import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

const DashboardLayout = ({ children, hideSidebar = false }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const showSidebar = Boolean(user) && !hideSidebar;

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="flex flex-col min-h-screen text-slate-100">
      <Navbar onToggleSidebar={toggleSidebar} showSidebarToggle={showSidebar} />

      <div className="flex flex-1 relative">
        {showSidebar && <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />}

        {showSidebar && sidebarOpen && (
          <div
            onClick={closeSidebar}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-20 md:hidden"
          />
        )}

        <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
