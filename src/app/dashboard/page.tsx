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
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveSuccess, setLeaveSuccess] = useState('');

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

  // Leave submit handler for Teacher
  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeaveLoading(true);
    setLeaveSuccess('');
    try {
      await api.post('/leaves/apply', {
        startDate,
        endDate,
        type: leaveType,
        reason
      });
      setLeaveSuccess('Leave application submitted successfully!');
      setStartDate('');
      setEndDate('');
      setReason('');
      loadDashboardData();
    } catch (err) {
      console.error('Error applying for leave', err);
    } finally {
      setLeaveLoading(false);
    }
  };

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

      {/* Grid: Left Column (Timetable), Right Column (Apply Leave & Substitute tracking) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* PERSONAL SCHEDULE */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4">My Weekly Schedule</h2>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed min-w-[600px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-850 text-slate-400 text-xs font-medium uppercase">
                    <th className="pb-3 text-left w-20">Day</th>
                    {periods.map((p) => (
                      <th key={p} className="pb-3 text-center">P{p + 1}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
                  {days.map((day) => (
                    <tr key={day} className="text-xs">
                      <td className="py-3 font-semibold text-slate-800 dark:text-white">{day.substring(0, 3)}</td>
                      {periods.map((p) => {
                        const slot = getSlotDetails(day, p);
                        return (
                          <td key={p} className="py-2 px-1">
                            {slot ? (
                              <div className="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 p-2 rounded-lg text-center space-y-0.5">
                                <p className="font-semibold text-indigo-700 dark:text-indigo-400">{slot.className}</p>
                                <p className="text-[10px] text-slate-400 truncate">{slot.isLab ? 'Lab Session' : 'Theory'}</p>
                              </div>
                            ) : (
                              <div className="bg-slate-50 dark:bg-zinc-800/20 border border-dashed border-slate-200 dark:border-zinc-800 p-2 rounded-lg text-center text-[10px] text-slate-400">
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

          {/* MY LEAVE HISTORY SUMMARY */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4">My Leave History</h2>
            {leaveHistory.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-4">You have not applied for any leaves this year.</p>
            ) : (
              <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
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
                        <td className="py-2.5 text-slate-500 max-w-[200px] truncate">{leave.reason}</td>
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
        </div>

        {/* APPLY LEAVE & SUBSTITUTION ASSIGNMENTS TRACKER */}
        <div className="lg:col-span-4 space-y-6">
          {/* LEAVE APPLY WIDGET */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-600" /> Apply for Leave
            </h2>

            {leaveSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 p-2.5 rounded-lg text-xs mb-3 border border-emerald-200 dark:border-emerald-900/30">
                {leaveSuccess}
              </div>
            )}

            <form onSubmit={handleApplyLeave} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                >
                  <option value="CASUAL">Casual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="EMERGENCY">Emergency Leave</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Reason / Description
                </label>
                <textarea
                  required
                  placeholder="State the reason for leave"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2.5}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              <button
                type="submit"
                disabled={leaveLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-3.5 rounded-lg shadow-xs transition-premium disabled:opacity-50 text-xs"
              >
                {leaveLoading ? 'Submitting...' : 'Submit Request'}
              </button>
            </form>
          </div>

          {/* SUBSTITUTION TRACKER WIDGET */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-2">Substitution Tracker</h2>
            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              When your leaves are approved, check here to verify which substitute teachers have been allotted to cover your class slots.
            </p>

            {substitutionsForMyLeaves.length === 0 ? (
              <div className="bg-slate-50 dark:bg-zinc-800/10 border border-dashed border-slate-200 dark:border-zinc-800 p-3 rounded-lg text-center text-xs text-slate-400">
                No active substitutions tracked.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {substitutionsForMyLeaves.map((sub: any) => (
                  <div key={sub.id} className="bg-slate-50 dark:bg-zinc-800/20 border border-slate-100 dark:border-zinc-800/60 p-2.5 rounded-lg text-xs space-y-1">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-800 dark:text-white">Class {sub.className}</span>
                      <span className="text-indigo-600 dark:text-indigo-400">Period {sub.periodIndex + 1}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Date: {new Date(sub.date).toLocaleDateString()}</span>
                      <span>Day: {sub.dayOfWeek.substring(0, 3)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-slate-200/50 dark:border-zinc-800/50">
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
