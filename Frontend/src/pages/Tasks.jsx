import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../api/client';
import {
  CheckSquare,
  Plus,
  Check,
  Clock,
  AlertTriangle,
  X,
  Building2,
  Briefcase,
  CornerDownRight,
  Layers,
  Users,
  UserCheck,
  UserPlus,
  Search,
  Filter,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Tasks({ defaultWorkType = 'PROJECT' }) {
  const { activeCompany } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [projectJobs, setProjectJobs] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [selectedTask, setSelectedTask] = useState(null);
  const [progressVal, setProgressVal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [parentTask, setParentTask] = useState(null);

  // Quick Assign Modal State
  const [assigningTask, setAssigningTask] = useState(null);
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [savingAssign, setSavingAssign] = useState(false);
  const [assignSearch, setAssignSearch] = useState('');

  // New Task Form
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    projectId: '',
    jobId: '',
    parentTaskId: '',
    departmentId: '',
    estimatedHours: 4,
    assignedTo: [],
  });
  const [submitting, setSubmitting] = useState(false);

  // Normalized list of employees
  const employeeList = useMemo(() => {
    return employees
      .map((m) => ({
        id: m.user?.id || m.userId,
        name: m.user?.name || 'Staff Member',
        email: m.user?.email || '',
        employeeCode: m.employeeCode || '',
        designation: m.designation || '',
      }))
      .filter((e) => !!e.id);
  }, [employees]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/tasks?workType=${defaultWorkType}`);
      setTasks(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadContexts = async () => {
    try {
      const [empRes, projRes, deptRes] = await Promise.all([
        apiRequest('/employees').catch(() => ({ data: [] })),
        defaultWorkType === 'PROJECT'
          ? apiRequest('/projects?status=ACTIVE').catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
        defaultWorkType === 'INTERNAL'
          ? apiRequest('/departments').catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);
      setEmployees(empRes.data || []);
      if (defaultWorkType === 'PROJECT') {
        setProjects(projRes.data || []);
      } else {
        setDepartments(deptRes.data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTasks();
    loadContexts();
  }, [activeCompany, defaultWorkType]);

  // Load jobs when project changes in create form
  useEffect(() => {
    if (formData.projectId && defaultWorkType === 'PROJECT') {
      apiRequest(`/jobs?projectId=${formData.projectId}`)
        .then((res) => {
          setProjectJobs(res.data || []);
          if (res.data?.length > 0 && !formData.jobId) {
            setFormData((prev) => ({ ...prev, jobId: res.data[0].id }));
          }
        })
        .catch(console.error);
    } else {
      setProjectJobs([]);
    }
  }, [formData.projectId]);

  const handleUpdateProgress = async (taskId, newProgress) => {
    try {
      await apiRequest(`/tasks/${taskId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ progress: Number(newProgress) }),
      });
      setSelectedTask(null);
      loadTasks();
    } catch (e) {
      alert(e.message);
    }
  };

  const handleOpenCreateTask = () => {
    setParentTask(null);
    setFormData({
      title: '',
      description: '',
      priority: 'MEDIUM',
      projectId: projects[0]?.id || '',
      jobId: '',
      parentTaskId: '',
      departmentId: departments[0]?.id || '',
      estimatedHours: 4,
      assignedTo: [],
    });
    setShowCreateModal(true);
  };

  const handleOpenAddSubtask = (parent) => {
    setParentTask(parent);
    setFormData({
      title: '',
      description: '',
      priority: parent.priority || 'MEDIUM',
      projectId: parent.projectId || '',
      jobId: parent.jobId || '',
      parentTaskId: parent.id,
      departmentId: parent.departmentId || '',
      estimatedHours: 2,
      assignedTo: parent.assignedTo || [],
    });
    setShowCreateModal(true);
  };

  const handleOpenAssignModal = (task) => {
    setAssigningTask(task);
    setSelectedAssignees(task.assignedTo || []);
    setAssignSearch('');
  };

  const handleSaveAssignment = async () => {
    if (!assigningTask) return;
    try {
      setSavingAssign(true);
      await apiRequest(`/tasks/${assigningTask.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ userIds: selectedAssignees }),
      });
      setAssigningTask(null);
      loadTasks();
    } catch (e) {
      alert(e.message || 'Failed to assign employees');
    } finally {
      setSavingAssign(false);
    }
  };

  const toggleAssignee = (userId) => {
    setSelectedAssignees((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const toggleFormAssignee = (userId) => {
    setFormData((prev) => {
      const current = prev.assignedTo || [];
      const updated = current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId];
      return { ...prev, assignedTo: updated };
    });
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!formData.title) return;
    setSubmitting(true);
    try {
      await apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          companyId: activeCompany?.id,
          workType: defaultWorkType,
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          projectId: defaultWorkType === 'PROJECT' ? formData.projectId || undefined : undefined,
          jobId: defaultWorkType === 'PROJECT' ? formData.jobId || undefined : undefined,
          parentTaskId: formData.parentTaskId || undefined,
          taskLevel: formData.parentTaskId ? 'SUBTASK' : 'TASK',
          departmentId: defaultWorkType === 'INTERNAL' ? formData.departmentId || undefined : undefined,
          estimatedHours: Number(formData.estimatedHours || 0),
          assignedTo: formData.assignedTo || [],
        }),
      });
      setShowCreateModal(false);
      setParentTask(null);
      setFormData({
        title: '',
        description: '',
        priority: 'MEDIUM',
        projectId: '',
        jobId: '',
        parentTaskId: '',
        departmentId: '',
        estimatedHours: 4,
        assignedTo: [],
      });
      loadTasks();
    } catch (err) {
      alert(err.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    // Search filter
    if (search) {
      const s = search.toLowerCase();
      const matchTitle = t.title?.toLowerCase().includes(s);
      const matchDesc = t.description?.toLowerCase().includes(s);
      const matchProject = t.project?.projectName?.toLowerCase().includes(s);
      const matchJob = t.job?.jobName?.toLowerCase().includes(s);
      const matchAssignee = t.assignedUsers?.some((u) => u.name?.toLowerCase().includes(s));
      if (!matchTitle && !matchDesc && !matchProject && !matchJob && !matchAssignee) return false;
    }

    // Assignee filter
    if (assigneeFilter !== 'ALL') {
      if (assigneeFilter === 'UNASSIGNED') {
        if (t.assignedTo && t.assignedTo.length > 0) return false;
      } else {
        if (!t.assignedTo || !t.assignedTo.includes(assigneeFilter)) return false;
      }
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      if (t.status !== statusFilter) return false;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center shadow-soft-sm">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {defaultWorkType === 'PROJECT' ? 'Project Tasks & Subtasks' : 'Internal Office Operations'}
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  {filteredTasks.length} / {tasks.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Assign tasks and subtasks to employees, manage work packages, and track real-time progress
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleOpenCreateTask}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold rounded-lg shadow-soft-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-3.5 border border-slate-200/90 rounded-xl shadow-soft-sm flex flex-col md:flex-row items-stretch md:items-center gap-3 text-xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, subtasks, project, or employee name..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
          />
        </div>

        {/* Assignee Filter */}
        <div className="flex items-center gap-1.5">
          <Users className="w-4 h-4 text-slate-400" />
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned Tasks</option>
            {employeeList.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} {emp.designation ? `(${emp.designation})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="BLOCKED">BLOCKED</option>
          </select>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-soft-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading tasks...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-12 text-center">
            <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-2 opacity-60" />
            <p className="text-xs font-semibold text-slate-700">No matching tasks or subtasks found</p>
            <p className="text-[11px] text-slate-400 mt-1">Adjust filters or click "New Task" above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Task Title / Level</th>
                  <th className="px-4 py-3">Context & Job</th>
                  <th className="px-4 py-3">Assigned Employees</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.map((t) => {
                  const isSubtask = t.taskLevel === 'SUBTASK' || !!t.parentTaskId;
                  const progress = Number(t.finalProgress || 0);
                  const assignees = t.assignedUsers || [];

                  return (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Title & Level */}
                      <td className="px-4 py-3">
                        <div className={`flex items-start gap-2 ${isSubtask ? 'pl-5 relative' : ''}`}>
                          {isSubtask && (
                            <span className="absolute left-2 top-2 w-2.5 h-2.5 border-l-2 border-b-2 border-purple-300 rounded-bl-sm pointer-events-none" />
                          )}
                          {isSubtask ? (
                            <CornerDownRight className="w-3.5 h-3.5 text-purple-600 flex-shrink-0 mt-0.5" />
                          ) : (
                            <CheckSquare className="w-3.5 h-3.5 text-blue-600 flex-shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isSubtask && (
                                <span className="text-[9px] bg-purple-50 text-purple-700 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider border border-purple-200">
                                  Subtask
                                </span>
                              )}
                              <span className="font-bold text-slate-900">{t.title}</span>
                            </div>
                            {t.description && (
                              <p className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                                {t.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Context & Job */}
                      <td className="px-4 py-3 text-slate-600">
                        <p className="font-semibold text-slate-800">
                          {t.project?.projectName || t.department?.departmentName || '—'}
                        </p>
                        {t.job && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60 mt-1">
                            <Layers className="w-3 h-3 text-blue-600" />
                            {t.job.jobName || t.job.jobNumber}
                          </span>
                        )}
                      </td>

                      {/* Assigned Employees */}
                      <td className="px-4 py-3">
                        {assignees.length > 0 ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {assignees.map((u) => (
                              <span
                                key={u.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs"
                                title={u.email}
                              >
                                <span className="w-3.5 h-3.5 rounded-full bg-indigo-200 text-indigo-800 flex items-center justify-center text-[9px] font-bold">
                                  {u.name?.[0]?.toUpperCase() || 'U'}
                                </span>
                                <span className="truncate max-w-[110px]">{u.name}</span>
                              </span>
                            ))}
                            <button
                              onClick={() => handleOpenAssignModal(t)}
                              className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold px-1 py-0.2 rounded hover:bg-indigo-50 transition-colors"
                              title="Modify assigned employees"
                            >
                              Edit
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenAssignModal(t)}
                            className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-indigo-600 font-semibold px-2 py-1 rounded-lg border border-dashed border-slate-300 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all cursor-pointer"
                            title="Assign to staff"
                          >
                            <UserPlus className="w-3 h-3 text-indigo-500" />
                            <span>Assign</span>
                          </button>
                        )}
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            t.priority === 'URGENT'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : t.priority === 'HIGH'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              t.priority === 'URGENT'
                                ? 'bg-rose-500'
                                : t.priority === 'HIGH'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          />
                          {t.priority}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                          {t.status}
                        </span>
                      </td>

                      {/* Progress */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/60">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${
                                progress >= 100
                                  ? 'bg-emerald-500'
                                  : progress > 50
                                  ? 'bg-blue-600'
                                  : 'bg-amber-500'
                              }`}
                              style={{
                                width: `${Math.min(100, progress)}%`,
                              }}
                            ></div>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-slate-700 tabular-nums">
                            {progress.toFixed(0)}%
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Assign button */}
                          <button
                            onClick={() => handleOpenAssignModal(t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200/80 transition-colors"
                            title="Assign or reassign employees"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Assign</span>
                          </button>

                          {/* Subtask button (only for top-level tasks) */}
                          {!isSubtask && (
                            <button
                              onClick={() => handleOpenAddSubtask(t)}
                              className="px-2.5 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg text-[11px] font-semibold border border-purple-200/80 transition-colors"
                              title="Add subtask under this task"
                            >
                              + Subtask
                            </button>
                          )}

                          {/* Edit progress */}
                          <button
                            onClick={() => {
                              setSelectedTask(t);
                              setProgressVal(Number(t.finalProgress || 0));
                            }}
                            className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-[11px] font-semibold border border-blue-200/80 transition-colors"
                          >
                            Edit %
                          </button>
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

      {/* ======================================================== */}
      {/* QUICK ASSIGN EMPLOYEES MODAL */}
      {/* ======================================================== */}
      {assigningTask && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-soft-xl border border-slate-200 w-full max-w-lg p-6 text-xs flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Assign Employees to {assigningTask.taskLevel === 'SUBTASK' ? 'Subtask' : 'Task'}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate max-w-sm mt-0.5">
                    {assigningTask.title}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAssigningTask(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Task Info Pill */}
            <div className="my-3 p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between flex-shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Context</span>
                <span className="font-semibold text-slate-800">
                  {assigningTask.project?.projectName || assigningTask.department?.departmentName || 'General Workspace'}
                  {assigningTask.job?.jobName ? ` • Job: ${assigningTask.job.jobName}` : ''}
                </span>
              </div>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200/60">
                {selectedAssignees.length} Selected
              </span>
            </div>

            {/* Search filter for employees */}
            <div className="relative mb-3 flex-shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={assignSearch}
                onChange={(e) => setAssignSearch(e.target.value)}
                placeholder="Search staff by name, designation, or code..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Employee Checkboxes List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl p-1 bg-slate-50/50">
              {employeeList.length === 0 ? (
                <div className="p-6 text-center text-slate-400">
                  No registered employees found. Add staff under Organization &gt; Employees first.
                </div>
              ) : (
                employeeList
                  .filter((emp) => {
                    if (!assignSearch) return true;
                    const s = assignSearch.toLowerCase();
                    return (
                      emp.name?.toLowerCase().includes(s) ||
                      emp.email?.toLowerCase().includes(s) ||
                      emp.designation?.toLowerCase().includes(s) ||
                      emp.employeeCode?.toLowerCase().includes(s)
                    );
                  })
                  .map((emp) => {
                    const isSelected = selectedAssignees.includes(emp.id);
                    return (
                      <label
                        key={emp.id}
                        className={`p-2.5 flex items-center justify-between gap-3 rounded-lg cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50/70 border-indigo-200' : 'hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleAssignee(emp.id)}
                            className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 shadow-2xs">
                            {emp.name?.[0]?.toUpperCase() || 'E'}
                          </div>
                          <div className="overflow-hidden">
                            <p className="font-bold text-slate-900 truncate leading-tight">{emp.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {emp.designation || 'Staff'} {emp.employeeCode ? `• [${emp.employeeCode}]` : ''}
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200 shadow-2xs">
                            Assigned
                          </span>
                        )}
                      </label>
                    );
                  })
              )}
            </div>

            {/* Quick Actions & Submit */}
            <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 mt-3 flex-shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedAssignees(employeeList.map((e) => e.id))}
                  className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1 rounded hover:bg-indigo-50"
                >
                  Select All
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedAssignees([])}
                  className="text-[11px] text-slate-500 hover:text-slate-700 font-semibold px-2 py-1 rounded hover:bg-slate-100"
                >
                  Clear All
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAssigningTask(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingAssign}
                  onClick={handleSaveAssignment}
                  className="px-4 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-lg text-xs font-semibold shadow-soft-sm transition disabled:opacity-50"
                >
                  {savingAssign ? 'Saving...' : 'Save Assignment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CREATE TASK / SUBTASK MODAL */}
      {/* ======================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-soft-xl border border-slate-200 w-full max-w-lg p-6 text-xs my-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4 flex-shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-blue-600" />
                {parentTask
                  ? 'Add Subtask'
                  : defaultWorkType === 'PROJECT'
                  ? 'Create Project Task'
                  : 'Create Internal Task'}
              </h3>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setParentTask(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {parentTask && (
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-purple-900 mb-3 flex items-start gap-2 flex-shrink-0">
                <CornerDownRight className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[11px]">Subtask Hierarchy</p>
                  <p className="text-[11px] text-purple-700">
                    Adding subtask under parent task: <strong className="text-purple-900">{parentTask.title}</strong>
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateTask} className="space-y-3.5 flex-1 overflow-y-auto pr-1">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {parentTask ? 'Subtask Title *' : 'Task Title *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    parentTask
                      ? 'e.g. Concrete slump test, Safety checklist'
                      : 'e.g. Foundation Soil Inspection, HR Payroll Audit'
                  }
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows="2"
                  placeholder="Task scope, acceptance criteria, or notes..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none transition-all"
                />
              </div>

              {/* Assign to Employees in Create Form */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Assign Employees ({formData.assignedTo?.length || 0} selected)</span>
                  </label>
                </div>
                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50/60 divide-y divide-slate-100">
                  {employeeList.length === 0 ? (
                    <div className="p-3 text-slate-400 text-center text-[11px]">No registered employees found</div>
                  ) : (
                    employeeList.map((emp) => {
                      const isSelected = formData.assignedTo?.includes(emp.id);
                      return (
                        <label
                          key={emp.id}
                          className="py-1.5 px-2 flex items-center gap-2 cursor-pointer hover:bg-white rounded transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleFormAssignee(emp.id)}
                            className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span className="font-medium text-slate-800 text-[11px] truncate flex-1">
                            {emp.name} {emp.designation ? `(${emp.designation})` : ''}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {defaultWorkType === 'PROJECT' ? (
                <>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Link to Project</label>
                    <select
                      value={formData.projectId}
                      disabled={!!parentTask}
                      onChange={(e) =>
                        setFormData({ ...formData, projectId: e.target.value, jobId: '' })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                    >
                      <option value="">Select a project...</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.projectName} ({p.projectNumber})
                        </option>
                      ))}
                    </select>
                  </div>

                  {projectJobs.length > 0 && (
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">
                        Link to Job (under Project)
                      </label>
                      <select
                        value={formData.jobId}
                        disabled={!!parentTask && !!parentTask.jobId}
                        onChange={(e) => setFormData({ ...formData, jobId: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                      >
                        <option value="">Select a job...</option>
                        {projectJobs.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.jobName} ({j.jobNumber})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Link to Department</label>
                  <select
                    value={formData.departmentId}
                    disabled={!!parentTask}
                    onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                  >
                    <option value="">Select department...</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.departmentName} ({d.departmentCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Est. Hours</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.estimatedHours}
                    onChange={(e) => setFormData({ ...formData, estimatedHours: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-semibold shadow-soft-sm transition disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PROGRESS UPDATE MODAL */}
      {/* ======================================================== */}
      {selectedTask && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-soft-xl border border-slate-200 w-full max-w-sm p-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Update Task Progress</h3>
                <p className="text-[11px] text-slate-500 truncate max-w-[220px]">{selectedTask.title}</p>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-baseline mb-2">
                  <span className="font-semibold text-slate-700">Progress Percentage</span>
                  <span className="text-blue-700 text-lg font-extrabold font-mono tabular-nums">{progressVal}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progressVal}
                  onChange={(e) => setProgressVal(e.target.value)}
                  className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-100 rounded-lg"
                />

                {/* Quick Presets */}
                <div className="flex items-center justify-between gap-1.5 mt-3">
                  {[0, 25, 50, 75, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setProgressVal(preset)}
                      className={`flex-1 py-1 rounded text-[10px] font-bold border transition-all ${
                        Number(progressVal) === preset
                          ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateProgress(selectedTask.id, progressVal)}
                  className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-lg shadow-soft-sm transition-all"
                >
                  Save Progress
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
