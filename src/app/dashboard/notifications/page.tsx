'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { api } from '../../../services/api';
import {
  Bell,
  CalendarCheck,
  CheckCircle,
  Clock,
  AlertTriangle,
  Info
} from 'lucide-react';
import { useToast } from '../../../context/ToastContext';

export default function NotificationsPage() {
  const user = useAuthStore((state) => state.user);
  const { showToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [substitutions, setSubstitutions] = useState<any[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/teachers/notifications');
      setNotifications(res.data.notifications || []);
      setSubstitutions(res.data.substitutions || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
      showToast('Error loading notifications', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'TEACHER') {
      loadData();
    } else if (user) {
      setLoading(false);
    }
  }, [user]);

  const handleAcceptSubstitution = async (substitutionId: string) => {
    try {
      await api.post(`/substitutions/respond/${substitutionId}`, { status: 'ACCEPTED' });
      showToast('Substitution accepted successfully', 'success');
      loadData();
    } catch (error: any) {
      console.error('Error accepting substitution:', error);
      showToast(error.response?.data?.message || 'Error accepting substitution', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (user && user.role !== 'TEACHER') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Access Denied</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">You do not have permission to view teacher notifications.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Notifications & Requests</h1>
        <p className="text-xs text-slate-500 mt-0.5">Manage your system alerts and pending substitution requests.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* SUBSTITUTIONS SECTION */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-indigo-500" />
              Substitution Requests
            </h2>
            <span className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {substitutions.length}
            </span>
          </div>

          {substitutions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-500 bg-slate-50 dark:bg-zinc-800/20 rounded-lg border border-dashed border-slate-200 dark:border-zinc-700">
              <CheckCircle className="h-8 w-8 text-emerald-500 mb-2 opacity-50" />
              <p className="font-medium text-sm">No Substitution Requests</p>
              <p className="text-xs mt-1 text-center max-w-xs">You do not have any pending or assigned substitutions at the moment.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {substitutions.map((sub) => (
                <div key={sub.id} className="bg-white dark:bg-zinc-850 border border-slate-200 dark:border-zinc-700 rounded-lg p-4 shadow-sm relative overflow-hidden">
                  <div className={`absolute top-0 left-0 w-1 h-full ${sub.status === 'PENDING' ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
                  
                  <div className="flex justify-between items-start mb-2 pl-2">
                    <div>
                      <h3 className="font-semibold text-slate-800 dark:text-white text-sm">
                        Class {sub.className}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" />
                        {sub.dayOfWeek.substring(0, 3)}, Period {sub.periodIndex + 1} ({new Date(sub.date).toLocaleDateString()})
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider ${
                      sub.status === 'PENDING' 
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    }`}>
                      {sub.status}
                    </span>
                  </div>
                  
                  <div className="pl-2 mt-3 text-xs text-slate-600 dark:text-slate-400">
                    <p>Requested to cover for <span className="font-medium text-slate-800 dark:text-slate-200">{sub.absentTeacherId?.name || 'an absent teacher'}</span>.</p>
                  </div>

                  {sub.status === 'PENDING' && (
                    <div className="mt-4 pl-2">
                      <button
                        onClick={() => handleAcceptSubstitution(sub.id)}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs py-2 px-4 rounded-lg transition-premium shadow-sm focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500"
                      >
                        Accept Substitution
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* GENERAL NOTIFICATIONS SECTION */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <Bell className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              General Notifications
            </h2>
            <span className="bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-slate-400 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {notifications.length}
            </span>
          </div>

          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-500 bg-slate-50 dark:bg-zinc-800/20 rounded-lg border border-dashed border-slate-200 dark:border-zinc-700">
              <Info className="h-8 w-8 text-slate-400 mb-2 opacity-50" />
              <p className="font-medium text-sm">All Caught Up!</p>
              <p className="text-xs mt-1 text-center">You have no new notifications.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {notifications.map((notif) => (
                <div key={notif._id} className={`p-3 rounded-lg border ${notif.read ? 'bg-white dark:bg-zinc-900 border-slate-100 dark:border-zinc-800' : 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-900/30'}`}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {notif.type === 'LEAVE' ? <Info className="h-4 w-4 text-blue-500" /> :
                       notif.type === 'TIMETABLE' ? <CalendarCheck className="h-4 w-4 text-emerald-500" /> :
                       <Bell className="h-4 w-4 text-slate-400" />}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-slate-800 dark:text-white">{notif.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{notif.message}</p>
                      <p className="text-[10px] text-slate-400 mt-2">
                        {new Date(notif.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
