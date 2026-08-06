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
  const [selectedLeave, setSelectedLeave] = useState<any>(null);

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
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                      {user?.role !== 'TEACHER' && <th className="pb-3 pr-6 font-semibold">Teacher</th>}
                      <th className="pb-3 pr-6 font-semibold">Dates</th>
                      <th className="pb-3 pr-6 font-semibold">Category</th>
                      <th className="pb-3 pr-6 font-semibold w-1/3">Reason</th>
                      <th className="pb-3 pl-6 text-right font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                    {leaves.map((leave) => (
                      <tr 
                        key={leave._id}
                        onClick={() => setSelectedLeave(leave)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        {user?.role !== 'TEACHER' && (
                          <td className="py-4 pr-6 font-semibold text-slate-900 dark:text-white">
                            {(leave.teacherId?.userId as any)?.name || leave.teacherId?.employeeId || 'Staff'}
                          </td>
                        )}
                        <td className="py-4 pr-6 text-slate-500 font-medium">
                          {new Date(leave.startDate).toLocaleDateString()} - {new Date(leave.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-4 pr-6 text-slate-500">
                          <span className="bg-slate-100 dark:bg-zinc-800 px-2 py-1 rounded text-xs font-medium">
                            {leave.type}
                          </span>
                        </td>
                        <td className="py-4 pr-6 text-slate-500 max-w-[200px] truncate" title={leave.reason}>{leave.reason}</td>
                        <td className="py-4 pl-6 text-right">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold ${
                            leave.status === 'APPROVED' ? 'bg-green-50 text-green-700 dark:bg-green-950/20' :
                            leave.status === 'REJECTED' ? 'bg-red-50 text-red-700 dark:bg-red-950/20' :
                            'bg-amber-50 text-amber-700 dark:bg-amber-950/20'
                          }`}>
                            {leave.status === 'APPROVED' ? <CheckCircle2 className="h-3.5 w-3.5" /> :
                             leave.status === 'REJECTED' ? <XCircle className="h-3.5 w-3.5" /> :
                             <Clock className="h-3.5 w-3.5" />}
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

      {/* LEAVE DETAIL MODAL */}
      {selectedLeave && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <style>{`
            @keyframes stamp-in-small {
              0% { opacity: 0; transform: scale(3) rotate(-35deg); filter: drop-shadow(0 0 20px rgba(16,185,129,0)); }
              20% { opacity: 1; transform: scale(2) rotate(-25deg); filter: drop-shadow(0 20px 20px rgba(16,185,129,0.3)); }
              60% { transform: scale(0.9) rotate(-10deg); filter: drop-shadow(0 4px 6px rgba(16,185,129,0.2)); }
              80% { transform: scale(1.1) rotate(-20deg); filter: drop-shadow(0 8px 12px rgba(16,185,129,0.25)); }
              100% { opacity: 1; transform: scale(1) rotate(-15deg); filter: drop-shadow(0 5px 8px rgba(16,185,129,0.2)); }
            }
          `}</style>
          <div className="relative bg-white dark:bg-zinc-950 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-200 dark:border-zinc-800">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50 dark:bg-zinc-900/50">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <FileBadge2 className="h-5 w-5 text-indigo-600" /> Leave Details
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Comprehensive view of the leave application.</p>
              </div>
              <button 
                onClick={() => setSelectedLeave(null)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-2 bg-gray-50 dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider mb-1">Dates</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {new Date(selectedLeave.startDate).toLocaleDateString()} - {new Date(selectedLeave.endDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider mb-1">Category</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {selectedLeave.type} Leave
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="bg-indigo-50/50 dark:bg-indigo-950/10 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/20">
                  <p className="text-[10px] uppercase text-indigo-600 dark:text-indigo-400 font-semibold tracking-wider mb-1">Teacher Information</p>
                  <p className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
                    {(selectedLeave.teacherId?.userId as any)?.name || selectedLeave.teacherId?.employeeId || 'Staff'}
                  </p>
                  <p className="text-xs text-indigo-700/70 dark:text-indigo-400/70 mt-0.5">ID: {selectedLeave.teacherId?.employeeId}</p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800">
                <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider mb-2">Reason</p>
                <p className="text-sm text-slate-700 dark:text-zinc-300">{selectedLeave.reason}</p>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800 relative">
                <div className="flex justify-between items-center">
                  <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider">Leave Status</p>
                  
                  {/* Small Stamp overlaying the status */}
                  {selectedLeave.status === 'APPROVED' ? (
                    <div 
                      className="absolute right-2 -top-6 pointer-events-none z-50"
                      style={{
                        animation: 'stamp-in-small 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
                        opacity: 0
                      }}
                    >
                      <img src="/stamp-approved.png?v=2" alt="Approved Stamp" className="w-24 h-24 object-contain" />
                    </div>
                  ) : (
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                      selectedLeave.status === 'REJECTED' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                    }`}>
                      {selectedLeave.status}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
