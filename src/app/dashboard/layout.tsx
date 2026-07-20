'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import {
  GraduationCap,
  LayoutDashboard,
  Sliders,
  CalendarDays,
  FileBadge2,
  CalendarCheck,
  BarChart3,
  LogOut,
  Menu,
  X,
  UserCheck,
  ChevronLeft
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('sidebar-collapsed');
    if (saved === 'true') {
      setIsCollapsed(true);
    }
  }, []);

  const toggleCollapse = () => {
    const nextVal = !isCollapsed;
    setIsCollapsed(nextVal);
    localStorage.setItem('sidebar-collapsed', String(nextVal));
  };

  useEffect(() => {
    if (mounted && !token) {
      router.push('/');
    }
  }, [token, mounted, router]);

  if (!mounted || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-zinc-950">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const handleLogout = () => {
    clearAuth();
    router.push('/');
  };

  // Sidebar navigation options customized for each role
  const menuItems = [
    {
      name: 'Overview',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']
    },
    {
      name: 'School Configuration',
      path: '/dashboard/config',
      icon: Sliders,
      roles: ['SCHOOL_ADMIN']
    },
    {
      name: 'Interactive Timetable',
      path: '/dashboard/timetable',
      icon: CalendarDays,
      roles: ['SCHOOL_ADMIN', 'PRINCIPAL']
    },
    {
      name: 'Leave Management',
      path: '/dashboard/leaves',
      icon: FileBadge2,
      roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']
    },
    {
      name: 'Substitution Fairness',
      path: '/dashboard/substitutions',
      icon: CalendarCheck,
      roles: ['SCHOOL_ADMIN', 'PRINCIPAL']
    }
  ];

  const roleLabels = {
    SCHOOL_ADMIN: 'School Admin',
    PRINCIPAL: 'Principal',
    TEACHER: 'Teacher'
  };

  const activeLinkClass = 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20';
  const inactiveLinkClass = 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-gray-900 dark:hover:text-white';

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-zinc-950 font-sans text-gray-800 dark:text-zinc-100">
      {/* MOBILE SIDEBAR TRIGGER */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-md"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* SIDEBAR PANEL */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-white dark:bg-zinc-900 border-r border-gray-200 dark:border-zinc-800 flex flex-col justify-between transition-all duration-300 transform lg:translate-x-0 ${
          isCollapsed ? 'lg:w-20 p-4' : 'lg:w-60 p-5'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} w-60`}
      >
        {/* COLLAPSE/EXPAND TOGGLE BUTTON FOR DESKTOP */}
        <button
          onClick={toggleCollapse}
          className="hidden lg:flex absolute top-6 -right-3 z-50 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-full p-1 shadow-md hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-500 hover:text-gray-900 transition-all duration-300 cursor-pointer items-center justify-center"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          <ChevronLeft className={`h-4 w-4 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} />
        </button>

        <div className="space-y-8">
          {/* Logo brand */}
          <div className={`flex items-center gap-3 ${isCollapsed ? 'lg:justify-center' : ''}`}>
            <div className="bg-indigo-600 p-2 rounded-xl text-white shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className={`transition-opacity duration-200 ${isCollapsed ? 'lg:hidden' : 'block'}`}>
              <span className="font-bold text-lg tracking-tight">TIMETABLE</span>
              <span className="font-extralight text-indigo-500 text-lg ml-0.5 font-outfit">AI</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {menuItems
              .filter((item) => item.roles.includes(user.role))
              .map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.path;
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      router.push(item.path);
                      setSidebarOpen(false);
                    }}
                    className={`group relative w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-premium ${
                      isActive ? activeLinkClass : inactiveLinkClass
                    } ${isCollapsed ? 'lg:justify-center lg:px-0' : 'lg:justify-start lg:px-4'}`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className={`transition-opacity duration-200 whitespace-nowrap ${isCollapsed ? 'lg:hidden' : 'block'}`}>
                      {item.name}
                    </span>
                    {/* Tooltip for collapsed state */}
                    {isCollapsed && (
                      <div className="tooltip-content">
                        {item.name}
                      </div>
                    )}
                  </button>
                );
              })}
          </nav>
        </div>

        {/* User profile section */}
        <div className={`space-y-4 pt-4 border-t border-gray-200 dark:border-zinc-800 ${isCollapsed ? 'lg:items-center' : ''}`}>
          <div className={`group relative flex items-center gap-3 ${isCollapsed ? 'lg:justify-center w-full' : ''}`}>
            <div className="bg-indigo-100 dark:bg-zinc-800 p-2.5 rounded-xl text-indigo-600 dark:text-indigo-400 shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className={`min-w-0 ${isCollapsed ? 'lg:hidden' : 'block'}`}>
              <p className="font-semibold text-sm truncate">{user.name}</p>
              <span className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-indigo-550/10 text-indigo-600 dark:text-indigo-400 border border-indigo-550/20">
                {roleLabels[user.role]}
              </span>
            </div>
            {/* Tooltip for collapsed state */}
            {isCollapsed && (
              <div className="tooltip-content">
                {user.name} ({roleLabels[user.role]})
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className={`group relative w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-premium ${
              isCollapsed ? 'lg:justify-center lg:px-0' : 'lg:justify-start lg:px-4'
            }`}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span className={`transition-opacity duration-200 ${isCollapsed ? 'lg:hidden' : 'block'}`}>Sign Out</span>
            {/* Tooltip for collapsed state */}
            {isCollapsed && (
              <div className="tooltip-content">
                Sign Out
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* MAIN VIEW AREA */}
      <main className={`flex-1 p-6 lg:p-10 pt-16 lg:pt-10 overflow-y-auto transition-all duration-300 ${
        isCollapsed ? 'lg:ml-20' : 'lg:ml-60'
      }`}>
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
