'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { api } from '../../../services/api';
import { HeartHandshake, AlertCircle, CalendarRange, Sparkles, RefreshCw } from 'lucide-react';

export default function SubstitutionsPage() {
  const [fairnessMetrics, setFairnessMetrics] = useState<any>(null);
  const [substitutions, setSubstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubstitution, setSelectedSubstitution] = useState<any>(null);
  const user = useAuthStore((state) => state.user);

  const fetchMetricsAndSubs = async () => {
    setLoading(true);
    try {
      const [metricsRes, subsRes] = await Promise.all([
        api.get('/substitutions/fairness'),
        api.get('/substitutions')
      ]);
      setFairnessMetrics(metricsRes.data);
      setSubstitutions(subsRes.data);
    } catch (err) {
      console.error('Error fetching substitutions data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && ['SCHOOL_ADMIN', 'PRINCIPAL'].includes(user.role)) {
      fetchMetricsAndSubs();
    } else if (user) {
      setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (user && !['SCHOOL_ADMIN', 'PRINCIPAL'].includes(user.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Access Denied</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">You do not have permission to view the substitution fairness ledger.</p>
      </div>
    );
  }

  const teacherCredits = fairnessMetrics?.teacherCredits || [];
  const fairnessScore = fairnessMetrics?.fairnessScore || 100;
  const stdDev = fairnessMetrics?.stdDev || 0;

  // Heuristic color gradient for fairness
  const getFairnessColor = (score: number) => {
    if (score >= 90) return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30';
    if (score >= 70) return 'text-amber-500 bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30';
    return 'text-red-500 bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/30';
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Substitution Coordinator</h1>
          <p className="text-xs text-slate-500 mt-0.5">Review workload balance ledgers, audit cover assignments, and inspect teacher credits.</p>
        </div>
        <button
          onClick={fetchMetricsAndSubs}
          className="flex items-center gap-2 bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-100 dark:hover:bg-zinc-700 text-indigo-600 dark:text-indigo-400 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-premium"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Logs
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* WORKLOAD DISTRIBUTION CHARTS */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 space-y-5 shadow-xs">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" /> Fairness Ledger
            </h2>
            <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${getFairnessColor(fairnessScore)}`}>
              Index: {fairnessScore}%
            </span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            The platform allocates substitutions to the free teacher with the lowest credit balance (1 credit earned per coverage). A lower credit standard deviation denotes a more even distribution.
          </p>

          <div className="bg-slate-50 dark:bg-zinc-850/30 p-3.5 rounded-lg border border-slate-100 dark:border-zinc-800/40 grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-[10px] uppercase font-medium text-slate-400">Total Teachers</p>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mt-0.5">{teacherCredits.length}</h3>
            </div>
            <div>
              <p className="text-[10px] uppercase font-medium text-slate-400">Std Dev (&sigma;)</p>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white mt-0.5">{stdDev.toFixed(2)}</h3>
            </div>
          </div>

          {/* Simple Visual Credits Meter */}
          <div className="space-y-3 pt-1">
            <h4 className="font-medium text-[11px] text-slate-400 uppercase tracking-wider">Teacher Credit Balances</h4>
            {teacherCredits.length === 0 ? (
              <p className="text-slate-400 text-xs text-center py-2">No teacher credit metrics available.</p>
            ) : (
              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {teacherCredits.map((item: any, idx: number) => {
                  // Determine max credits for sizing bars
                  const maxVal = Math.max(...teacherCredits.map((c: any) => c.credits), 1);
                  const pct = Math.round((item.credits / maxVal) * 100);
                  return (
                    <div key={idx} className="space-y-1 text-xs">
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-700 dark:text-zinc-300">{item.name}</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">{item.credits} Credits</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-indigo-500 rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ACTIVE SUBSTITUTION ASSIGNMENTS TABLE */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-indigo-600" /> Active Allocations
          </h2>

          {substitutions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <CalendarRange className="h-10 w-10 text-gray-400 mb-2" />
              <p className="font-semibold text-gray-900 dark:text-white">Registry Empty</p>
              <p className="text-sm mt-1">No substitution assignments are currently active.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Absent Teacher</th>
                    <th className="pb-3">Substitute</th>
                    <th className="pb-3">Slot Details</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                  {substitutions.map((sub) => {
                    const absTeacherUser = sub.teacherId as any;
                    const subTeacher = sub.substituteId as any;
                    const classObj = sub.classId as any;

                    return (
                      <tr 
                        key={sub._id}
                        onClick={() => setSelectedSubstitution(sub)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-4 text-gray-900 dark:text-white font-medium">
                          {new Date(sub.date).toLocaleDateString()}
                        </td>
                        <td className="py-4 text-gray-500 font-semibold">
                          {(absTeacherUser?.userId as any)?.name || absTeacherUser?.employeeId}
                        </td>
                        <td className="py-4 text-gray-550">
                          {(subTeacher?.userId as any)?.name || subTeacher?.employeeId}
                        </td>
                        <td className="py-4 text-gray-500">
                          Class {classObj ? `${classObj.grade}${classObj.section}` : 'N/A'}{' '}
                          <span className="text-[10px] text-gray-400">P{sub.periodIndex + 1}</span>
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex flex-col items-end">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              sub.status === 'ACCEPTED' ? 'bg-green-50 text-green-700 dark:bg-green-950/20' :
                              sub.status === 'REFUSED' ? 'bg-red-50 text-red-750 dark:bg-red-950/20' :
                              'bg-amber-50 text-amber-700 dark:bg-amber-950/20'
                            }`}>
                              {sub.status}
                            </span>
                            {sub.status === 'REFUSED' && sub.refusalReason && (
                              <span className="text-[9px] text-red-500 font-semibold mt-1 flex items-center gap-1">
                                <AlertCircle className="h-2.5 w-2.5" /> {sub.refusalReason}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* SUBSTITUTION DETAIL MODAL */}
      {selectedSubstitution && (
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
                  <HeartHandshake className="h-5 w-5 text-indigo-600" /> Substitution Details
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Comprehensive view of the cover assignment.</p>
              </div>
              <button 
                onClick={() => setSelectedSubstitution(null)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-2 bg-gray-50 dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider mb-1">Date</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">{new Date(selectedSubstitution.date).toLocaleDateString()}</p>
                </div>
                <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800">
                  <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider mb-1">Period & Class</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    Period {selectedSubstitution.periodIndex + 1} — Class {(selectedSubstitution.classId as any)?.grade}{(selectedSubstitution.classId as any)?.section}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-red-50/50 dark:bg-red-950/10 p-4 rounded-xl border border-red-100 dark:border-red-900/20">
                  <p className="text-[10px] uppercase text-red-600 dark:text-red-400 font-semibold tracking-wider mb-1">Absent Teacher</p>
                  <p className="text-sm font-bold text-red-900 dark:text-red-100">
                    {((selectedSubstitution.teacherId as any)?.userId as any)?.name || (selectedSubstitution.teacherId as any)?.employeeId}
                  </p>
                  <p className="text-xs text-red-700/70 dark:text-red-400/70 mt-0.5">ID: {(selectedSubstitution.teacherId as any)?.employeeId}</p>
                </div>
                <div className="bg-emerald-50/50 dark:bg-emerald-950/10 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/20">
                  <p className="text-[10px] uppercase text-emerald-600 dark:text-emerald-400 font-semibold tracking-wider mb-1">Substitute Teacher</p>
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
                    {((selectedSubstitution.substituteId as any)?.userId as any)?.name || (selectedSubstitution.substituteId as any)?.employeeId}
                  </p>
                  <p className="text-xs text-emerald-700/70 dark:text-emerald-400/70 mt-0.5">ID: {(selectedSubstitution.substituteId as any)?.employeeId}</p>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-800 relative">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider">Assignment Status</p>
                  
                  {/* Small Stamp overlaying the status */}
                  {selectedSubstitution.status === 'ACCEPTED' ? (
                    <div 
                      className="absolute right-2 top-0 pointer-events-none z-50"
                      style={{
                        animation: 'stamp-in-small 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
                        opacity: 0
                      }}
                    >
                      <img src="/stamp-approved.png?v=2" alt="Approved Stamp" className="w-24 h-24 object-contain" />
                    </div>
                  ) : (
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                      selectedSubstitution.status === 'REFUSED' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                    }`}>
                      {selectedSubstitution.status}
                    </span>
                  )}
                </div>
                
                {selectedSubstitution.status === 'REFUSED' && selectedSubstitution.refusalReason && (
                  <div className="bg-red-50 dark:bg-red-950/20 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                    <p className="text-xs font-semibold text-red-800 dark:text-red-300 flex items-center gap-1.5 mb-1">
                      <AlertCircle className="h-3.5 w-3.5" /> Refusal Reason
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400/80">{selectedSubstitution.refusalReason}</p>
                  </div>
                )}
                
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-zinc-800 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium">Credits Allocated</span>
                  <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">+{selectedSubstitution.creditEarned}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
