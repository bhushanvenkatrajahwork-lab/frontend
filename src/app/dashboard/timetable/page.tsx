'use client';

import { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { Play, Calendar, AlertCircle, RotateCcw, ShieldCheck, HelpCircle } from 'lucide-react';

export default function TimetablePage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [timetable, setTimetable] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  
  // Generation triggers
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [term, setTerm] = useState('Term 1');
  const [semester, setSemester] = useState('Semester 1');
  
  const [generating, setGenerating] = useState(false);
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [clashList, setClashList] = useState<any[]>([]);
  const [successBanner, setSuccessBanner] = useState('');

  // Drag states
  const [draggingSlot, setDraggingSlot] = useState<{ dayOfWeek: string; periodIndex: number } | null>(null);

  const fetchClasses = async () => {
    try {
      const res = await api.get('/config/classes');
      setClasses(res.data);
      if (res.data.length > 0) {
        setSelectedClassId(res.data[0]._id);
      }
    } catch (err) {
      console.error('Error fetching classes', err);
    }
  };

  const fetchTimetableAndVersions = async (classId: string) => {
    if (!classId) return;
    setLoadingGrid(true);
    setErrorBanner('');
    setClashList([]);
    try {
      const ttRes = await api.get(`/timetable/class/${classId}`);
      setTimetable(ttRes.data);
      
      const vRes = await api.get(`/timetable/versions/${ttRes.data._id}`);
      setVersions(vRes.data);
    } catch (err: any) {
      setTimetable(null);
      setVersions([]);
    } finally {
      setLoadingGrid(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      fetchTimetableAndVersions(selectedClassId);
    }
  }, [selectedClassId]);

  // Trigger Generator
  const handleAutoGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setErrorBanner('');
    setSuccessBanner('');
    try {
      await api.post('/timetable/generate', { academicYear, term, semester, periodsPerDay: 8 });
      setSuccessBanner('Master timetables generated and validated successfully!');
      setTimeout(() => setSuccessBanner(''), 5000);
      if (selectedClassId) {
        fetchTimetableAndVersions(selectedClassId);
      }
    } catch (err: any) {
      setErrorBanner('Failed to generate timetable: ' + (err.response?.data?.message || err.message));
    } finally {
      setGenerating(false);
    }
  };

  // Restore snapshot version
  const handleRestoreVersion = async (versionId: string) => {
    try {
      await api.post('/timetable/restore', { versionId });
      setSuccessBanner('Timetable restored successfully!');
      setTimeout(() => setSuccessBanner(''), 4000);
      if (selectedClassId) {
        fetchTimetableAndVersions(selectedClassId);
      }
    } catch (err: any) {
      setErrorBanner('Failed to restore snapshot: ' + (err.response?.data?.message || err.message));
    }
  };

  // --- NATIVE DRAG & DROP SWAPPING LOGIC ---
  const handleDragStart = (e: React.DragEvent, dayOfWeek: string, periodIndex: number) => {
    setDraggingSlot({ dayOfWeek, periodIndex });
  };

  const handleDrop = async (e: React.DragEvent, targetDay: string, targetPeriod: number) => {
    e.preventDefault();
    if (!draggingSlot || !timetable) return;

    const sourceDay = draggingSlot.dayOfWeek;
    const sourcePeriod = draggingSlot.periodIndex;

    // Do nothing if dropped on the same slot
    if (sourceDay === targetDay && sourcePeriod === targetPeriod) {
      setDraggingSlot(null);
      return;
    }

    // Find source and target slot documents
    const sourceSlot = timetable.slots.find((s: any) => s.dayOfWeek === sourceDay && s.periodIndex === sourcePeriod);
    const targetSlot = timetable.slots.find((s: any) => s.dayOfWeek === targetDay && s.periodIndex === targetPeriod);

    setLoadingGrid(true);
    setErrorBanner('');
    setClashList([]);

    try {
      // 1. Swap first: Update source slot with target's content
      await api.put(`/timetable/slot/${timetable._id}`, {
        dayOfWeek: sourceDay,
        periodIndex: sourcePeriod,
        subjectId: targetSlot ? targetSlot.subjectId?._id : undefined,
        teacherId: targetSlot ? targetSlot.teacherId?._id : undefined,
        roomId: targetSlot ? targetSlot.roomId?._id : undefined,
        isLab: targetSlot ? targetSlot.isLab : false
      });

      // 2. Swap second: Update target slot with source's content
      await api.put(`/timetable/slot/${timetable._id}`, {
        dayOfWeek: targetDay,
        periodIndex: targetPeriod,
        subjectId: sourceSlot ? sourceSlot.subjectId?._id : undefined,
        teacherId: sourceSlot ? sourceSlot.teacherId?._id : undefined,
        roomId: sourceSlot ? sourceSlot.roomId?._id : undefined,
        isLab: sourceSlot ? sourceSlot.isLab : false
      });

      setSuccessBanner('Slots swapped and validated successfully!');
      setTimeout(() => setSuccessBanner(''), 3000);
      fetchTimetableAndVersions(selectedClassId);
    } catch (err: any) {
      // If validation fails, reload to revert visual drag states and display the clashes
      const errRes = err.response?.data;
      setErrorBanner(errRes?.message || 'Conflict detected. Swap is blocked.');
      if (errRes?.clashes) {
        setClashList(errRes.clashes);
      }
      fetchTimetableAndVersions(selectedClassId);
    } finally {
      setDraggingSlot(null);
    }
  };

  const getSlot = (day: string, periodIndex: number) => {
    if (!timetable) return null;
    return timetable.slots.find((s: any) => s.dayOfWeek === day && s.periodIndex === periodIndex);
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="space-y-8 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-gray-900 dark:text-white">Central Timetable Coordinator</h1>
          <p className="text-gray-500 mt-1">Generate conflict-free master schedules, perform drag-and-drop swaps, and inspect validation logs.</p>
        </div>
      </div>

      {successBanner && (
        <div className="bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 p-4 rounded-xl border border-green-200 dark:border-green-900/30 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-green-600" /> {successBanner}
        </div>
      )}

      {errorBanner && (
        <div className="bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 p-4 rounded-xl border border-red-200 dark:border-red-900/30 space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="h-5 w-5 text-red-650" /> {errorBanner}
          </div>
          {clashList.length > 0 && (
            <ul className="list-disc pl-6 text-xs space-y-1">
              {clashList.map((clash, idx) => (
                <li key={idx}>{clash.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Grid: Left Options/Generate and Right Timetable View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* RUN GENERATION & VERSION SNAPSHOT PANEL */}
        <div className="lg:col-span-3 space-y-6">
          {/* TRIGGER AUTO-GENERATION */}
          <form onSubmit={handleAutoGenerate} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
              <Play className="h-5 w-5 text-indigo-600" /> Run Scheduling Engine
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Launches the backtrack solver to generate clash-free allocations for classes, teachers, and laboratories.
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Academic Year</label>
              <input
                type="text" required value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Term</label>
              <input
                type="text" required value={term} onChange={(e) => setTerm(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Semester</label>
              <input
                type="text" required value={semester} onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            <button
              type="submit" disabled={generating}
              className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs shadow-md disabled:opacity-50 transition-premium"
            >
              {generating ? 'Engine Running...' : 'Generate Clash-Free Grid'}
            </button>
          </form>

          {/* SNAPSHOT VERSION CONTROL */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <RotateCcw className="h-5 w-5 text-indigo-600" /> Version History
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed mb-4">
              Allows restoring previous grids to resolve changes or roll back manual modifications.
            </p>

            {versions.length === 0 ? (
              <p className="text-gray-500 text-xs text-center py-4">No snapshot versions found.</p>
            ) : (
              <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                {versions.map((ver) => (
                  <div key={ver._id} className="bg-gray-50 dark:bg-zinc-800/20 p-3 rounded-xl border border-gray-200/50 dark:border-zinc-800/40 text-xs space-y-2">
                    <div className="flex justify-between font-bold">
                      <span className="text-gray-900 dark:text-white">v{ver.versionNumber}</span>
                      <span className="text-gray-400">{new Date(ver.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-gray-500 text-[10px] leading-relaxed">{ver.description || 'Manual modification'}</p>
                    <button
                      onClick={() => handleRestoreVersion(ver._id)}
                      className="w-full bg-indigo-50 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 font-semibold py-1.5 px-2.5 rounded text-[10px] transition-premium"
                    >
                      Restore to Version {ver.versionNumber}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* TIMETABLE DYNAMIC GRID EDITOR */}
        <div className="lg:col-span-9 space-y-6">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <h3 className="font-bold text-xl text-gray-900 dark:text-white font-outfit">Class Schedule View</h3>
                <p className="text-xs text-gray-500">Select a section. Drag cells to swap, checks automatically run in real-time.</p>
              </div>

              <select
                value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}
                className="px-4 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="">Select Class Section</option>
                {classes.map(c => <option key={c._id} value={c._id}>Class {c.grade}{c.section}</option>)}
              </select>
            </div>

            {loadingGrid ? (
              <div className="flex items-center justify-center min-h-[350px]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : !timetable ? (
              <div className="flex flex-col items-center justify-center min-h-[350px] text-gray-500">
                <Calendar className="h-12 w-12 text-gray-400 mb-2" />
                <p className="font-semibold text-gray-800 dark:text-zinc-300">No Timetable Scheduled</p>
                <p className="text-sm">Click "Run Scheduling Engine" to generate schedules for your classes.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Scorecard banner */}
                <div className="flex justify-between items-center bg-indigo-50/50 dark:bg-indigo-950/20 px-4 py-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/30 text-xs">
                  <span className="text-gray-500">Validation Score: <strong className="text-indigo-600 dark:text-indigo-400 text-sm">{timetable.validationScore || 100}/100</strong></span>
                  <span className="text-gray-400 flex items-center gap-1"><HelpCircle className="h-3.5 w-3.5" /> Drag cards to swap slots</span>
                </div>

                {/* Grid */}
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed min-w-[700px] border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                        <th className="pb-3 text-left w-24">Day</th>
                        {periods.map((p) => (
                          <th key={p} className="pb-3 text-center">Period {p + 1}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150 dark:divide-zinc-850">
                      {days.map((day) => (
                        <tr key={day}>
                          <td className="py-4 font-bold text-gray-900 dark:text-white">{day}</td>
                          {periods.map((p) => {
                            const slot = getSlot(day, p);
                            
                            // Visual helpers for Lunch & Break
                            const isLunch = p === 4;
                            const isBreak = p === 2;

                            if (isLunch || isBreak) {
                              return (
                                <td key={p} className="py-2 px-1">
                                  <div className="bg-gray-100 dark:bg-zinc-800/40 border border-gray-200 dark:border-zinc-800/50 p-2.5 rounded-xl text-center font-bold text-[10px] text-gray-450 uppercase select-none">
                                    {isLunch ? 'Lunch' : 'Break'}
                                  </div>
                                </td>
                              );
                            }

                            return (
                              <td
                                key={p}
                                className="py-2 px-1"
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDrop(e, day, p)}
                              >
                                {slot ? (
                                  <div
                                    draggable={true}
                                    onDragStart={(e) => handleDragStart(e, day, p)}
                                    className="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-150 dark:border-indigo-900/40 p-2 rounded-xl text-center space-y-1 cursor-grab hover:shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700/60 active:cursor-grabbing transition-premium"
                                  >
                                    <p className="font-bold text-xs text-indigo-700 dark:text-indigo-400 truncate">{slot.subjectId?.name}</p>
                                    <p className="text-[9px] text-gray-500 font-semibold truncate">{(slot.teacherId?.userId as any)?.name || slot.teacherId?.employeeId}</p>
                                    {slot.roomId && (
                                      <p className="text-[9px] text-gray-400">Rm {slot.roomId?.roomNumber}</p>
                                    )}
                                  </div>
                                ) : (
                                  <div
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => handleDrop(e, day, p)}
                                    className="bg-gray-50 dark:bg-zinc-800/10 border border-dashed border-gray-250 dark:border-zinc-800 p-3 rounded-xl text-center text-[10px] text-gray-400 min-h-[64px] flex items-center justify-center"
                                  >
                                    Free Slot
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
