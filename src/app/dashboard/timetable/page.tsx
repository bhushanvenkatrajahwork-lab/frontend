'use client';

import { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { Play, Calendar, AlertCircle, RotateCcw, ShieldCheck, HelpCircle, Download } from 'lucide-react';

export default function TimetablePage() {
  const { toast } = useToast();
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [subjectPeriods, setSubjectPeriods] = useState<{ [id: string]: number }>({});
  const [selectedClassId, setSelectedClassId] = useState('');
  const [timetable, setTimetable] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  
  // Generation triggers
  const [academicYear, setAcademicYear] = useState('2026-2027');
  
  const [generating, setGenerating] = useState(false);
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [clashList, setClashList] = useState<any[]>([]);
  const [successBanner, setSuccessBanner] = useState('');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  
  // School Settings & Breaks Configuration
  const [schoolConfig, setSchoolConfig] = useState<any>(null);
  const [periods, setPeriods] = useState<number[]>([0, 1, 2, 3, 4, 5, 6, 7]);

  // Drag states
  const [draggingSlot, setDraggingSlot] = useState<{ dayOfWeek: string; periodIndex: number } | null>(null);

  // Fullscreen grid editor states
  const [isEditingGrid, setIsEditingGrid] = useState(false);
  const [editSlots, setEditSlots] = useState<any[]>([]);
  const [modalError, setModalError] = useState('');
  const [modalClashList, setModalClashList] = useState<any[]>([]);
  const [modalSaving, setModalSaving] = useState(false);

  const fetchSubjects = async () => {
    try {
      const res = await api.get('/config/subjects');
      setSubjects(res.data);
    } catch (err) {
      console.error('Error fetching subjects', err);
    }
  };

  const fetchClasses = async () => {
    try {
      const res = await api.get('/config/classes');
      setClasses(res.data);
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

  const fetchSchoolConfig = async () => {
    try {
      const res = await api.get('/school/config');
      setSchoolConfig(res.data);
      if (res.data.periodsPerDay) {
        const count = res.data.periodsPerDay;
        setPeriods(Array.from({ length: count }, (_, i) => i));
      }
    } catch (err) {
      console.error('Error fetching school config', err);
    }
  };

  useEffect(() => {
    fetchClasses();
    fetchSubjects();
    fetchSchoolConfig();
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      fetchTimetableAndVersions(selectedClassId);
      
      const currentClass = classes.find(c => c._id === selectedClassId);
      if (currentClass && currentClass.subjectRequirements) {
        const map: { [id: string]: number } = {};
        currentClass.subjectRequirements.forEach((req: any) => {
           const sId = typeof req.subjectId === 'object' ? req.subjectId._id : req.subjectId;
           map[sId] = req.weeklyPeriods;
        });
        setSubjectPeriods(map);
      }
    } else {
      setSubjectPeriods({});
    }
  }, [selectedClassId, classes]);

  // Trigger Generator
  const handleAutoGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setErrorBanner('');
    setSuccessBanner('');
    try {
      // Update any modified subject weekly period requirements for the current class
      if (selectedClassId) {
        const currentClass = classes.find(c => c._id === selectedClassId);
        if (currentClass && currentClass.subjectRequirements) {
          const updatedReqs = currentClass.subjectRequirements.map((req: any) => {
             const sId = typeof req.subjectId === 'object' ? req.subjectId._id : req.subjectId;
             const tId = typeof req.teacherId === 'object' ? req.teacherId._id : req.teacherId;
             return {
               ...req,
               subjectId: sId,
               teacherId: tId,
               weeklyPeriods: subjectPeriods[sId] !== undefined ? subjectPeriods[sId] : req.weeklyPeriods
             };
          });
          try {
            await api.put(`/config/classes/${selectedClassId}`, { subjectRequirements: updatedReqs });
            // Refresh classes to get updated data
            fetchClasses();
          } catch (err) {
            console.error('Error updating class weekly periods', err);
          }
        }
      }

      await api.post('/timetable/generate', { academicYear, periodsPerDay: 8 });
      toast.success('Master timetables generated and validated successfully!');
      if (selectedClassId) {
        fetchTimetableAndVersions(selectedClassId);
      }
    } catch (err: any) {
      toast.error('Failed to generate timetable: ' + (err.response?.data?.message || err.message));
    } finally {
      setGenerating(false);
    }
  };

  // Restore snapshot version
  const handleRestoreVersion = async (versionId: string) => {
    try {
      await api.post('/timetable/restore', { versionId });
      toast.success('Timetable restored successfully!');
      if (selectedClassId) {
        fetchTimetableAndVersions(selectedClassId);
      }
    } catch (err: any) {
      toast.error('Failed to restore snapshot: ' + (err.response?.data?.message || err.message));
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

  interface TimelineColumn {
    type: 'period' | 'break';
    index?: number;
    name?: string;
    duration?: number;
    startTime: string;
    endTime: string;
  }

  const getTimeline = (): TimelineColumn[] => {
    const addMins = (t: string, m: number) => {
      const [hr, min] = t.split(':').map(Number);
      const tot = hr * 60 + min + m;
      return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
    };

    if (!schoolConfig) {
      const defaultCols: TimelineColumn[] = [];
      let current = '08:00';
      for (let i = 0; i < 8; i++) {
        const end = addMins(current, 45);
        defaultCols.push({ type: 'period', index: i, startTime: current, endTime: end });
        current = end;
        if (i === 1) {
          const bEnd = addMins(current, 10);
          defaultCols.push({ type: 'break', name: 'Break', startTime: current, endTime: bEnd, duration: 10 });
          current = bEnd;
        } else if (i === 3) {
          const bEnd = addMins(current, 30);
          defaultCols.push({ type: 'break', name: 'Lunch', startTime: current, endTime: bEnd, duration: 30 });
          current = bEnd;
        }
      }
      return defaultCols;
    }

    const cols: TimelineColumn[] = [];
    let current = schoolConfig.schoolStartTime || '08:00';
    const duration = schoolConfig.periodDuration || 45;
    const totalPeriods = schoolConfig.periodsPerDay || 8;

    const breaks = [
      ...(schoolConfig.breakTimes || []).map((b: any) => ({ ...b, type: 'break' })),
      ...(schoolConfig.lunchTimes || []).map((b: any) => ({ ...b, type: 'lunch' }))
    ];

    for (let i = 0; i < totalPeriods; i++) {
      const end = addMins(current, duration);
      cols.push({ type: 'period', index: i, startTime: current, endTime: end });
      current = end;

      const foundBreak = breaks.find((b: any) => b.afterPeriod === i + 1);
      if (foundBreak) {
        const bEnd = addMins(current, foundBreak.duration);
        let displayName = foundBreak.name;
        if (displayName) {
          displayName = displayName.replace(/short break/i, 'Break').replace(/lunch break/i, 'Lunch');
        }
        cols.push({ type: 'break', name: displayName, startTime: current, endTime: bEnd, duration: foundBreak.duration });
        current = bEnd;
      }
    }
    return cols;
  };

  const downloadAsWord = () => {
    if (!timetable) return;
    const timeline = getTimeline();
    const targetClass = classes.find(c => c._id === selectedClassId);
    const className = targetClass ? `${targetClass.grade}${targetClass.section && targetClass.section !== 'DEFAULT' ? ` - ${targetClass.section}` : ''}` : '';

    const colWidthPct = Math.floor(92 / timeline.length);

    let tableHeadersHtml = `<th width="8%" style="background-color: #4f46e5; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; text-align: center; font-size: 10pt; font-family: 'Segoe UI', Arial, sans-serif;">Day</th>`;
    timeline.forEach(col => {
      if (col.type === 'period') {
        tableHeadersHtml += `<th width="${colWidthPct}%" style="background-color: #f1f5f9; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; text-align: center; color: #334155; font-size: 10pt; font-family: 'Segoe UI', Arial, sans-serif;">Period ${col.index! + 1}<br/><span style="font-size: 8pt; font-weight: normal; color: #64748b;">${col.startTime} - ${col.endTime}</span></th>`;
      } else {
        tableHeadersHtml += `<th width="${colWidthPct}%" style="background-color: #fffbeb; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; text-align: center; color: #d97706; font-size: 10pt; font-family: 'Segoe UI', Arial, sans-serif;">${col.name}<br/><span style="font-size: 8pt; font-weight: normal; color: #b45309;">${col.startTime} - ${col.endTime}</span></th>`;
      }
    });

    let tableRowsHtml = '';
    days.forEach(day => {
      let rowHtml = `<tr style="height: 60px;"><td width="8%" style="background-color: #f8fafc; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; text-align: center; color: #334155; font-size: 10pt; font-family: 'Segoe UI', Arial, sans-serif;">${day.substring(0, 3)}</td>`;
      timeline.forEach(col => {
        if (col.type === 'period') {
          const slot = getSlot(day, col.index!);
          if (slot) {
            rowHtml += `
              <td width="${colWidthPct}%" style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; font-size: 10pt; background-color: #ffffff; font-family: 'Segoe UI', Arial, sans-serif;">
                <div style="font-weight: bold; color: #1e1b4b;">${slot.subjectId?.name}</div>
                <div style="font-size: 8pt; color: #64748b; margin-top: 2px;">${(slot.teacherId?.userId as any)?.name || slot.teacherId?.employeeId}</div>
              </td>
            `;
          } else {
            rowHtml += `<td width="${colWidthPct}%" style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; font-size: 9pt; color: #94a3b8; background-color: #f8fafc; font-style: italic; font-family: 'Segoe UI', Arial, sans-serif;">-</td>`;
          }
        } else {
          rowHtml += `<td width="${colWidthPct}%" style="background-color: #fffbeb; border: 1px solid #cbd5e1; padding: 8px; text-align: center; font-size: 9pt; font-weight: bold; color: #d97706; letter-spacing: 1px; font-family: 'Segoe UI', Arial, sans-serif;">${(col.name || 'BREAK').toUpperCase()}</td>`;
        }
      });
      rowHtml += '</tr>';
      tableRowsHtml += rowHtml;
    });

    const htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
      <meta charset="utf-8">
      <title>Class Timetable - ${className}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page Section1 {
          size: 11in 8.5in; /* Landscape */
          margin: 0.5in 0.5in 0.5in 0.5in;
          mso-header-margin: 0.5in;
          mso-footer-margin: 0.5in;
          mso-paper-source: 0;
        }
        div.Section1 {
          page: Section1;
        }
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #334155; margin: 0; }
        .header-title { text-align: center; color: #1e3a8a; font-size: 22pt; font-weight: bold; margin-bottom: 2px; }
        .header-sub { text-align: center; color: #475569; font-size: 13pt; margin-bottom: 25px; }
        table { border-collapse: collapse; width: 100%; border: 1px solid #cbd5e1; }
      </style>
      </head>
      <body>
        <div class="Section1">
          <div class="header-title">${schoolConfig?.name || 'School Timetable'}</div>
          <div class="header-sub">Class Schedule for ${className} (${academicYear})</div>
          <table width="100%" border="1" cellspacing="0" cellpadding="6">
            <thead>
              <tr>${tableHeadersHtml}</tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + htmlContent], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${className.replace(/\s+/g, '_')}_Timetable.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Central Timetable Coordinator</h1>
          <p className="text-xs text-slate-500 mt-0.5">Generate conflict-free master schedules, perform drag-and-drop swaps, and inspect validation logs.</p>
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

      {/* TOP CONFIGURATION AND ACTIONS BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 p-4 rounded-xl border border-gray-200 dark:border-zinc-800 shadow-xs">
        <div>
          <h3 className="font-bold text-xl text-gray-900 dark:text-white font-outfit">Class Schedule View</h3>
          <p className="text-xs text-gray-500">Select a section. Drag cells to swap, checks automatically run in real-time.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsConfigModalOpen(true)}
            className="flex items-center gap-2 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold px-4 py-2 text-sm rounded-xl transition-all shadow-sm"
          >
            <Play className="h-4 w-4" /> Engine & Config
          </button>
          
          <div className="h-6 w-px bg-gray-200 dark:bg-zinc-700 mx-1 hidden sm:block"></div>
              
              <div className="flex items-center gap-3">
                {timetable && (
                  <>
                    <button
                      onClick={() => {
                        setEditSlots([...timetable.slots]);
                        setModalError('');
                        setModalClashList([]);
                        setIsEditingGrid(true);
                      }}
                      className="flex items-center gap-2 bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-100 dark:hover:bg-zinc-700 text-indigo-600 dark:text-indigo-400 font-semibold px-4 py-2 text-sm rounded-xl transition-all shadow-sm"
                    >
                      ✏️ Edit Schedule
                    </button>
                    <button
                      onClick={downloadAsWord}
                      className="flex items-center gap-2 bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-100 dark:hover:bg-zinc-700 text-indigo-600 dark:text-indigo-400 font-semibold px-4 py-2 text-sm rounded-xl transition-all shadow-sm"
                    >
                      <Download className="h-4 w-4" /> Export Word
                    </button>
                  </>
                )}

                <select
                  value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-4 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 bg-white dark:bg-zinc-900"
                >
                  <option value="">Select Class Section</option>
                  {classes.map(c => <option key={c._id} value={c._id}>{c.grade}{c.section && c.section !== 'DEFAULT' ? ` — ${c.section}` : ''}</option>)}
                </select>
              </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 shadow-sm">
          {loadingGrid ? (
            <div className="flex items-center justify-center min-h-[450px]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : !timetable ? (
            <div className="flex flex-col items-center justify-center min-h-[450px] text-gray-500">
              <Calendar className="h-12 w-12 text-gray-400 mb-2" />
              <p className="font-semibold text-gray-800 dark:text-zinc-300">No Timetable Scheduled</p>
              <p className="text-sm">Click "Engine & Config" to generate schedules for your classes.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Scorecard banner */}
              <div className="flex justify-between items-center bg-indigo-50/50 dark:bg-indigo-950/20 px-4 py-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/30 text-xs">
                <span className="text-gray-500">Validation Score: <strong className="text-indigo-600 dark:text-indigo-400 text-sm">{timetable.validationScore || 100}/100</strong></span>
                <span className="text-gray-400 flex items-center gap-1"><HelpCircle className="h-3.5 w-3.5" /> Drag cards to swap slots</span>
              </div>                

              {/* Grid - styled exactly like teacher view */}
              <div className="overflow-x-auto rounded-xl shadow-sm border border-slate-200 dark:border-zinc-700">
                <table className="w-full table-fixed border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100/50 dark:bg-zinc-800/50 text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
                      <th className="py-4 text-center w-24 border border-slate-300 dark:border-zinc-600">Day</th>
                      {getTimeline().map((col, idx) => (
                        <th key={idx} className="py-4 text-center border border-slate-300 dark:border-zinc-600">
                          <div>{col.type === 'period' ? `P${col.index! + 1}` : col.name}</div>
                          <div className="text-[9px] font-normal mt-1 normal-case tracking-normal">{col.startTime} – {col.endTime}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((day) => (
                      <tr key={day} className="text-xs">
                        <td className="py-4 text-center font-bold text-slate-800 dark:text-white border border-slate-300 dark:border-zinc-600 bg-slate-50/20 dark:bg-zinc-800/10 align-middle">
                          {day.substring(0, 3)}
                        </td>
                        {getTimeline().map((col, idx) => {
                          if (col.type === 'break') {
                            return (
                              <td key={idx} className="p-2 border border-slate-300 dark:border-zinc-600 bg-amber-50/40 dark:bg-amber-950/10 align-middle">
                                <div className="text-center font-bold text-[10px] text-amber-700 dark:text-amber-400 uppercase select-none tracking-widest whitespace-nowrap" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', margin: 'auto' }}>
                                  {col.name}
                                </div>
                              </td>
                            );
                          }

                          const slot = getSlot(day, col.index!);

                          return (
                            <td
                              key={idx}
                              className="p-2 border border-slate-300 dark:border-zinc-600 align-middle"
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => handleDrop(e, day, col.index!)}
                            >
                              {slot ? (
                                <div
                                  draggable={true}
                                  onDragStart={(e) => handleDragStart(e, day, col.index!)}
                                  className="bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 p-3 rounded-lg text-center cursor-grab hover:border-indigo-400 dark:hover:border-indigo-650 transition-all active:cursor-grabbing min-h-[56px] flex flex-col justify-center min-w-0 space-y-1.5 shadow-[0_2px_4px_rgba(0,0,0,0.02)]"
                                >
                                  <p className="font-bold text-indigo-700 dark:text-indigo-400 text-[11.5px] truncate">{slot.subjectId?.name}</p>
                                  <p className="text-[10px] text-slate-500 font-medium truncate">{(slot.teacherId?.userId as any)?.name || slot.teacherId?.employeeId}</p>
                                </div>
                              ) : (
                                <div
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={(e) => handleDrop(e, day, col.index!)}
                                  className="bg-slate-50/50 dark:bg-zinc-800/10 border border-dashed border-slate-300 dark:border-zinc-600 p-3 rounded-lg text-center text-[11px] text-slate-400 flex items-center justify-center min-h-[56px]"
                                >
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
          )}
        </div>
      </div>
      
      {isEditingGrid && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col p-6 overflow-hidden">
          <div className="flex justify-between items-center pb-4 border-b border-gray-200 mb-4 shrink-0">
            <div>
              <h2 className="text-xl font-bold text-slate-900 font-outfit">Fullscreen Schedule Editor</h2>
              <p className="text-xs text-gray-505">Edit class period allocations directly. Clashes are checked upon saving.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsEditingGrid(false)}
                className="px-4 py-2 border border-gray-250 text-gray-705 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-all bg-white"
              >
                Cancel
              </button>
              <button
                disabled={modalSaving}
                onClick={async () => {
                  setModalSaving(true);
                  setModalError('');
                  setModalClashList([]);
                  try {
                    await api.put(`/timetable/grid/${timetable._id}`, { slots: editSlots });
                    setIsEditingGrid(false);
                    setSuccessBanner('Timetable grid updated successfully!');
                    setTimeout(() => setSuccessBanner(''), 3000);
                    fetchTimetableAndVersions(selectedClassId);
                  } catch (err: any) {
                    const errRes = err.response?.data;
                    setModalError(errRes?.message || 'Failed to save timetable changes.');
                    if (errRes?.clashes) {
                      setModalClashList(errRes.clashes);
                    }
                  } finally {
                    setModalSaving(false);
                  }
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md disabled:opacity-50"
              >
                {modalSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          {modalError && (
            <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 space-y-2 mb-4 shrink-0 max-h-[120px] overflow-y-auto">
              <div className="flex items-center gap-2 font-bold text-xs">
                <AlertCircle className="h-4 w-4 text-red-650" /> {modalError}
              </div>
              {modalClashList.length > 0 && (
                <ul className="list-disc pl-6 text-[10px] space-y-1">
                  {modalClashList.map((clash, idx) => (
                    <li key={idx}>{clash.message}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Timetable Edit Grid */}
          <div className="flex-1 overflow-auto border border-gray-200 rounded-xl bg-gray-50/20">
            <table className="w-full table-fixed border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-gray-200">
                  <th className="p-3 border-r border-gray-200 text-center w-16 font-bold bg-slate-50">Day</th>
                  {getTimeline().map((col, idx) => (
                    <th key={idx} className="p-3 border-r border-gray-200 text-center font-bold bg-slate-50">
                      <div>{col.type === 'period' ? `Period ${col.index! + 1}` : col.name}</div>
                      <div className="text-[9px] font-normal text-gray-400 mt-0.5">{col.startTime} – {col.endTime}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((day) => (
                  <tr key={day} className="border-b border-gray-150">
                    <td className="p-3 font-bold bg-slate-50 border-r border-gray-200 text-slate-700 text-center align-middle">
                      {day.substring(0, 3)}
                    </td>
                    {getTimeline().map((col, idx) => {
                      if (col.type === 'break') {
                        return (
                          <td key={idx} className="p-2 border-r border-gray-200 bg-amber-50/40 align-middle">
                            <div className="text-center font-bold text-[10px] text-amber-700 uppercase select-none tracking-wider">
                              {col.name}
                            </div>
                          </td>
                        );
                      }

                      const currentSlot = editSlots.find(s => s.dayOfWeek === day && s.periodIndex === col.index);
                      const targetClass = classes.find(c => c._id === selectedClassId);

                      return (
                        <td key={idx} className="p-2 border-r border-gray-200 align-middle bg-white">
                          <div className="space-y-1.5 min-w-0">
                            <select
                              value={currentSlot ? currentSlot.subjectId?._id || currentSlot.subjectId : ''}
                              onChange={(e) => {
                                const selectedSubId = e.target.value;
                                const newSlots = [...editSlots];
                                const slotIdx = newSlots.findIndex(s => s.dayOfWeek === day && s.periodIndex === col.index);
                                
                                if (selectedSubId === '') {
                                  if (slotIdx > -1) {
                                    newSlots.splice(slotIdx, 1);
                                  }
                                } else {
                                  const req = targetClass?.subjectRequirements.find((r: any) => (r.subjectId?._id || r.subjectId) === selectedSubId);
                                  const updatedSlot = {
                                    dayOfWeek: day,
                                    periodIndex: col.index!,
                                    subjectId: selectedSubId,
                                    teacherId: req?.teacherId?._id || req?.teacherId,
                                    isLab: !!req?.labRequired
                                  };
                                  if (slotIdx > -1) {
                                    newSlots[slotIdx] = updatedSlot;
                                  } else {
                                    newSlots.push(updatedSlot);
                                  }
                                }
                                setEditSlots(newSlots);
                              }}
                              className="w-full text-[11px] p-1 border border-slate-200 rounded focus:outline-none bg-white font-semibold text-slate-800"
                            >
                              <option value="">Free Slot</option>
                              {targetClass?.subjectRequirements.map((req: any, sIdx: number) => (
                                <option key={sIdx} value={req.subjectId?._id || req.subjectId}>
                                  {req.subjectId?.name || 'Subject'}
                                </option>
                              ))}
                            </select>

                            {currentSlot && (
                              <div className="text-[9px] text-gray-500 font-semibold text-center truncate">
                                {(() => {
                                  const req = targetClass?.subjectRequirements.find((r: any) => (r.subjectId?._id || r.subjectId) === (currentSlot.subjectId?._id || currentSlot.subjectId));
                                  return (req?.teacherId?.userId as any)?.name || req?.teacherId?.employeeId || 'Teacher';
                                })()}
                              </div>
                            )}
                          </div>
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

      {/* CONFIGURATION AND GENERATOR MODAL */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-950 rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-200 dark:border-zinc-800">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Play className="h-5 w-5 text-indigo-600" /> Engine Configuration & History
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">Generate new timetables or restore previous snapshots.</p>
              </div>
              <button 
                onClick={() => setIsConfigModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 p-2 bg-gray-50 dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-gray-50/30 dark:bg-zinc-950/30">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* TRIGGER AUTO-GENERATION */}
                <form onSubmit={handleAutoGenerate} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4 h-max shadow-sm">
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white">
                    Run Scheduling Engine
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

                  {/* SUBJECT WEEKLY PERIODS CONFIGURATION */}
                  <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-zinc-800">
                    <div className="flex justify-between items-center">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                        Class Weekly Periods
                      </label>
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">For selected class</span>
                    </div>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                      {!selectedClassId ? (
                         <p className="text-xs text-gray-500 text-center py-6">Select a class section from the main screen to edit its curriculum.</p>
                      ) : (
                        (() => {
                          const currentClass = classes.find(c => c._id === selectedClassId);
                          if (!currentClass || !currentClass.subjectRequirements || currentClass.subjectRequirements.length === 0) {
                            return <p className="text-xs text-gray-500 text-center py-6">No subjects assigned to this class.</p>;
                          }
                          const classSubjects = currentClass.subjectRequirements.map((req: any) => {
                            const sId = typeof req.subjectId === 'object' ? req.subjectId._id : req.subjectId;
                            const sub = typeof req.subjectId === 'object' && req.subjectId.name ? req.subjectId : subjects.find(s => s._id === sId);
                            return { req, sub };
                          }).filter((x: any) => x.sub);

                          return classSubjects.map(({ sub }: any) => (
                            <div key={sub._id} className="flex items-center justify-between bg-slate-50 dark:bg-zinc-800/40 px-3 py-2 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 text-xs">
                              <div className="min-w-0 pr-2">
                                <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{sub.name}</p>
                                <p className="text-[10px] text-slate-400">{sub.code}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                                <input
                                  type="number" required min={1} max={12}
                                  value={subjectPeriods[sub._id] ?? 4}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value) || 1;
                                    setSubjectPeriods(prev => ({ ...prev, [sub._id]: val }));
                                  }}
                                  className="w-7 text-center text-xs border-0 p-0 focus:outline-none bg-transparent font-bold text-indigo-600 dark:text-indigo-400"
                                />
                                <span className="text-[10px] text-slate-400 font-medium">hr/wk</span>
                              </div>
                            </div>
                          ));
                        })()
                      )}
                    </div>
                  </div>

                  <button
                    type="submit" disabled={generating}
                    className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs shadow-md disabled:opacity-50 transition-premium"
                  >
                    {generating ? 'Engine Running...' : 'Generate Clash-Free Grid'}
                  </button>
                </form>

                {/* SNAPSHOT VERSION CONTROL */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 h-max shadow-sm">
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2 mb-3">
                    <RotateCcw className="h-5 w-5 text-indigo-600" /> Version History
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    Allows restoring previous grids to resolve changes or roll back manual modifications.
                  </p>

                  {versions.length === 0 ? (
                    <p className="text-gray-500 text-xs text-center py-4">No snapshot versions found.</p>
                  ) : (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                      {versions.map((ver) => (
                        <div key={ver._id} className="bg-gray-50 dark:bg-zinc-800/20 p-3 rounded-xl border border-gray-200/50 dark:border-zinc-800/40 text-xs space-y-2">
                          <div className="flex justify-between font-bold">
                            <span className="text-gray-900 dark:text-white">v{ver.versionNumber}</span>
                            <span className="text-gray-400">{new Date(ver.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-gray-500 text-[10px] leading-relaxed">{ver.description || 'Manual modification'}</p>
                          <button
                            onClick={() => {
                              handleRestoreVersion(ver._id);
                              setIsConfigModalOpen(false);
                            }}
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
