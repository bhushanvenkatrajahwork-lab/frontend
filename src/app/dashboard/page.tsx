'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import {
  Users,
  Grid3X3,
  CalendarRange,
  Layers,
  Activity,
  HeartHandshake,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ClipboardList,
  Plus
} from 'lucide-react';

export default function DashboardOverview() {
  const user = useAuthStore((state) => state.user);
  
  // States for Admin/Principal
  const [stats, setStats] = useState<any>(null);
  const [pendingLeaves, setPendingLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // States for Teacher
  const [teacherData, setTeacherData] = useState<any>(null);

  // Fetch dashboards based on roles
  const loadDashboardData = async () => {
    setLoading(true);
    try {
      if (user?.role === 'SCHOOL_ADMIN') {
        const [teachers, classes, rooms, labs, subjects] = await Promise.all([
          api.get('/teachers'),
          api.get('/config/classes'),
          api.get('/config/rooms'),
          api.get('/config/labs'),
          api.get('/config/subjects')
        ]);
        setStats({
          teachers: teachers.data.length,
          classes: classes.data.length,
          rooms: rooms.data.length,
          labs: labs.data.length,
          subjects: subjects.data.length
        });
      } else if (user?.role === 'PRINCIPAL') {
        const [analyticsRes, pendingRes, fairnessRes] = await Promise.all([
          api.get('/analytics/principal'),
          api.get('/leaves/pending'),
          api.get('/substitutions/fairness')
        ]);
        setStats({
          analytics: analyticsRes.data,
          fairness: fairnessRes.data
        });
        setPendingLeaves(pendingRes.data);
      } else if (user?.role === 'TEACHER') {
        const res = await api.get('/teachers/dashboard');
        setTeacherData(res.data);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadDashboardData();
  }, [user]);

  // Leave approval handler for Principal
  const handleReviewLeave = async (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.post(`/leaves/review/${leaveId}`, { status });
      // Reload page data
      loadDashboardData();
    } catch (err) {
      console.error('Error reviewing leave', err);
    }
  };

  // Teacher form is now in Leaves page

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // ===================================================
  // 1. SCHOOL ADMIN VIEW
  // ===================================================
  if (user?.role === 'SCHOOL_ADMIN') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Admin Hub</h1>
          <p className="text-xs text-slate-500 mt-0.5">Configure and manage your school settings, parameters, and classes.</p>
        </div>

        {/* Counts summary grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Teachers</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">{stats?.teachers || 0}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Grid3X3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Classes</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">{stats?.classes || 0}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Rooms & Labs</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">
                {(stats?.rooms || 0) + (stats?.labs || 0)}
              </h3>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <CalendarRange className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Subjects</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">{stats?.subjects || 0}</h3>
            </div>
          </div>
        </div>

        {/* Quick config directions */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-800 dark:text-white">Onboarding Checklist</h2>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">1</div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Define Departments & Subjects</h4>
                <p className="text-gray-500 text-sm mt-0.5">Create subjects and map them into school departments (e.g. Science, Mathematics).</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">2</div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Onboard Teaching Staff</h4>
                <p className="text-gray-500 text-sm mt-0.5">Register teachers and specify their maximum teaching hours and availability constraints.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">3</div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Configure Classrooms & Laboratories</h4>
                <p className="text-gray-500 text-sm mt-0.5">Onboard classrooms and specialized labs (Physics, Chemistry, Computer).</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400 shrink-0">4</div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Register Classes & Requirements</h4>
                <p className="text-gray-500 text-sm mt-0.5">Create grade sections (e.g. 6A, 10B) and assign the required weekly subjects and teaching staff.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===================================================
  // 2. PRINCIPAL VIEW
  // ===================================================
  if (user?.role === 'PRINCIPAL') {
    const analytics = stats?.analytics;
    const fairness = stats?.fairness;
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Principal Board</h1>
            <p className="text-xs text-slate-500 mt-0.5">Review operational analytics, workload fairness, and leave pipelines.</p>
          </div>
          <div className="bg-indigo-650/10 text-indigo-600 dark:text-indigo-400 border border-indigo-650/20 px-3.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-medium">
            <HeartHandshake className="h-4 w-4" />
            Fairness Index: {fairness?.fairnessScore || 100}%
          </div>
        </div>

        {/* Analytics counts summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Leave Applications</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">{analytics?.leaves?.total || 0}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Substitutions Handled</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">{analytics?.substitutions?.total || 0}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-center gap-4 shadow-xs">
            <div className="bg-indigo-50 dark:bg-zinc-800 p-2.5 rounded-lg text-indigo-600 dark:text-indigo-400">
              <Grid3X3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Classroom Utilization</p>
              <h3 className="text-xl font-semibold mt-0.5 text-slate-800 dark:text-white">{analytics?.utilization?.classrooms || 0}%</h3>
            </div>
          </div>
        </div>

        {/* PENDING LEAVE PIPELINE BLOCK */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Leave Approval Pipeline</h2>
          
          {pendingLeaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-500">
              <CheckCircle className="h-8 w-8 text-emerald-500 mb-2" />
              <p className="font-semibold text-slate-800 dark:text-white text-sm">Pipeline Clear</p>
              <p className="text-xs mt-0.5">No pending leaves currently await your review.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-400 text-xs font-medium uppercase">
                    <th className="pb-3">Teacher ID</th>
                    <th className="pb-3">Leave Type</th>
                    <th className="pb-3">Dates</th>
                    <th className="pb-3">Reason</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
                  {pendingLeaves.map((leave) => (
                    <tr key={leave._id} className="text-sm">
                      <td className="py-3 font-medium text-slate-800 dark:text-white">
                        {leave.teacherId?.employeeId}
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          leave.type === 'SICK' ? 'bg-red-50 text-red-600 dark:bg-red-950/20' :
                          leave.type === 'CASUAL' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20' :
                          'bg-amber-50 text-amber-600 dark:bg-amber-950/20'
                        }`}>
                          {leave.type}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500 text-xs">
                        {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-slate-500 text-xs max-w-xs truncate">{leave.reason}</td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          onClick={() => handleReviewLeave(leave._id, 'APPROVED')}
                          className="bg-indigo-650/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-650/20 px-3 py-1.5 rounded-lg text-xs font-medium transition-premium"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReviewLeave(leave._id, 'REJECTED')}
                          className="bg-red-55/10 text-red-600 hover:bg-red-55/20 px-3 py-1.5 rounded-lg text-xs font-medium transition-premium"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ===================================================
  // 3. TEACHER DASHBOARD VIEW (Strict Privacy)
  // ===================================================
  const profile = teacherData?.profile;
  const timetable = teacherData?.timetable || [];
  const leaveHistory = teacherData?.leaveHistory || [];
  const substitutionsForMyLeaves = teacherData?.substitutionsForMyLeaves || [];

  // Group timetable slots by day
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [0, 1, 2, 3, 4, 5, 6, 7];

  const getSlotDetails = (day: string, periodIndex: number) => {
    return timetable.find((s: any) => s.dayOfWeek === day && s.periodIndex === periodIndex);
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-white">My Workstation</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage leaves, view assigned substitutes, and monitor your personal timetable.</p>
        </div>
        <div className="bg-indigo-50 dark:bg-zinc-800 px-3.5 py-1.5 rounded-lg flex items-center gap-2.5 border border-indigo-100 dark:border-zinc-700">
          <ClipboardList className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <div className="text-xs">
            <span className="text-slate-500">Substitution Credit Balance:</span>{' '}
            <strong className="font-semibold text-slate-800 dark:text-white">{profile?.credits || 0}</strong>
          </div>
        </div>
      </div>

      {/* Grid for Dashboard */}
      <div className="space-y-6">
        {/* PERSONAL SCHEDULE - FULL WIDTH */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4">My Weekly Schedule</h2>
          <div className="overflow-x-auto shadow-sm border border-slate-200 dark:border-zinc-800 rounded-xl">
            <table className="w-full table-fixed min-w-[800px] border-collapse text-xs">
              <thead>
                <tr className="text-slate-500 font-medium uppercase bg-slate-100/50 dark:bg-zinc-800/50">
                  <th className="py-4 text-center w-24 border border-slate-300 dark:border-zinc-600">Day</th>
                  {periods.map((p) => (
                    <th key={p} className="py-4 text-center border border-slate-300 dark:border-zinc-600">P{p + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((day) => (
                  <tr key={day}>
                    <td className="py-4 text-center font-bold text-slate-800 dark:text-white border border-slate-300 dark:border-zinc-600 bg-slate-50/20 dark:bg-zinc-800/10 align-middle">
                      {day.substring(0, 3)}
                    </td>
                    {periods.map((p) => {
                      const slot = getSlotDetails(day, p);
                      return (
                        <td key={p} className="p-2 border border-slate-300 dark:border-zinc-600 align-middle">
                          {slot ? (
                            <div className="bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 p-3 rounded-lg text-center flex flex-col justify-center min-w-0 space-y-1.5 min-h-[56px] shadow-[0_2px_4px_rgba(0,0,0,0.02)]">
                              <p className="font-bold text-indigo-700 dark:text-indigo-400 text-[11.5px] truncate">{slot.className?.replace('DEFAULT', '').trim()}</p>
                              <p className="text-[10px] text-slate-500 font-medium truncate">{slot.isLab ? 'Lab Session' : 'Theory'}</p>
                            </div>
                          ) : (
                            <div className="bg-slate-50/50 dark:bg-zinc-800/10 border border-dashed border-slate-300 dark:border-zinc-600 p-3 rounded-lg text-center text-[11px] text-slate-400 flex items-center justify-center min-h-[56px]">
                              Free
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* BOTTOM ROW: Leave History & Substitution Tracker */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* MY LEAVE HISTORY SUMMARY */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4">My Leave History</h2>
            {leaveHistory.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-4">You have not applied for any leaves this year.</p>
            ) : (
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-400 font-medium uppercase">
                      <th className="pb-2">Leave Dates</th>
                      <th className="pb-2">Type</th>
                      <th className="pb-2">Reason</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
                    {leaveHistory.map((leave: any) => (
                      <tr key={leave._id}>
                        <td className="py-2.5 text-slate-800 dark:text-white font-medium">
                          {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 text-slate-500">{leave.type}</td>
                        <td className="py-2.5 text-slate-500 max-w-[150px] truncate">{leave.reason}</td>
                        <td className="py-2.5">
                          <span className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded ${
                            leave.status === 'APPROVED' ? 'bg-green-50 text-green-700 dark:bg-green-950/20' :
                            leave.status === 'REJECTED' ? 'bg-red-50 text-red-700 dark:bg-red-950/20' :
                            'bg-amber-50 text-amber-700 dark:bg-amber-950/20'
                          }`}>
                            {leave.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* SUBSTITUTION TRACKER WIDGET */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs flex flex-col">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-2">Substitution Tracker</h2>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              When your leaves are approved, check here to verify which substitute teachers have been allotted to cover your class slots.
            </p>

            {substitutionsForMyLeaves.length === 0 ? (
              <div className="bg-slate-50 dark:bg-zinc-800/10 border border-dashed border-slate-200 dark:border-zinc-800 p-4 rounded-lg text-center text-xs text-slate-400 flex-1 flex items-center justify-center">
                No active substitutions tracked.
              </div>
            ) : (
              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2">
                {substitutionsForMyLeaves.map((sub: any) => (
                  <div key={sub.id} className="bg-slate-50 dark:bg-zinc-800/20 border border-slate-100 dark:border-zinc-800/60 p-3 rounded-lg text-xs space-y-1.5">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-800 dark:text-white">Class {sub.className}</span>
                      <span className="text-indigo-600 dark:text-indigo-400">Period {sub.periodIndex + 1}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Date: {new Date(sub.date).toLocaleDateString()}</span>
                      <span>Day: {sub.dayOfWeek.substring(0, 3)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1.5 border-t border-slate-200/50 dark:border-zinc-800/50">
                      <span className="text-slate-400">Substitute:</span>
                      <span className="font-medium text-slate-800 dark:text-white">
                        {sub.substituteTeacherName ? `Teacher ${sub.substituteTeacherName}` : 'Assigning...'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <span className="text-slate-400">Cover Status:</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        sub.status === 'ACCEPTED' ? 'bg-green-50 text-green-700 dark:bg-green-950/20' :
                        sub.status === 'REFUSED' ? 'bg-red-50 text-red-700 dark:bg-red-950/20' :
                        'bg-amber-50 text-amber-700 dark:bg-amber-950/20'
                      }`}>
                        {sub.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
