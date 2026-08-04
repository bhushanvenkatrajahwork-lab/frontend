'use client';

import { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { Plus, Sliders, Users, School, BookOpen, Layers, CheckCircle, Download, Upload, Info, FileSpreadsheet, AlertCircle, Edit, Trash2, Clock } from 'lucide-react';

export default function ConfigPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('teachers');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Loaded database lists
  const [teachers, setTeachers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [labs, setLabs] = useState<any[]>([]);

  // Schedule Config
  const [scheduleStartTime, setScheduleStartTime] = useState('08:00');
  const [scheduleEndTime, setScheduleEndTime] = useState('15:00');
  const [periodDuration, setPeriodDuration] = useState(45);
  const [periodsPerDay, setPeriodsPerDay] = useState(8);

  useEffect(() => {
    fetchData();
    fetchScheduleConfig();
  }, []);

  const triggerNotification = (msg: string, isError: boolean = false) => {
    if (isError) {
      toast.error(msg);
    } else {
      toast.success(msg);
    }
  };

  const [scheduleBreaks, setScheduleBreaks] = useState<{ name: string; afterPeriod: number; duration: number }[]>([
    { name: 'Short Break', afterPeriod: 2, duration: 10 },
    { name: 'Lunch Break', afterPeriod: 4, duration: 30 }
  ]);
  const [scheduleSaving, setScheduleSaving] = useState(false);

  // Bulk Upload States
  const [teachersMode, setTeachersMode] = useState<'single' | 'bulk'>('single');
  const [teachersFile, setTeachersFile] = useState<File | null>(null);
  const [teachersPreview, setTeachersPreview] = useState<any[]>([]);

  const [subjectsMode, setSubjectsMode] = useState<'single' | 'bulk'>('single');
  const [subjectsFile, setSubjectsFile] = useState<File | null>(null);
  const [subjectsPreview, setSubjectsPreview] = useState<any[]>([]);

  const [spacesMode, setSpacesMode] = useState<'single' | 'bulk'>('single');
  const [spacesFile, setSpacesFile] = useState<File | null>(null);
  const [spacesPreview, setSpacesPreview] = useState<any[]>([]);

  const [classesMode, setClassesMode] = useState<'single' | 'bulk'>('single');
  const [classesFile, setClassesFile] = useState<File | null>(null);
  const [classesPreview, setClassesPreview] = useState<any[]>([]);

  // CSV Parsing Utility
  const parseCSV = (text: string): string[][] => {
    const lines = text.split(/\r?\n/);
    return lines
      .map(line => {
        const row: string[] = [];
        let inQuotes = false;
        let currentValue = '';
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            row.push(currentValue.trim());
            currentValue = '';
          } else {
            currentValue += char;
          }
        }
        row.push(currentValue.trim());
        return row.map(v => v.replace(/^"|"$/g, '').trim());
      })
      .filter(row => row.length > 0 && row.some(val => val !== ''));
  };

  // Download CSV Templates
  const downloadCSVTemplate = (type: string) => {
    let headers = '';
    let sample = '';
    let filename = '';

    if (type === 'teachers') {
      headers = 'Name,Employee ID,Email,Phone,Qualification,Password\n';
      sample = 'Mrs. Jane Watson,EMP1024,jane@school.com,+12345678,"M.Sc. Mathematics, B.Ed.",Password123\nMr. Alan Turing,EMP1025,alan@school.com,+12345679,Ph.D. Computer Science,Password123';
      filename = 'teachers_template.csv';
    } else if (type === 'subjects') {
      headers = 'Subject Code,Subject Name,Department Name,Weekly Periods,Type\n';
      sample = 'MATH101,Discrete Mathematics,Mathematics,4,THEORY\nCS101,Intro to Programming,Computer Science,4,PRACTICAL\nCS102,Data Structures,Computer Science,5,COMBINED';
      filename = 'subjects_template.csv';
    } else if (type === 'spaces') {
      headers = 'Room Number,Capacity,Type,Category\n';
      sample = 'Room 302,30,CLASSROOM,CLASSROOM\nRoom 305,35,CLASSROOM,SMART_ROOM\nComputer Lab A,25,LABORATORY,COMPUTER\nPhysics Lab B,20,LABORATORY,PHYSICS';
      filename = 'spaces_template.csv';
    } else if (type === 'classes') {
      headers = 'Class Name,Strength,Class Teacher ID,Subject Code,Teacher ID,Weekly Periods\n';
      sample = 'CSE-A,35,EMP1024,MATH101,EMP1024,4\nCSE-A,35,EMP1024,CS101,EMP1025,4\nCSE-B,30,EMP1025,MATH101,EMP1024,4';
      filename = 'classes_template.csv';
    }

    const blob = new Blob([headers + sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Parse CSV File on Upload
  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'teachers') setTeachersFile(file);
    else if (type === 'subjects') setSubjectsFile(file);
    else if (type === 'spaces') setSpacesFile(file);
    else if (type === 'classes') setClassesFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const rawRows = parseCSV(text);
      if (rawRows.length <= 1) {
        triggerNotification('CSV file is empty or only contains headers', true);
        return;
      }

      const dataRows = rawRows.slice(1);

      if (type === 'teachers') {
        const parsed = dataRows.map(row => ({
          name: row[0] || '',
          employeeId: row[1] || '',
          email: row[2] || '',
          phone: row[3] || '',
          qualification: row[4] || '',
          password: row[5] || 'Password123'
        }));
        setTeachersPreview(parsed);
      } else if (type === 'subjects') {
        const parsed = dataRows.map(row => ({
          code: row[0] || '',
          name: row[1] || '',
          departmentName: row[2] || '',
          weeklyRequirements: Number(row[3]) || 4,
          type: (row[4] || 'THEORY').toUpperCase().trim()
        }));
        setSubjectsPreview(parsed);
      } else if (type === 'spaces') {
        const parsed = dataRows.map(row => ({
          roomNumber: row[0] || '',
          capacity: Number(row[1]) || 30,
          type: (row[2] || 'CLASSROOM').toUpperCase().trim(),
          category: (row[3] || 'CLASSROOM').toUpperCase().trim()
        }));
        setSpacesPreview(parsed);
      } else if (type === 'classes') {
        const classesMap: { [key: string]: any } = {};
        dataRows.forEach(row => {
          const className = row[0] || '';
          const strength = Number(row[1]) || 30;
          const classTeacherEmpId = row[2] || '';
          const subjectCode = row[3] || '';
          const teacherEmpId = row[4] || '';
          const weeklyPeriods = Number(row[5]) || 4;

          if (!className) return;

          const key = className.toUpperCase().trim();
          if (!classesMap[key]) {
            classesMap[key] = {
              grade: className.trim(),
              section: 'DEFAULT',
              strength,
              classTeacherEmpId: classTeacherEmpId || undefined,
              subjectRequirements: []
            };
          }
          if (subjectCode && teacherEmpId) {
            classesMap[key].subjectRequirements.push({
              subjectCode,
              teacherEmpId,
              weeklyPeriods
            });
          }
        });
        setClassesPreview(Object.values(classesMap));
      }
    };
    reader.readAsText(file);
  };

  // Submit parsed data to backend
  const handleBulkSubmit = async (type: string) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      let url = '';
      let payload: any[] = [];

      if (type === 'teachers') {
        url = '/teachers/bulk';
        payload = teachersPreview;
      } else if (type === 'subjects') {
        url = '/config/subjects/bulk';
        payload = subjectsPreview;
      } else if (type === 'spaces') {
        url = '/config/rooms-labs/bulk';
        payload = spacesPreview;
      } else if (type === 'classes') {
        url = '/config/classes/bulk';
        payload = classesPreview;
      }

      const res = await api.post(url, payload);
      const { errors, message: successMessage } = res.data;

      if (errors && errors.length > 0) {
        const errorMsg = `${successMessage || 'Processed with errors.'}\nErrors:\n${errors.join('\n')}`;
        triggerNotification(errorMsg, true);
      } else {
        triggerNotification(successMessage || 'Bulk data uploaded successfully.');
      }

      // Reset state
      if (type === 'teachers') {
        setTeachersFile(null);
        setTeachersPreview([]);
        setTeachersMode('single');
      } else if (type === 'subjects') {
        setSubjectsFile(null);
        setSubjectsPreview([]);
        setSubjectsMode('single');
      } else if (type === 'spaces') {
        setSpacesFile(null);
        setSpacesPreview([]);
        setSpacesMode('single');
      } else if (type === 'classes') {
        setClassesFile(null);
        setClassesPreview([]);
        setClassesMode('single');
      }

      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error processing bulk upload', true);
    } finally {
      setLoading(false);
    }
  };

  // Input states
  // 1. Teacher Info
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPassword, setTPassword] = useState('Password123'); // Default password for setup
  const [tEmpId, setTEmpId] = useState('');
  const [tQual, setTQual] = useState('');
  const [tPhone, setTPhone] = useState('');

  // 2. Department Info
  const [dName, setDName] = useState('');

  // 3. Subject Info
  const [sName, setSName] = useState('');
  const [sCode, setSCode] = useState('');
  const [sDeptId, setSDeptId] = useState('');
  const [sWeeklyReq, setSWeeklyReq] = useState(4);
  const [sType, setSType] = useState('THEORY');

  // 4. Room Info
  const [rNumber, setRNumber] = useState('');
  const [rCapacity, setRCapacity] = useState(30);
  const [rType, setRType] = useState('CLASSROOM');

  // 5. Lab Info
  const [lNumber, setLNumber] = useState('');
  const [lCapacity, setLCapacity] = useState(25);
  const [lType, setLType] = useState('COMPUTER');

  // 6. Class Info
  const [cName, setCName] = useState('');
  const [cTeacherId, setCTeacherId] = useState('');
  const [cStrength, setCStrength] = useState(35);
  const [cRequirements, setCRequirements] = useState<any[]>([{ subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false, preference: 5 }]);

  // Editing states
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingLabId, setEditingLabId] = useState<string | null>(null);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [tRes, dRes, sRes, cRes, rRes, lRes] = await Promise.all([
        api.get('/teachers'),
        api.get('/config/departments'),
        api.get('/config/subjects'),
        api.get('/config/classes'),
        api.get('/config/rooms'),
        api.get('/config/labs')
      ]);
      setTeachers(tRes.data);
      
      let depts = dRes.data;
      if (depts.length === 0) {
        // Auto-create a default General department to run subjects
        const newDept = await api.post('/config/departments', { name: 'General' });
        depts = [newDept.data];
      }
      setDepartments(depts);
      if (depts.length > 0) {
        setSDeptId(depts[0]._id);
      }
      
      setSubjects(sRes.data);
      setClasses(cRes.data);
      setRooms(rRes.data);
      setLabs(lRes.data);
    } catch (err) {
      console.error('Error fetching configuration lists', err);
    }
  };

  const fetchScheduleConfig = async () => {
    try {
      const res = await api.get('/school/config');
      const school = res.data;
      if (school.schoolStartTime) setScheduleStartTime(school.schoolStartTime);
      if (school.schoolEndTime) setScheduleEndTime(school.schoolEndTime);
      // Merge breakTimes + lunchTimes back into scheduleBreaks
      const breaks = [
        ...(school.breakTimes || []).map((b: any) => ({ name: b.name, afterPeriod: b.afterPeriod || 2, duration: b.duration || 10 })),
        ...(school.lunchTimes || []).map((b: any) => ({ name: b.name, afterPeriod: b.afterPeriod || 4, duration: b.duration || 30 }))
      ];
      if (breaks.length > 0) setScheduleBreaks(breaks);
    } catch (err) {
      // silently fail, defaults remain
    }
  };

  const getFilteredTeachersForSubject = (subjectId: string) => {
    if (!subjectId) return teachers;
    const subObj = subjects.find(s => s._id === subjectId);
    if (!subObj || !subObj.departmentId) return teachers;

    const subDeptId = typeof subObj.departmentId === 'object' ? subObj.departmentId._id?.toString() : subObj.departmentId?.toString();
    if (!subDeptId) return teachers;

    const matched = teachers.filter(t => {
      if (!t.departmentId) return false;
      const tDeptId = typeof t.departmentId === 'object' ? t.departmentId._id?.toString() : t.departmentId?.toString();
      return tDeptId === subDeptId;
    });

    return matched.length > 0 ? matched : teachers;
  };



  // --- SUBMIT HANDLERS ---
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTeacherId) {
        await api.put(`/teachers/${editingTeacherId}`, {
          name: tName,
          email: tEmail,
          employeeId: tEmpId,
          qualification: tQual,
          phone: tPhone
        });
        triggerNotification('Teacher updated successfully');
        setEditingTeacherId(null);
      } else {
        await api.post('/teachers/onboard', {
          name: tName,
          email: tEmail,
          password: tPassword,
          employeeId: tEmpId,
          qualification: tQual,
          phone: tPhone
        });
        triggerNotification('Teacher onboarded successfully');
      }
      setTName('');
      setTEmail('');
      setTEmpId('');
      setTQual('');
      setTPhone('');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error saving teacher', true);
    }
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/config/departments', { name: dName });
      triggerNotification('Department added');
      setDName('');
      fetchData();
    } catch (err: any) {
      triggerNotification('Error adding department', true);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSubjectId) {
        await api.put(`/config/subjects/${editingSubjectId}`, {
          name: sName,
          code: sCode,
          departmentId: sDeptId,
          weeklyRequirements: sWeeklyReq,
          type: sType
        });
        triggerNotification('Subject updated successfully');
        setEditingSubjectId(null);
      } else {
        await api.post('/config/subjects', {
          name: sName,
          code: sCode,
          departmentId: sDeptId,
          weeklyRequirements: sWeeklyReq,
          type: sType
        });
        triggerNotification('Subject added');
      }
      setSName('');
      setSCode('');
      if (departments.length > 0) {
        setSDeptId(departments[0]._id);
      } else {
        setSDeptId('');
      }
      fetchData();
    } catch (err: any) {
      triggerNotification('Error saving subject', true);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRoomId) {
        await api.put(`/config/rooms/${editingRoomId}`, { roomNumber: rNumber, capacity: rCapacity, roomType: rType });
        triggerNotification('Classroom updated successfully');
        setEditingRoomId(null);
      } else {
        await api.post('/config/rooms', { roomNumber: rNumber, capacity: rCapacity, roomType: rType });
        triggerNotification('Classroom added');
      }
      setRNumber('');
      fetchData();
    } catch (err: any) {
      triggerNotification('Error saving classroom', true);
    }
  };

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLabId) {
        await api.put(`/config/labs/${editingLabId}`, { roomNumber: lNumber, capacity: lCapacity, roomType: lType });
        triggerNotification('Laboratory updated successfully');
        setEditingLabId(null);
      } else {
        await api.post('/config/labs', { roomNumber: lNumber, capacity: lCapacity, roomType: lType });
        triggerNotification('Laboratory added');
      }
      setLNumber('');
      fetchData();
    } catch (err: any) {
      triggerNotification('Error saving laboratory', true);
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Validate that requirements contain subjects
      const validReqs = cRequirements.filter(r => r.subjectId && r.teacherId);
      if (validReqs.length === 0) {
        triggerNotification('At least one subject and teacher mapping must be selected', true);
        return;
      }

      if (editingClassId) {
        await api.put(`/config/classes/${editingClassId}`, {
          grade: cName,
          section: 'DEFAULT',
          classTeacherId: cTeacherId || undefined,
          strength: cStrength,
          subjectRequirements: validReqs
        });
        triggerNotification('Class updated successfully');
        setEditingClassId(null);
      } else {
        await api.post('/config/classes', {
          grade: cName,
          section: 'DEFAULT',
          classTeacherId: cTeacherId || undefined,
          strength: cStrength,
          subjectRequirements: validReqs
        });
        triggerNotification('Class onboarded successfully');
      }
      setCName('');
      setCTeacherId('');
      setCRequirements([{ subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false }]);
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error saving grade section', true);
    }
  };

  // Dynamically manage subject requirements list on Class setup
  const addRequirementRow = () => {
    setCRequirements([...cRequirements, { subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false, preference: 5 }]);
  };

  const updateRequirementRow = (index: number, field: string, value: any) => {
    const updated = [...cRequirements];
    updated[index][field] = value;
    setCRequirements(updated);
  };

  const removeRequirementRow = (index: number) => {
    setCRequirements(cRequirements.filter((_, i) => i !== index));
  };

  const startEditTeacher = (teacher: any) => {
    setEditingTeacherId(teacher._id);
    setTName(teacher.userId?.name || '');
    setTEmail(teacher.userId?.email || '');
    setTEmpId(teacher.employeeId || '');
    setTQual(teacher.qualification || '');
    setTPhone(teacher.phone || '');
    setTeachersMode('single');
  };

  const cancelEditTeacher = () => {
    setEditingTeacherId(null);
    setTName('');
    setTEmail('');
    setTEmpId('');
    setTQual('');
    setTPhone('');
  };

  const startEditSubject = (subject: any) => {
    setEditingSubjectId(subject._id);
    setSName(subject.name || '');
    setSCode(subject.code || '');
    setSDeptId(subject.departmentId?._id || subject.departmentId || '');
    setSWeeklyReq(subject.weeklyRequirements || 4);
    setSType(subject.type || 'THEORY');
    setSubjectsMode('single');
  };

  const cancelEditSubject = () => {
    setEditingSubjectId(null);
    setSName('');
    setSCode('');
    if (departments.length > 0) {
      setSDeptId(departments[0]._id);
    } else {
      setSDeptId('');
    }
  };

  const startEditRoom = (room: any) => {
    setEditingRoomId(room._id);
    setRNumber(room.roomNumber || '');
    setRCapacity(room.capacity || 30);
    setRType(room.roomType || 'CLASSROOM');
    setSpacesMode('single');
  };

  const cancelEditRoom = () => {
    setEditingRoomId(null);
    setRNumber('');
    setRCapacity(30);
    setRType('CLASSROOM');
  };

  const startEditLab = (lab: any) => {
    setEditingLabId(lab._id);
    setLNumber(lab.roomNumber || '');
    setLCapacity(lab.capacity || 25);
    setLType(lab.roomType || 'COMPUTER');
    setSpacesMode('single');
  };

  const cancelEditLab = () => {
    setEditingLabId(null);
    setLNumber('');
    setLCapacity(25);
    setLType('COMPUTER');
  };

  const startEditClass = (cls: any) => {
    setEditingClassId(cls._id);
    setCName(cls.grade || '');
    setCTeacherId(cls.classTeacherId?._id || cls.classTeacherId || '');
    setCStrength(cls.strength || 35);
    setCRequirements(cls.subjectRequirements.map((r: any) => ({
      subjectId: r.subjectId?._id || r.subjectId || '',
      teacherId: r.teacherId?._id || r.teacherId || '',
      weeklyPeriods: r.weeklyPeriods || 4,
      labRequired: r.labRequired || false,
      preference: r.preference || 5
    })));
    setClassesMode('single');
  };

  const cancelEditClass = () => {
    setEditingClassId(null);
    setCName('');
    setCTeacherId('');
    setCStrength(35);
    setCRequirements([{ subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false, preference: 5 }]);
  };

  // --- DELETE HANDLERS ---
  const handleDeleteTeacher = async (id: string, name: string) => {
    if (!window.confirm(`Delete teacher "${name}"? This will also remove their login account. This cannot be undone.`)) return;
    try {
      await api.delete(`/teachers/${id}`);
      triggerNotification('Teacher deleted successfully');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error deleting teacher', true);
    }
  };

  const handleDeleteSubject = async (id: string, name: string) => {
    if (!window.confirm(`Delete subject "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/config/subjects/${id}`);
      triggerNotification('Subject deleted successfully');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error deleting subject', true);
    }
  };

  const handleDeleteRoom = async (id: string, name: string) => {
    if (!window.confirm(`Delete classroom "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/config/rooms/${id}`);
      triggerNotification('Classroom deleted successfully');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error deleting classroom', true);
    }
  };

  const handleDeleteLab = async (id: string, name: string) => {
    if (!window.confirm(`Delete laboratory "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/config/labs/${id}`);
      triggerNotification('Laboratory deleted successfully');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error deleting laboratory', true);
    }
  };

  const handleDeleteClass = async (id: string, grade: string) => {
    if (!window.confirm(`Delete Class "${grade}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/config/classes/${id}`);
      triggerNotification('Class deleted successfully');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error deleting class', true);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-white">Configuration Panel</h1>
        <p className="text-xs text-slate-500 mt-0.5">Configure your staff details, departments, labs, and grade curricula.</p>
      </div>

      {/* Tabs Menu */}
      <div className="flex bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-1.5 rounded-xl shadow-sm overflow-x-auto max-w-full">
        {[
          { id: 'teachers', name: 'Teachers', icon: Users },
          { id: 'curriculum', name: 'Subjects', icon: BookOpen },
          { id: 'rooms', name: 'Classrooms & Labs', icon: School },
          { id: 'classes', name: 'Classes', icon: Layers },
          { id: 'schedule', name: 'Schedule', icon: Clock }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-lg shrink-0 transition-premium ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 hover:bg-gray-150 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.name}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ========================================================
            TAB: TEACHERS ONBOARDING
            ======================================================== */}
        {activeTab === 'teachers' && (
          <>
            {/* Input Form Column */}
            <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
              {/* Header and Toggle */}
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-3">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 font-outfit">
                  {editingTeacherId ? (
                    <>
                      <Edit className="h-5 w-5 text-indigo-600" /> Edit Teacher Details
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 text-indigo-600" /> Onboard Teacher
                    </>
                  )}
                </h2>
                {!editingTeacherId && (
                  <div className="flex bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setTeachersMode('single')}
                      className={`px-3 py-1 rounded-md transition-all ${teachersMode === 'single' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeachersMode('bulk')}
                      className={`px-3 py-1 rounded-md transition-all ${teachersMode === 'bulk' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      Bulk CSV
                    </button>
                  </div>
                )}
              </div>

              {teachersMode === 'single' ? (
                <form onSubmit={handleAddTeacher} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Teacher Name</label>
                    <input
                      type="text" required placeholder="Mrs. Jane Watson" value={tName} onChange={(e) => setTName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Employee ID</label>
                      <input
                        type="text" required placeholder="EMP1024" value={tEmpId} onChange={(e) => setTEmpId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Phone</label>
                      <input
                        type="text" placeholder="+12345678" value={tPhone} onChange={(e) => setTPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Email</label>
                    <input
                      type="email" required placeholder="jane@school.com" value={tEmail} onChange={(e) => setTEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Qualification</label>
                    <input
                      type="text" placeholder="M.Sc. Mathematics, B.Ed." value={tQual} onChange={(e) => setTQual(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                  {!editingTeacherId && (
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Temp Portal Password</label>
                      <input
                        type="text" placeholder="Password123" value={tPassword} onChange={(e) => setTPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                  )}

                  {editingTeacherId ? (
                    <div className="flex gap-3 mt-6">
                      <button
                        type="submit"
                        className="flex-1 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditTeacher}
                        className="px-4 py-2.5 border border-gray-250 text-gray-700 dark:text-zinc-300 dark:border-zinc-700 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-premium"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium mt-6"
                    >
                      Register Teacher
                    </button>
                  )}
                </form>
              ) : (
                <div className="space-y-5">
                  <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 p-4 rounded-xl text-xs space-y-2">
                    <p className="font-semibold text-indigo-900 dark:text-indigo-400 flex items-center gap-1.5">
                      <Info className="h-4 w-4 shrink-0" /> CSV Template Instructions
                    </p>
                    <p className="text-gray-650 dark:text-gray-400">
                      Upload a CSV file containing: <strong>Name, Employee ID, Email, Phone, Qualification, Password</strong> in the exact order.
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadCSVTemplate('teachers')}
                      className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Sample CSV
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Select CSV File</label>
                    <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 hover:border-indigo-500 dark:hover:border-indigo-500/50 p-6 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-premium relative">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => handleCSVUpload(e, 'teachers')}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <FileSpreadsheet className="h-8 w-8 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-600 dark:text-zinc-400">
                        {teachersFile ? teachersFile.name : 'Click or drag CSV file here'}
                      </span>
                    </div>
                  </div>

                  {teachersPreview.length > 0 && (
                    <div className="bg-gray-50 dark:bg-zinc-800/10 border border-gray-150 dark:border-zinc-850 p-3 rounded-xl max-h-[150px] overflow-y-auto">
                      <p className="text-xs font-bold text-gray-700 dark:text-zinc-300 mb-1.5">Parsed Preview ({teachersPreview.length} rows):</p>
                      <ul className="text-[11px] text-gray-500 divide-y divide-gray-100 dark:divide-zinc-850">
                        {teachersPreview.slice(0, 5).map((row, idx) => (
                          <li key={idx} className="py-1 text-left">
                            {row.name} ({row.employeeId}) - {row.email}
                          </li>
                        ))}
                        {teachersPreview.length > 5 && <li className="py-1 text-gray-400 italic text-left">and {teachersPreview.length - 5} more rows...</li>}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!teachersFile || loading}
                    onClick={() => handleBulkSubmit('teachers')}
                    className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? 'Uploading...' : `Upload ${teachersPreview.length || ''} Teachers`}
                  </button>
                </div>
              )}
            </div>

            {/* List Column */}
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 font-outfit">Active Teachers ({teachers.length})</h2>
              <div className="overflow-y-auto max-h-[500px]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                      <th className="pb-2">Name</th>
                      <th className="pb-2">Employee ID</th>
                      <th className="pb-2">Qualification</th>
                      <th className="pb-2 text-center">Status</th>
                      <th className="pb-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                    {teachers.map((t) => (
                      <tr key={t._id}>
                        <td className="py-3 font-semibold text-gray-900 dark:text-white">
                          {(t.userId as any)?.name}
                        </td>
                        <td className="py-3 text-gray-500">{t.employeeId}</td>
                        <td className="py-3 text-gray-500">{t.qualification || 'N/A'}</td>
                        <td className="py-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-green-50 text-green-700 dark:bg-green-950/20">
                            {(t.userId as any)?.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => startEditTeacher(t)}
                              className="text-indigo-650 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold inline-flex items-center gap-1 text-xs"
                            >
                              <Edit className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteTeacher(t._id, (t.userId as any)?.name)}
                              className="text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-1 text-xs"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ========================================================
            TAB: CURRICULUM (DEPARTMENTS & SUBJECTS)
            ======================================================== */}
        {activeTab === 'curriculum' && (
          <>
            {/* Input Form Column */}
            <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
              {/* Header and Toggle */}
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-3">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 font-outfit">
                  {editingSubjectId ? (
                    <>
                      <Edit className="h-5 w-5 text-indigo-600" /> Edit Subject Details
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 text-indigo-600" /> Onboard Subject
                    </>
                  )}
                </h2>
                {!editingSubjectId && (
                  <div className="flex bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setSubjectsMode('single')}
                      className={`px-3 py-1 rounded-md transition-all ${subjectsMode === 'single' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubjectsMode('bulk')}
                      className={`px-3 py-1 rounded-md transition-all ${subjectsMode === 'bulk' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      Bulk CSV
                    </button>
                  </div>
                )}
              </div>

              {subjectsMode === 'single' ? (
                <div className="space-y-6">
                  <form onSubmit={handleAddSubject} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Subject Name</label>
                      <input
                        type="text" required placeholder="Discrete Mathematics" value={sName} onChange={(e) => setSName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Subject Code</label>
                      <input
                        type="text" required placeholder="MATH101" value={sCode} onChange={(e) => setSCode(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Instructional Type</label>
                      <select
                        value={sType} onChange={(e) => setSType(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      >
                        <option value="THEORY">Theory Lecture</option>
                        <option value="PRACTICAL">Lab Practical (Requires Lab)</option>
                        <option value="COMBINED">Combined</option>
                        <option value="EXTRA">Extra & Activity Period (PT, Moral Science, etc.)</option>
                      </select>
                    </div>

                    {editingSubjectId ? (
                      <div className="flex gap-3 mt-6">
                        <button
                          type="submit"
                          className="flex-1 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditSubject}
                          className="px-4 py-2.5 border border-gray-250 text-gray-700 dark:text-zinc-300 dark:border-zinc-700 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-premium"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="submit"
                        className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium"
                      >
                        Onboard Subject
                      </button>
                    )}
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 p-4 rounded-xl text-xs space-y-2">
                    <p className="font-semibold text-indigo-900 dark:text-indigo-400 flex items-center gap-1.5">
                      <Info className="h-4 w-4 shrink-0" /> CSV Template Instructions
                    </p>
                    <p className="text-gray-650 dark:text-gray-400 text-left">
                      Upload a CSV containing: <strong>Subject Code, Subject Name, Department Name, Type</strong>.
                      <br/>
                      <span className="text-[10px] text-gray-450 dark:text-zinc-500 italic">Departments will be created automatically if they do not exist. Type: THEORY, PRACTICAL, or COMBINED.</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadCSVTemplate('subjects')}
                      className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Sample CSV
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Select CSV File</label>
                    <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 hover:border-indigo-500 dark:hover:border-indigo-500/50 p-6 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-premium relative">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => handleCSVUpload(e, 'subjects')}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <FileSpreadsheet className="h-8 w-8 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-600 dark:text-zinc-400">
                        {subjectsFile ? subjectsFile.name : 'Click or drag CSV file here'}
                      </span>
                    </div>
                  </div>

                  {subjectsPreview.length > 0 && (
                    <div className="bg-gray-50 dark:bg-zinc-800/10 border border-gray-150 dark:border-zinc-850 p-3 rounded-xl max-h-[150px] overflow-y-auto">
                      <p className="text-xs font-bold text-gray-700 dark:text-zinc-300 mb-1.5">Parsed Preview ({subjectsPreview.length} rows):</p>
                      <ul className="text-[11px] text-gray-500 divide-y divide-gray-100 dark:divide-zinc-850">
                        {subjectsPreview.slice(0, 5).map((row, idx) => (
                          <li key={idx} className="py-1 text-left">
                            {row.code} - {row.name} ({row.departmentName})
                          </li>
                        ))}
                        {subjectsPreview.length > 5 && <li className="py-1 text-gray-400 italic text-left">and {subjectsPreview.length - 5} more rows...</li>}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!subjectsFile || loading}
                    onClick={() => handleBulkSubmit('subjects')}
                    className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? 'Uploading...' : `Upload ${subjectsPreview.length || ''} Subjects`}
                  </button>
                </div>
              )}
            </div>

            {/* List Column */}
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 font-outfit">Onboarded Subjects ({subjects.length})</h2>
              <div className="overflow-y-auto max-h-[500px]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                      <th className="pb-2">Code</th>
                      <th className="pb-2">Name</th>
                      <th className="pb-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                    {subjects.map((sub) => (
                      <tr key={sub._id}>
                        <td className="py-3 font-semibold text-gray-900 dark:text-white">{sub.code}</td>
                        <td className="py-3 text-gray-500">
                          {sub.name}{' '}
                          {sub.type === 'PRACTICAL' && (
                            <span className="bg-purple-50 text-purple-600 dark:bg-purple-950/20 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Lab</span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => startEditSubject(sub)}
                              className="text-indigo-650 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold inline-flex items-center gap-1 text-xs"
                            >
                              <Edit className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteSubject(sub._id, sub.name)}
                              className="text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-1 text-xs"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ========================================================
            TAB: CLASSROOMS & LABS
            ======================================================== */}
        {activeTab === 'rooms' && (
          <>
            {/* Input Form Column */}
            <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
              {/* Header and Toggle */}
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-3">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 font-outfit">
                  <Plus className="h-5 w-5 text-indigo-600" /> Onboard Spaces
                </h2>
                <div className="flex bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setSpacesMode('single')}
                    className={`px-3 py-1 rounded-md transition-all ${spacesMode === 'single' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpacesMode('bulk')}
                    className={`px-3 py-1 rounded-md transition-all ${spacesMode === 'bulk' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                  >
                    Bulk CSV
                  </button>
                </div>
              </div>

              {spacesMode === 'single' ? (
                <div className="space-y-6">
                  <form onSubmit={handleAddRoom} className="space-y-4">
                    <h3 className="font-bold text-sm text-gray-650 dark:text-zinc-350 uppercase tracking-wider">
                      {editingRoomId ? 'Edit Classroom Details' : 'Onboard Classroom'}
                    </h3>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Classroom Name / Number</label>
                      <input
                        type="text" required placeholder="Room 302" value={rNumber} onChange={(e) => setRNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Desk Capacity</label>
                        <input
                          type="number" required min={1} value={rCapacity} onChange={(e) => setRCapacity(parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Room Classification</label>
                        <select
                          value={rType} onChange={(e) => setRType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        >
                          <option value="CLASSROOM">Classroom</option>
                          <option value="SMART_ROOM">Smart Room</option>
                          <option value="SEMINAR_HALL">Seminar Hall</option>
                          <option value="AUDITORIUM">Auditorium</option>
                        </select>
                      </div>
                    </div>

                    {editingRoomId ? (
                      <div className="flex gap-3">
                        <button type="submit" className="flex-1 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                          Save Changes
                        </button>
                        <button type="button" onClick={cancelEditRoom} className="px-4 py-2 border border-gray-250 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-premium">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                        Add Classroom
                      </button>
                    )}
                  </form>

                  <form onSubmit={handleAddLab} className="space-y-4 pt-6 border-t border-gray-150 dark:border-zinc-800">
                    <h3 className="font-bold text-sm text-gray-650 dark:text-zinc-355 uppercase tracking-wider">
                      {editingLabId ? 'Edit Laboratory Details' : 'Onboard Laboratory'}
                    </h3>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Lab Name / Number</label>
                      <input
                        type="text" required placeholder="Computer Lab A" value={lNumber} onChange={(e) => setLNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Capacity</label>
                        <input
                          type="number" required min={1} value={lCapacity} onChange={(e) => setLCapacity(parseInt(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Lab Type</label>
                        <select
                          value={lType} onChange={(e) => setLType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        >
                          <option value="COMPUTER">Computer Lab</option>
                          <option value="PHYSICS">Physics Lab</option>
                          <option value="CHEMISTRY">Chemistry Lab</option>
                          <option value="BIOLOGY">Biology Lab</option>
                        </select>
                      </div>
                    </div>

                    {editingLabId ? (
                      <div className="flex gap-3">
                        <button type="submit" className="flex-1 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                          Save Changes
                        </button>
                        <button type="button" onClick={cancelEditLab} className="px-4 py-2 border border-gray-250 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-premium">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                        Add Laboratory
                      </button>
                    )}
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 p-4 rounded-xl text-xs space-y-2">
                    <p className="font-semibold text-indigo-900 dark:text-indigo-400 flex items-center gap-1.5">
                      <Info className="h-4 w-4 shrink-0" /> CSV Template Instructions
                    </p>
                    <p className="text-gray-650 dark:text-gray-400 text-left">
                      Upload a CSV containing: <strong>Room Number, Capacity, Type, Category</strong>.
                      <br/>
                      <span className="text-[10px] text-gray-450 dark:text-zinc-500 italic">
                        Type: CLASSROOM or LABORATORY.
                        <br/>
                        Category: (For Classrooms) CLASSROOM, SMART_ROOM, SEMINAR_HALL, AUDITORIUM.
                        <br/>
                        Category: (For Laboratories) COMPUTER, PHYSICS, CHEMISTRY, BIOLOGY.
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadCSVTemplate('spaces')}
                      className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Sample CSV
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Select CSV File</label>
                    <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 hover:border-indigo-500 dark:hover:border-indigo-500/50 p-6 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-premium relative">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => handleCSVUpload(e, 'spaces')}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <FileSpreadsheet className="h-8 w-8 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-600 dark:text-zinc-400">
                        {spacesFile ? spacesFile.name : 'Click or drag CSV file here'}
                      </span>
                    </div>
                  </div>

                  {spacesPreview.length > 0 && (
                    <div className="bg-gray-50 dark:bg-zinc-800/10 border border-gray-150 dark:border-zinc-850 p-3 rounded-xl max-h-[150px] overflow-y-auto">
                      <p className="text-xs font-bold text-gray-700 dark:text-zinc-300 mb-1.5">Parsed Preview ({spacesPreview.length} rows):</p>
                      <ul className="text-[11px] text-gray-500 divide-y divide-gray-100 dark:divide-zinc-850">
                        {spacesPreview.slice(0, 5).map((row, idx) => (
                          <li key={idx} className="py-1 text-left">
                            {row.roomNumber} - {row.type} ({row.category}, Capacity: {row.capacity})
                          </li>
                        ))}
                        {spacesPreview.length > 5 && <li className="py-1 text-gray-400 italic text-left">and {spacesPreview.length - 5} more rows...</li>}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!spacesFile || loading}
                    onClick={() => handleBulkSubmit('spaces')}
                    className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? 'Uploading...' : `Upload ${spacesPreview.length || ''} Spaces`}
                  </button>
                </div>
              )}
            </div>

            {/* List Column */}
            <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 font-outfit">Active Spaces</h2>
              <div className="overflow-y-auto max-h-[500px] space-y-4">
                <div>
                  <h3 className="font-semibold text-sm text-gray-500 mb-2 uppercase tracking-wider">Classrooms ({rooms.length})</h3>
                  <table className="w-full text-left text-sm mb-6">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                        <th className="pb-1">Number</th>
                        <th className="pb-1">Classification</th>
                        <th className="pb-1 text-center">Capacity</th>
                        <th className="pb-1 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                      {rooms.map(r => (
                        <tr key={r._id}>
                          <td className="py-2.5 font-semibold text-gray-900 dark:text-white">{r.roomNumber}</td>
                          <td className="py-2.5 text-gray-500">{r.roomType}</td>
                          <td className="py-2.5 text-center text-gray-500">{r.capacity}</td>
                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button onClick={() => startEditRoom(r)} className="text-indigo-650 hover:text-indigo-800 font-semibold inline-flex items-center gap-1 text-xs">
                                <Edit className="h-3.5 w-3.5" /> Edit
                              </button>
                              <button onClick={() => handleDeleteRoom(r._id, r.roomNumber)} className="text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-1 text-xs">
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="font-semibold text-sm text-gray-500 mb-2 uppercase tracking-wider">Laboratories ({labs.length})</h3>
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-zinc-800 text-gray-400 text-xs font-semibold uppercase">
                        <th className="pb-1">Number</th>
                        <th className="pb-1">Lab Category</th>
                        <th className="pb-1 text-center">Capacity</th>
                        <th className="pb-1 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                      {labs.map(l => (
                        <tr key={l._id}>
                          <td className="py-2.5 font-semibold text-gray-900 dark:text-white">{l.roomNumber}</td>
                          <td className="py-2.5 text-gray-500">{l.roomType} Lab</td>
                          <td className="py-2.5 text-center text-gray-500">{l.capacity}</td>
                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button onClick={() => startEditLab(l)} className="text-indigo-650 hover:text-indigo-800 font-semibold inline-flex items-center gap-1 text-xs">
                                <Edit className="h-3.5 w-3.5" /> Edit
                              </button>
                              <button onClick={() => handleDeleteLab(l._id, l.roomNumber)} className="text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-1 text-xs">
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ========================================================
            TAB: CLASSES ONBOARDING
            ======================================================== */}
        {activeTab === 'classes' && (
          <>
            {/* Input Form Column */}
            <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
              {/* Header and Toggle */}
              <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-3">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 font-outfit">
                  {editingClassId ? (
                    <><Edit className="h-5 w-5 text-indigo-600" /> Edit Class</>
                  ) : (
                    <><Plus className="h-5 w-5 text-indigo-600" /> Onboard Class</>
                  )}
                </h2>
                {!editingClassId && (
                  <div className="flex bg-gray-100 dark:bg-zinc-800 p-0.5 rounded-lg text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setClassesMode('single')}
                      className={`px-3 py-1 rounded-md transition-all ${classesMode === 'single' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassesMode('bulk')}
                      className={`px-3 py-1 rounded-md transition-all ${classesMode === 'bulk' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500'}`}
                    >
                      Bulk CSV
                    </button>
                  </div>
                )}
              </div>

              {classesMode === 'single' ? (
                <form onSubmit={handleAddClass} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Class Name</label>
                      <input
                        type="text" required placeholder="e.g. CSE-A, Year 2" value={cName} onChange={(e) => setCName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Student Strength</label>
                      <input
                        type="number" required min={1} value={cStrength} onChange={(e) => setCStrength(parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Class Teacher</label>
                      <select
                        value={cTeacherId} onChange={(e) => setCTeacherId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      >
                        <option value="">Select Teacher (Optional)</option>
                        {teachers.map(t => (
                          <option key={t._id} value={t._id}>{(t.userId as any)?.name} ({t.employeeId})</option>
                        ))}
                      </select>
                  </div>

                  {/* CURRICULUM LOAD REQUIREMENTS */}
                  <div className="space-y-6 pt-4 border-t border-gray-200 dark:border-zinc-800">
                    {/* SECTION 1: ACADEMIC SUBJECTS */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider">Academic Load Allocation</h3>
                        <button
                          type="button" onClick={() => {
                            const firstAcad = subjects.find(s => s.type !== 'EXTRA');
                            setCRequirements([...cRequirements, {
                              subjectId: firstAcad ? firstAcad._id : '',
                              teacherId: '',
                              weeklyPeriods: firstAcad ? firstAcad.weeklyRequirements : 4,
                              labRequired: firstAcad ? firstAcad.type === 'PRACTICAL' : false,
                              preference: 5
                            }]);
                          }}
                          className="text-[11px] bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-2.5 py-1.5 rounded-lg font-semibold transition-all"
                        >
                          + Add Academic Subject
                        </button>
                      </div>

                      <div className="space-y-3">
                        {cRequirements.map((row, index) => {
                          const subObj = subjects.find(s => s._id === row.subjectId);
                          if (subObj && subObj.type === 'EXTRA') return null; // render in extra section instead
                          
                          const filteredTeachers = getFilteredTeachersForSubject(row.subjectId);

                          return (
                            <div key={index} className="bg-slate-50 dark:bg-zinc-800/30 p-3 rounded-xl border border-slate-200 dark:border-zinc-700/60 shadow-xs space-y-2.5">
                              {/* Line 1: Subject Select & Teacher Select */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <select
                                    required value={row.subjectId} onChange={(e) => {
                                      const selectedSubId = e.target.value;
                                      const sObj = subjects.find(s => s._id === selectedSubId);
                                      updateRequirementRow(index, 'subjectId', selectedSubId);
                                      if (sObj) {
                                        updateRequirementRow(index, 'labRequired', sObj.type === 'PRACTICAL');
                                        updateRequirementRow(index, 'weeklyPeriods', sObj.weeklyRequirements || 4);
                                        
                                        const validTeachers = getFilteredTeachersForSubject(selectedSubId);
                                        if (row.teacherId && !validTeachers.some(t => t._id === row.teacherId)) {
                                          updateRequirementRow(index, 'teacherId', '');
                                        }
                                      }
                                    }}
                                    className="w-full pl-2.5 pr-7 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-zinc-800 text-slate-800 dark:text-white truncate"
                                  >
                                    <option value="">Select Subject</option>
                                    {subjects.filter(s => s.type !== 'EXTRA').map(s => (
                                      <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <select
                                    required value={row.teacherId} onChange={(e) => updateRequirementRow(index, 'teacherId', e.target.value)}
                                    className="w-full pl-2.5 pr-7 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-zinc-800 text-slate-800 dark:text-white truncate"
                                  >
                                    <option value="">Select Teacher</option>
                                    {filteredTeachers.map(t => (
                                      <option key={t._id} value={t._id}>{(t.userId as any)?.name}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              {/* Line 2: Weekly Hours, Preference, & Remove Button */}
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-zinc-700/60">
                                <div className="flex items-center gap-2">
                                  {/* Weekly Hours */}
                                  <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                                    <span className="text-[10px] text-slate-400 font-medium">Load:</span>
                                    <input
                                      type="number" required min={1} max={12} value={row.weeklyPeriods}
                                      onChange={(e) => updateRequirementRow(index, 'weeklyPeriods', parseInt(e.target.value))}
                                      className="w-7 text-center text-xs border-0 p-0 focus:outline-none bg-transparent font-medium"
                                    />
                                    <span className="text-[10px] text-slate-400 font-medium">hr/wk</span>
                                  </div>

                                  {/* Preference Dropdown */}
                                  <select
                                    value={row.preference || 5} onChange={(e) => updateRequirementRow(index, 'preference', parseInt(e.target.value))}
                                    className="w-24 pl-2 pr-6 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-zinc-800 text-slate-800 dark:text-white truncate"
                                  >
                                    <option value="1">1st Pref</option>
                                    <option value="2">2nd Pref</option>
                                    <option value="3">3rd Pref</option>
                                    <option value="4">4th Pref</option>
                                    <option value="5">5th Pref</option>
                                    <option value="6">6th Pref</option>
                                    <option value="7">7th Pref</option>
                                  </select>
                                </div>

                                {/* Remove Button */}
                                <button
                                  type="button" onClick={() => removeRequirementRow(index)}
                                  className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 px-2.5 py-1 rounded-lg font-medium transition-all"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* SECTION 2: EXTRA & ACTIVITY PERIODS */}
                    <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-zinc-800">
                      <div className="flex justify-between items-center">
                        <h3 className="font-semibold text-xs text-slate-600 dark:text-slate-400 uppercase tracking-wider">Extra & Activity Periods</h3>
                        <button
                          type="button" onClick={() => {
                            const firstExtra = subjects.find(s => s.type === 'EXTRA');
                            setCRequirements([...cRequirements, {
                              subjectId: firstExtra ? firstExtra._id : '',
                              teacherId: '',
                              weeklyPeriods: firstExtra ? firstExtra.weeklyRequirements || 1 : 1,
                              labRequired: false,
                              preference: 5
                            }]);
                          }}
                          className="text-[11px] bg-amber-50 hover:bg-amber-100 text-amber-700 px-2.5 py-1.5 rounded-lg font-semibold transition-all"
                        >
                          + Add Extra Period
                        </button>
                      </div>

                      <div className="space-y-3">
                        {cRequirements.map((row, index) => {
                          const subObj = subjects.find(s => s._id === row.subjectId);
                          if (subObj && subObj.type !== 'EXTRA') return null; // render in academic section instead
                          
                          const filteredTeachers = getFilteredTeachersForSubject(row.subjectId);

                          return (
                            <div key={index} className="bg-amber-50/30 dark:bg-amber-950/10 p-3 rounded-xl border border-amber-200/50 dark:border-amber-900/30 shadow-xs space-y-2.5">
                              {/* Line 1: Activity Select & Teacher Select */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <select
                                    required value={row.subjectId} onChange={(e) => {
                                      const selectedSubId = e.target.value;
                                      const sObj = subjects.find(s => s._id === selectedSubId);
                                      updateRequirementRow(index, 'subjectId', selectedSubId);
                                      if (sObj) {
                                        updateRequirementRow(index, 'labRequired', sObj.type === 'PRACTICAL');
                                        updateRequirementRow(index, 'weeklyPeriods', sObj.weeklyRequirements || 1);
                                        
                                        const validTeachers = getFilteredTeachersForSubject(selectedSubId);
                                        if (row.teacherId && !validTeachers.some(t => t._id === row.teacherId)) {
                                          updateRequirementRow(index, 'teacherId', '');
                                        }
                                      }
                                    }}
                                    className="w-full pl-2.5 pr-7 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-zinc-800 text-slate-800 dark:text-white truncate"
                                  >
                                    <option value="">Select Activity</option>
                                    {subjects.filter(s => s.type === 'EXTRA').map(s => (
                                      <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <select
                                    required value={row.teacherId} onChange={(e) => updateRequirementRow(index, 'teacherId', e.target.value)}
                                    className="w-full pl-2.5 pr-7 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-zinc-800 text-slate-800 dark:text-white truncate"
                                  >
                                    <option value="">Select Teacher</option>
                                    {filteredTeachers.map(t => (
                                      <option key={t._id} value={t._id}>{(t.userId as any)?.name}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              {/* Line 2: Weekly Hours, Preference, & Remove Button */}
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-200/40 dark:border-zinc-700/60">
                                <div className="flex items-center gap-2">
                                  {/* Weekly Hours */}
                                  <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-2 py-1 rounded-lg">
                                    <span className="text-[10px] text-slate-400 font-medium">Load:</span>
                                    <input
                                      type="number" required min={1} max={12} value={row.weeklyPeriods}
                                      onChange={(e) => updateRequirementRow(index, 'weeklyPeriods', parseInt(e.target.value))}
                                      className="w-7 text-center text-xs border-0 p-0 focus:outline-none bg-transparent font-medium"
                                    />
                                    <span className="text-[10px] text-slate-400 font-medium">hr/wk</span>
                                  </div>

                                  {/* Preference Dropdown */}
                                  <select
                                    value={row.preference || 5} onChange={(e) => updateRequirementRow(index, 'preference', parseInt(e.target.value))}
                                    className="w-24 pl-2 pr-6 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-zinc-800 text-slate-800 dark:text-white truncate"
                                  >
                                    <option value="1">1st Pref</option>
                                    <option value="2">2nd Pref</option>
                                    <option value="3">3rd Pref</option>
                                    <option value="4">4th Pref</option>
                                    <option value="5">5th Pref</option>
                                    <option value="6">6th Pref</option>
                                    <option value="7">7th Pref</option>
                                  </select>
                                </div>

                                {/* Remove Button */}
                                <button
                                  type="button" onClick={() => removeRequirementRow(index)}
                                  className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 px-2.5 py-1 rounded-lg font-medium transition-all"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {editingClassId ? (
                    <div className="flex gap-3">
                      <button type="submit" className="flex-1 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium">
                        Save Changes
                      </button>
                      <button type="button" onClick={cancelEditClass} className="px-4 py-2.5 border border-gray-250 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-premium">
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium">
                      Create Class & Save Curriculum
                    </button>
                  )}
                </form>
              ) : (
                <div className="space-y-5">
                  <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 p-4 rounded-xl text-xs space-y-2">
                    <p className="font-semibold text-indigo-900 dark:text-indigo-400 flex items-center gap-1.5">
                      <Info className="h-4 w-4 shrink-0" /> CSV Template Instructions
                    </p>
                    <p className="text-gray-650 dark:text-gray-400 text-left">
                      Upload a CSV containing: <strong>Class Name, Strength, Class Teacher ID, Subject Code, Teacher ID, Weekly Periods</strong>.
                      <br/>
                      <span className="text-[10px] text-gray-450 dark:text-zinc-550 italic">
                        Multiple rows with the same Class Name will compile into a single class with multiple subject mappings.
                        <br/>
                        IDs refer to Employee IDs (e.g. EMP1024). Subject Code refers to the unique code (e.g. MATH101).
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadCSVTemplate('classes')}
                      className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Sample CSV
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Select CSV File</label>
                    <div className="border-2 border-dashed border-gray-200 dark:border-zinc-800 hover:border-indigo-500 dark:hover:border-indigo-500/50 p-6 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-premium relative">
                      <input
                        type="file"
                        accept=".csv"
                        onChange={(e) => handleCSVUpload(e, 'classes')}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <FileSpreadsheet className="h-8 w-8 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-600 dark:text-zinc-400">
                        {classesFile ? classesFile.name : 'Click or drag CSV file here'}
                      </span>
                    </div>
                  </div>

                  {classesPreview.length > 0 && (
                    <div className="bg-gray-50 dark:bg-zinc-800/10 border border-gray-150 dark:border-zinc-850 p-3 rounded-xl max-h-[150px] overflow-y-auto">
                      <p className="text-xs font-bold text-gray-700 dark:text-zinc-300 mb-1.5">Parsed Preview ({classesPreview.length} classes):</p>
                      <ul className="text-[11px] text-gray-500 divide-y divide-gray-100 dark:divide-zinc-850">
                        {classesPreview.slice(0, 3).map((cls, idx) => (
                          <li key={idx} className="py-1 text-left">
                            <strong>{cls.grade}</strong> (Strength: {cls.strength}, Teacher: {cls.classTeacherEmpId || 'None'})
                            <div className="pl-3 text-[10px] text-gray-400">
                              Subjects: {cls.subjectRequirements.map((r: any) => `${r.subjectCode} (${r.weeklyPeriods} periods)`).join(', ')}
                            </div>
                          </li>
                        ))}
                        {classesPreview.length > 3 && <li className="py-1 text-gray-400 italic text-left">and {classesPreview.length - 3} more classes...</li>}
                      </ul>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!classesFile || loading}
                    onClick={() => handleBulkSubmit('classes')}
                    className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {loading ? 'Uploading...' : `Upload ${classesPreview.length || ''} Classes`}
                  </button>
                </div>
              )}
            </div>

            {/* List Column */}
            <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 font-outfit">Classes ({classes.length})</h2>
              <div className="overflow-y-auto max-h-[500px] space-y-4">
                {classes.map((cls) => (
                  <div key={cls._id} className="border border-gray-150 dark:border-zinc-800 p-4 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-850 pb-2">
                      <div>
                        <span className="font-bold text-base text-gray-900 dark:text-white">{cls.grade}</span>
                        <span className="text-xs text-gray-500 ml-3">Teacher: {cls.classTeacherId ? (cls.classTeacherId.userId as any)?.name : 'None Assigned'}</span>
                      </div>
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => startEditClass(cls)}
                          className="text-indigo-650 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold inline-flex items-center gap-1 text-xs"
                        >
                          <Edit className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClass(cls._id, cls.grade)}
                          className="text-red-500 hover:text-red-700 font-semibold inline-flex items-center gap-1 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Subject Curriculum:</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        {cls.subjectRequirements.map((req: any, idx: number) => (
                          <div key={idx} className="bg-gray-50 dark:bg-zinc-800/10 p-2 rounded-xl flex justify-between">
                            <span className="font-medium text-gray-700 dark:text-zinc-300">{req.subjectId?.name}</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">{req.weeklyPeriods} P/W</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

        {/* ========================================================
            TAB: SCHEDULE CONFIGURATION
            ======================================================== */}
        {activeTab === 'schedule' && (
          <div className="lg:col-span-12 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

              {/* Left: Time & Period Settings */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
                <div className="border-b border-gray-100 dark:border-zinc-800 pb-3">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 font-outfit">
                    <Clock className="h-5 w-5 text-indigo-600" /> School Timing
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">Set school hours and period configuration</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">School Start Time</label>
                    <input
                      type="time" value={scheduleStartTime} onChange={e => setScheduleStartTime(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">School End Time</label>
                    <input
                      type="time" value={scheduleEndTime} onChange={e => setScheduleEndTime(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Period Duration (mins)</label>
                    <input
                      type="number" min={20} max={90} value={periodDuration} onChange={e => setPeriodDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Periods Per Day</label>
                    <input
                      type="number" min={1} max={12} value={periodsPerDay} onChange={e => setPeriodsPerDay(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>

                {/* Period Timeline Preview */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Daily Timeline Preview</p>
                  <div className="space-y-1.5">
                    {(() => {
                      const items: React.ReactNode[] = [];
                      let currentTime = scheduleStartTime;
                      const addMins = (time: string, mins: number) => {
                        const [h, m] = time.split(':').map(Number);
                        const total = h * 60 + m + mins;
                        return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
                      };
                      for (let i = 1; i <= periodsPerDay; i++) {
                        const end = addMins(currentTime, periodDuration);
                        items.push(
                          <div key={`p${i}`} className="flex items-center gap-3">
                            <span className="text-[10px] text-gray-400 w-20 shrink-0">{currentTime} – {end}</span>
                            <div className="flex-1 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 px-3 py-1 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                              Period {i}
                            </div>
                          </div>
                        );
                        currentTime = end;
                        const brk = scheduleBreaks.find(b => b.afterPeriod === i);
                        if (brk) {
                          const brkEnd = addMins(currentTime, brk.duration);
                          items.push(
                            <div key={`brk${i}`} className="flex items-center gap-3">
                              <span className="text-[10px] text-gray-400 w-20 shrink-0">{currentTime} – {brkEnd}</span>
                              <div className="flex-1 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 px-3 py-1 rounded-lg text-xs font-semibold text-amber-700 dark:text-amber-400">
                                {brk.name} ({brk.duration} min)
                              </div>
                            </div>
                          );
                          currentTime = brkEnd;
                        }
                      }
                      return items;
                    })()}
                  </div>
                </div>
              </div>

              {/* Right: Breaks & Lunch Config */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-800 pb-3">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 font-outfit">
                      <Sliders className="h-5 w-5 text-indigo-600" /> Breaks & Intervals
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">Define break/lunch slots and when they occur</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScheduleBreaks(prev => [...prev, { name: 'New Break', afterPeriod: 1, duration: 15 }])}
                    className="text-xs bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 px-3 py-1.5 rounded-lg font-semibold transition-premium"
                  >
                    + Add Break
                  </button>
                </div>

                {scheduleBreaks.length === 0 ? (
                  <p className="text-gray-400 text-sm text-center py-8">No breaks configured. Click "+ Add Break" to add one.</p>
                ) : (
                  <div className="space-y-4">
                    {scheduleBreaks.map((brk, idx) => (
                      <div key={idx} className="bg-gray-50 dark:bg-zinc-800/20 p-4 rounded-xl border border-gray-200/50 dark:border-zinc-800/50 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Break {idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setScheduleBreaks(prev => prev.filter((_, i) => i !== idx))}
                            className="text-red-400 hover:text-red-600 text-xs font-semibold"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="col-span-3">
                            <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Break Name</label>
                            <input
                              type="text" value={brk.name}
                              onChange={e => setScheduleBreaks(prev => prev.map((b, i) => i === idx ? { ...b, name: e.target.value } : b))}
                              placeholder="e.g. Short Break, Lunch"
                              className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">After Period #</label>
                            <input
                              type="number" min={1} max={periodsPerDay - 1} value={brk.afterPeriod}
                              onChange={e => setScheduleBreaks(prev => prev.map((b, i) => i === idx ? { ...b, afterPeriod: Number(e.target.value) } : b))}
                              className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Duration (minutes)</label>
                            <input
                              type="number" min={5} max={120} value={brk.duration}
                              onChange={e => setScheduleBreaks(prev => prev.map((b, i) => i === idx ? { ...b, duration: Number(e.target.value) } : b))}
                              className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  disabled={scheduleSaving}
                  onClick={async () => {
                    setScheduleSaving(true);
                    try {
                      await api.put('/school/config', {
                        schoolStartTime: scheduleStartTime,
                        schoolEndTime: scheduleEndTime,
                        breakTimes: scheduleBreaks.filter(b => b.duration <= 20).map(b => ({ name: b.name, start: '', end: '', afterPeriod: b.afterPeriod, duration: b.duration })),
                        lunchTimes: scheduleBreaks.filter(b => b.duration > 20).map(b => ({ name: b.name, start: '', end: '', afterPeriod: b.afterPeriod, duration: b.duration })),
                        periodsPerDay,
                        periodDuration
                      });
                      triggerNotification('Schedule settings saved successfully');
                    } catch (e: any) {
                      setError('Failed to save schedule: ' + (e.response?.data?.message || e.message));
                    } finally {
                      setScheduleSaving(false);
                    }
                  }}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-xl text-sm shadow-md transition-premium"
                >
                  {scheduleSaving ? 'Saving...' : 'Save Schedule Settings'}
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
