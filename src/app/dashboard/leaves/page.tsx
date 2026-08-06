'use client';

import { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { useAuthStore } from '../../../store/authStore';
import { useToast } from '../../../context/ToastContext';
import { FileBadge2, CheckCircle2, XCircle, Clock, Plus, HelpCircle } from 'lucide-react';

export default function LeavesPage() {
  const user = useAuthStore((state) => state.user);
  const { toast } = useToast();
  
  const [leaves, setLeaves] = useState<any[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Forms
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      if (user?.role === 'TEACHER') {
        // Teacher dashboard handles history & tracker
        const res = await api.get('/teachers/dashboard');
        setLeaves(res.data.leaveHistory || []);
      } else {
        // Principal/Admin reviews all pending and historical leaves
        const [pendingRes, allRes] = await Promise.all([
          api.get('/leaves/pending'),
          api.get('/leaves') // Sweep all historical leaves
        ]);
        setPendingLeaves(pendingRes.data);
        setLeaves(allRes.data);
      }
    } catch (err) {
      console.error('Error loading leaves', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [user]);

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess('');
    try {
      await api.post('/leaves/apply', {
        startDate,
        endDate,
        type: leaveType,
        reason
      });
      toast.success('Leave request filed successfully.');
      setStartDate('');
      setEndDate('');
      setReason('');
      fetchLeaves();
    } catch (err: any) {
      toast.error('Failed to file leave: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewLeave = async (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.post(`/leaves/review/${leaveId}`, { status });
      toast.success(`Leave request ${status.toLowerCase()} successfully.`);
      fetchLeaves();
    } catch (err: any) {
      toast.error('Failed to review leave: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Leave Coordinator</h1>
        <p className="text-xs text-slate-500 mt-0.5">Submit leaves, review approval statuses, and verify substitution assignments.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* TEACHER LEAVE SUBMISSION PANEL */}
        {user?.role === 'TEACHER' && (
          <form onSubmit={handleApplyLeave} className="lg:col-span-4 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-5 space-y-3.5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white flex items-center gap-2 mb-1">
              <Plus className="h-4 w-4 text-indigo-600" /> File Leave Request
            </h2>

            {success && (
              <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 p-2.5 rounded-xl text-xs border border-emerald-200 dark:border-emerald-900/30">
                {success}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Leave Type</label>
              <select
                value={leaveType} onChange={(e) => setLeaveType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="CASUAL">Casual Leave</option>
                <option value="SICK">Sick Leave</option>
                <option value="EMERGENCY">Emergency Leave</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Start Date</label>
                <input
                  type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 dark:border-zinc-700 bg-transparent text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">End Date</label>
                <input
                  type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-200 dark:border-zinc-700 bg-transparent text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Reason for Absence</label>
              <textarea
                required placeholder="Brief explanation" value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
                className="w-full px-3 py-2 border border-slate-200 dark:border-zinc-700 bg-transparent text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            <button
              type="submit" disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-3.5 rounded-xl text-xs shadow-xs transition-premium"
            >
              {submitting ? 'Filing request...' : 'File Leave'}
            </button>
          </form>
        )}

        {/* REVIEW PIPELINE FOR PRINCIPAL */}
        {user?.role !== 'TEACHER' && (
          <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-5 space-y-3.5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-1 flex items-center gap-2">
              <Clock className="h-4 w-4 text-indigo-600" /> Pending Review
            </h2>
            {pendingLeaves.length === 0 ? (
              <p className="text-slate-400 text-xs py-6 text-center">No pending leave requests found.</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {pendingLeaves.map((leave) => (
                  <div key={leave._id} className="bg-slate-50 dark:bg-zinc-800/20 p-3.5 rounded-xl border border-slate-100 dark:border-zinc-800/40 text-xs space-y-1.5">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-800 dark:text-white">Teacher: {(leave.teacherId?.userId as any)?.name || leave.teacherId?.employeeId}</span>
                      <span className="bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 px-2 py-0.5 rounded text-[10px] uppercase font-medium">{leave.type}</span>
                    </div>
                    <p className="text-slate-500">Dates: {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}</p>
                    <p className="text-slate-500 max-w-xs">{leave.reason}</p>
                    <div className="flex gap-2 pt-2 border-t border-slate-200/50 dark:border-zinc-800/50">
                      <button
                        onClick={() => handleReviewLeave(leave._id, 'APPROVED')}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-1.5 px-3 rounded text-[10px] transition-premium"
                      >
                        Approve Leave
                      </button>
                      <button
                        onClick={() => handleReviewLeave(leave._id, 'REJECTED')}
                        className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 font-medium py-1.5 px-3 rounded text-[10px] transition-premium"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* LEAVE LOG LIST COLUMN */}
        <div className={user?.role === 'TEACHER' ? 'lg:col-span-8' : 'lg:col-span-7'}>
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <FileBadge2 className="h-4 w-4 text-indigo-600" /> Leave Logs
            </h2>
            {loading ? (
              <div className="flex justify-center py-10">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
              </div>
            ) : leaves.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-10">No leaves logged in the registry.</p>
            ) : (
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                      {user?.role !== 'TEACHER' && <th className="pb-3">Teacher</th>}
                      <th className="pb-3">Dates</th>
                      <th className="pb-3">Category</th>
                      <th className="pb-3">Reason</th>
                      <th className="pb-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                    {leaves.map((leave) => (
                      <tr key={leave._id}>
                        {user?.role !== 'TEACHER' && (
                          <td className="py-4 font-semibold text-slate-900 dark:text-white">
                            {(leave.teacherId?.userId as any)?.name || leave.teacherId?.employeeId || 'Staff'}
                          </td>
                        )}
                        <td className="py-4 text-slate-500">
                          {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-4 text-slate-500">{leave.type}</td>
                        <td className="py-4 text-slate-500 max-w-xs truncate">{leave.reason}</td>
                        <td className="py-4 text-right">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-xl text-xs font-semibold ${
                            leave.status === 'APPROVED' ? 'bg-green-50 text-green-700 dark:bg-green-950/20' :
                            leave.status === 'REJECTED' ? 'bg-red-50 text-red-700 dark:bg-red-950/20' :
                            'bg-amber-50 text-amber-700 dark:bg-amber-950/20'
                          }`}>
                            {leave.status === 'APPROVED' ? <CheckCircle2 className="h-3 w-3" /> :
                             leave.status === 'REJECTED' ? <XCircle className="h-3 w-3" /> :
                             <Clock className="h-3 w-3" />}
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
      </div>
    </div>
  );
}
