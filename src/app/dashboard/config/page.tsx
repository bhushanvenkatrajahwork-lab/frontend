'use client';

import { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { Plus, Sliders, Users, School, BookOpen, Layers, CheckCircle } from 'lucide-react';

export default function ConfigPage() {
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
  const [cGrade, setCGrade] = useState('');
  const [cSection, setCSection] = useState('');
  const [cTeacherId, setCTeacherId] = useState('');
  const [cStrength, setCStrength] = useState(35);
  const [cRequirements, setCRequirements] = useState<any[]>([{ subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false }]);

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
      setDepartments(dRes.data);
      setSubjects(sRes.data);
      setClasses(cRes.data);
      setRooms(rRes.data);
      setLabs(lRes.data);
    } catch (err) {
      console.error('Error fetching configuration lists', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const triggerNotification = (msg: string, isError: boolean = false) => {
    if (isError) {
      setError(msg);
      setTimeout(() => setError(''), 4000);
    } else {
      setMessage(msg);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  // --- SUBMIT HANDLERS ---
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/teachers/onboard', {
        name: tName,
        email: tEmail,
        password: tPassword,
        employeeId: tEmpId,
        qualification: tQual,
        phone: tPhone
      });
      triggerNotification('Teacher onboarded successfully');
      setTName('');
      setTEmail('');
      setTEmpId('');
      setTQual('');
      setTPhone('');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error onboarding teacher', true);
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
      await api.post('/config/subjects', {
        name: sName,
        code: sCode,
        departmentId: sDeptId,
        weeklyRequirements: sWeeklyReq,
        type: sType
      });
      triggerNotification('Subject added');
      setSName('');
      setSCode('');
      setSDeptId('');
      fetchData();
    } catch (err: any) {
      triggerNotification('Error adding subject', true);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/config/rooms', { roomNumber: rNumber, capacity: rCapacity, roomType: rType });
      triggerNotification('Classroom added');
      setRNumber('');
      fetchData();
    } catch (err: any) {
      triggerNotification('Error adding classroom', true);
    }
  };

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/config/labs', { roomNumber: lNumber, capacity: lCapacity, roomType: lType });
      triggerNotification('Laboratory added');
      setLNumber('');
      fetchData();
    } catch (err: any) {
      triggerNotification('Error adding laboratory', true);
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

      await api.post('/config/classes', {
        grade: cGrade,
        section: cSection,
        classTeacherId: cTeacherId || undefined,
        strength: cStrength,
        subjectRequirements: validReqs
      });
      triggerNotification('Grade section onboarded successfully');
      setCGrade('');
      setCSection('');
      setCTeacherId('');
      setCRequirements([{ subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false }]);
      fetchData();
    } catch (err: any) {
      triggerNotification(err.response?.data?.message || 'Error adding grade section', true);
    }
  };

  // Dynamically manage subject requirements list on Class setup
  const addRequirementRow = () => {
    setCRequirements([...cRequirements, { subjectId: '', teacherId: '', weeklyPeriods: 4, labRequired: false }]);
  };

  const updateRequirementRow = (index: number, field: string, value: any) => {
    const updated = [...cRequirements];
    updated[index][field] = value;
    setCRequirements(updated);
  };

  const removeRequirementRow = (index: number) => {
    setCRequirements(cRequirements.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-8 font-sans">
      <div>
        <h1 className="text-3xl font-extrabold font-outfit text-gray-900 dark:text-white">Configuration Panel</h1>
        <p className="text-gray-500 mt-1">Configure your staff details, departments, labs, and grade curricula.</p>
      </div>

      {message && (
        <div className="bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 p-4 rounded-xl border border-green-200 dark:border-green-900/30 flex items-center gap-2">
          <CheckCircle className="h-5 w-5" /> {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 p-4 rounded-xl border border-red-200 dark:border-red-900/30 flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-red-500" /> {error}
        </div>
      )}

      {/* Tabs Menu */}
      <div className="flex bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 p-1.5 rounded-xl shadow-sm overflow-x-auto max-w-full">
        {[
          { id: 'teachers', name: 'Teachers', icon: Users },
          { id: 'curriculum', name: 'Departments & Subjects', icon: BookOpen },
          { id: 'rooms', name: 'Classrooms & Labs', icon: School },
          { id: 'classes', name: 'Grade Classes', icon: Layers }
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
            <form onSubmit={handleAddTeacher} className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2 font-outfit">
                <Plus className="h-5 w-5 text-indigo-600" /> Register Teacher
              </h2>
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
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Temp Portal Password</label>
                <input
                  type="text" placeholder="Password123" value={tPassword} onChange={(e) => setTPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium mt-6"
              >
                Register Teacher
              </button>
            </form>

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
                      <th className="pb-2 text-right">Status</th>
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
                        <td className="py-3 text-right">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-green-50 text-green-700 dark:bg-green-950/20">
                            {(t.userId as any)?.status}
                          </span>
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
            <div className="lg:col-span-5 space-y-6">
              <form onSubmit={handleAddDepartment} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2 font-outfit">
                  <Plus className="h-5 w-5 text-indigo-600" /> Create Department
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Department Name</label>
                  <input
                    type="text" required placeholder="Computer Science" value={dName} onChange={(e) => setDName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                  Add Department
                </button>
              </form>

              <form onSubmit={handleAddSubject} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2 font-outfit">
                  <Plus className="h-5 w-5 text-indigo-600" /> Onboard Subject
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Subject Name</label>
                  <input
                    type="text" required placeholder="Discrete Mathematics" value={sName} onChange={(e) => setSName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Subject Code</label>
                    <input
                      type="text" required placeholder="MATH101" value={sCode} onChange={(e) => setSCode(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Weekly Periods</label>
                    <input
                      type="number" required min={1} max={10} value={sWeeklyReq} onChange={(e) => setSWeeklyReq(parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Department</label>
                  <select
                    required value={sDeptId} onChange={(e) => setSDeptId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                  </select>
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
                  </select>
                </div>
                <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                  Onboard Subject
                </button>
              </form>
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
                      <th className="pb-2">Department</th>
                      <th className="pb-2 text-right">Periods/Week</th>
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
                        <td className="py-3 text-gray-500">{sub.departmentId?.name || 'N/A'}</td>
                        <td className="py-3 text-right text-gray-500 font-semibold">{sub.weeklyRequirements}</td>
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
            <div className="lg:col-span-5 space-y-6">
              <form onSubmit={handleAddRoom} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2 font-outfit">
                  <Plus className="h-5 w-5 text-indigo-600" /> Onboard Classroom
                </h2>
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
                <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                  Add Classroom
                </button>
              </form>

              <form onSubmit={handleAddLab} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2 font-outfit">
                  <Plus className="h-5 w-5 text-indigo-600" /> Onboard Laboratory
                </h2>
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
                <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-xl text-sm transition-premium">
                  Add Laboratory
                </button>
              </form>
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
                        <th className="pb-1 text-right">Desk Capacity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                      {rooms.map(r => (
                        <tr key={r._id}>
                          <td className="py-2.5 font-semibold text-gray-900 dark:text-white">{r.roomNumber}</td>
                          <td className="py-2.5 text-gray-500">{r.roomType}</td>
                          <td className="py-2.5 text-right text-gray-500">{r.capacity}</td>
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
                        <th className="pb-1 text-right">Bench Capacity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
                      {labs.map(l => (
                        <tr key={l._id}>
                          <td className="py-2.5 font-semibold text-gray-900 dark:text-white">{l.roomNumber}</td>
                          <td className="py-2.5 text-gray-500">{l.roomType} Lab</td>
                          <td className="py-2.5 text-right text-gray-500">{l.capacity}</td>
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
            <form onSubmit={handleAddClass} className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 space-y-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-2 font-outfit">
                <Plus className="h-5 w-5 text-indigo-600" /> Onboard Grade Section
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Grade Level</label>
                  <input
                    type="text" required placeholder="6" value={cGrade} onChange={(e) => setCGrade(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Section Name</label>
                  <input
                    type="text" required placeholder="A" value={cSection} onChange={(e) => setCSection(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Class Teacher</label>
                  <select
                    value={cTeacherId} onChange={(e) => setCTeacherId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map(t => (
                      <option key={t._id} value={t._id}>{(t.userId as any)?.name} ({t.employeeId})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Student Strength</label>
                  <input
                    type="number" required min={1} value={cStrength} onChange={(e) => setCStrength(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-zinc-700 bg-transparent text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>

              {/* CURRICULUM LOAD REQUIREMENTS */}
              <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-zinc-800">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-gray-650 dark:text-gray-400 uppercase tracking-wider">Curriculum Load Allocation</h3>
                  <button
                    type="button" onClick={addRequirementRow}
                    className="text-xs bg-indigo-50 dark:bg-zinc-800 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 px-3 py-1.5 rounded-lg font-semibold transition-premium"
                  >
                    + Add Subject
                  </button>
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {cRequirements.map((row, index) => (
                    <div key={index} className="flex gap-2 items-center bg-gray-50 dark:bg-zinc-800/10 p-3 rounded-xl border border-gray-200/50 dark:border-zinc-800/50">
                      <select
                        required value={row.subjectId} onChange={(e) => {
                          const sObj = subjects.find(s => s._id === e.target.value);
                          updateRequirementRow(index, 'subjectId', e.target.value);
                          if (sObj) {
                            updateRequirementRow(index, 'labRequired', sObj.type === 'PRACTICAL');
                            updateRequirementRow(index, 'weeklyPeriods', sObj.weeklyRequirements);
                          }
                        }}
                        className="flex-1 min-w-0 px-2 py-1.5 rounded border border-gray-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none"
                      >
                        <option value="">Select Subject</option>
                        {subjects.map(s => <option key={s._id} value={s._id}>{s.name} ({s.code})</option>)}
                      </select>

                      <select
                        required value={row.teacherId} onChange={(e) => updateRequirementRow(index, 'teacherId', e.target.value)}
                        className="flex-1 min-w-0 px-2 py-1.5 rounded border border-gray-200 dark:border-zinc-700 bg-transparent text-xs focus:outline-none"
                      >
                        <option value="">Select Teacher</option>
                        {teachers.map(t => (
                          <option key={t._id} value={t._id}>{(t.userId as any)?.name}</option>
                        ))}
                      </select>

                      <input
                        type="number" required min={1} max={10} value={row.weeklyPeriods}
                        onChange={(e) => updateRequirementRow(index, 'weeklyPeriods', parseInt(e.target.value))}
                        className="w-14 px-2 py-1.5 rounded border border-gray-200 dark:border-zinc-700 bg-transparent text-xs text-center focus:outline-none"
                        placeholder="Hrs"
                      />

                      <button
                        type="button" onClick={() => removeRequirementRow(index)}
                        className="text-xs text-red-500 hover:text-red-700 px-2 py-1"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" className="w-full bg-indigo-650 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-premium">
                Create Class & Save Curriculum
              </button>
            </form>

            {/* List Column */}
            <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 font-outfit">Grade Classes ({classes.length})</h2>
              <div className="overflow-y-auto max-h-[500px] space-y-4">
                {classes.map((cls) => (
                  <div key={cls._id} className="border border-gray-150 dark:border-zinc-800 p-4 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center border-b border-gray-100 dark:border-zinc-850 pb-2">
                      <span className="font-bold text-base text-gray-900 dark:text-white">Class {cls.grade}{cls.section}</span>
                      <span className="text-xs text-gray-500">Teacher: {cls.classTeacherId ? (cls.classTeacherId.userId as any)?.name : 'None Assigned'}</span>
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
    </div>
  );
}
