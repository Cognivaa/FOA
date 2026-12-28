import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import {
  Layers,
  Plus,
  Search,
  CheckSquare,
  X,
  Briefcase,
  Filter,
  Users,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Jobs() {
  const navigate = useNavigate();
  const { activeCompany } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [savingJob, setSavingJob] = useState(false);
  const [jobForm, setJobForm] = useState({
    projectId: '',
    jobName: '',
    description: '',
    estimatedCost: 0,
    progressMode: 'HYBRID',
    billingMode: 'MULTIPLE',
    assignedTo: [],
  });

  // Quick Assign Modal State
  const [assigningJob, setAssigningJob] = useState(null);
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [savingAssign, setSavingAssign] = useState(false);
  const [assignSearch, setAssignSearch] = useState('');

  // Normalized employee list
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

  const loadData = async () => {
    try {
      setLoading(true);
      let query = '';
      if (selectedProjectId) query += `&projectId=${selectedProjectId}`;
      if (statusFilter !== 'ALL') query += `&status=${statusFilter}`;
      const [jobsRes, projectsRes, empRes] = await Promise.all([
        apiRequest(`/jobs?${query}`),
        apiRequest('/projects?status=ACTIVE'),
        apiRequest('/employees').catch(() => ({ data: [] })),
      ]);
      setJobs(jobsRes.data || []);
      setProjects(projectsRes.data || []);
      setEmployees(empRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeCompany, selectedProjectId, statusFilter]);

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!jobForm.projectId || !jobForm.jobName) {
      alert('Please select a project and provide a job title');
      return;
    }
    setSavingJob(true);
    try {
      await apiRequest('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          projectId: jobForm.projectId,
          jobName: jobForm.jobName,
          description: jobForm.description,
          estimatedCost: Number(jobForm.estimatedCost || 0),
          progressMode: jobForm.progressMode,
          billingPolicy: {
            mode: jobForm.billingMode,
            allowPartialBilling: true,
          },
          assignedTo: jobForm.assignedTo || [],
        }),
      });
      setShowCreateModal(false);
      setJobForm({
        projectId: '',
        jobName: '',
        description: '',
        estimatedCost: 0,
        progressMode: 'HYBRID',
        billingMode: 'MULTIPLE',
        assignedTo: [],
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to create job');
    } finally {
      setSavingJob(false);
    }
  };

  const handleUpdateStatus = async (jobId, newStatus) => {
    try {
      await apiRequest(`/jobs/${jobId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to update job status');
    }
  };

  const handleOpenAssignModal = (job) => {
    setAssigningJob(job);
    setSelectedAssignees(job.assignedTo || []);
    setAssignSearch('');
  };

  const handleSaveAssignment = async () => {
    if (!assigningJob) return;
    try {
      setSavingAssign(true);
      await apiRequest(`/jobs/${assigningJob.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ userIds: selectedAssignees }),
      });
      setAssigningJob(null);
      loadData();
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
    setJobForm((prev) => {
      const current = prev.assignedTo || [];
      const updated = current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId];
      return { ...prev, assignedTo: updated };
    });
  };

  const filteredJobs = jobs.filter((j) => {
    if (search) {
      const s = search.toLowerCase();
      const matchName = j.jobName?.toLowerCase().includes(s);
      const matchNum = j.jobNumber?.toLowerCase().includes(s);
      const matchProj = j.project?.projectName?.toLowerCase().includes(s);
      const matchAssignee = j.assignedUsers?.some((u) => u.name?.toLowerCase().includes(s));
      if (!matchName && !matchNum && !matchProj && !matchAssignee) return false;
    }

    if (assigneeFilter !== 'ALL') {
      if (assigneeFilter === 'UNASSIGNED') {
        if (j.assignedTo && j.assignedTo.length > 0) return false;
      } else {
        if (!j.assignedTo || !j.assignedTo.includes(assigneeFilter)) return false;
      }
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
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  Jobs & Work Packages
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  {filteredJobs.length} / {jobs.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage project execution jobs, assign team leads & specialists, track costs, and link tasks
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setJobForm({
              projectId: projects[0]?.id || '',
              jobName: '',
              description: '',
              estimatedCost: 0,
              progressMode: 'HYBRID',
              billingMode: 'MULTIPLE',
              assignedTo: [],
            });
            setShowCreateModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold rounded-lg shadow-soft-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Job</span>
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
            placeholder="Search by job name, code, project, or assigned staff..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
          />
        </div>

        {/* Project Filter */}
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-slate-400" />
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.projectName} ({p.projectNumber})
              </option>
            ))}
          </select>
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
            <option value="UNASSIGNED">Unassigned Jobs</option>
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
            <option value="BILLED">BILLED</option>
          </select>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-soft-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading jobs...</div>
        ) : filteredJobs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Layers className="w-10 h-10 text-slate-300 mx-auto opacity-60" />
            <h4 className="text-sm font-semibold text-slate-700">No jobs found</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Convert an approved quotation or click "New Job" to create a work package under a project.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Job Code & Title</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Assigned Staff</th>
                  <th className="px-4 py-3">Estimated Cost</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Tasks</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJobs.map((j) => {
                  const assignees = j.assignedUsers || [];
                  return (
                    <tr key={j.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Job Title & Number */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-mono text-[11px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                            {j.jobNumber}
                          </span>
                          <span className="font-bold text-slate-900 text-xs">{j.jobName}</span>
                        </div>
                        {j.description && (
                          <p className="text-[11px] text-slate-400 truncate max-w-sm">{j.description}</p>
                        )}
                      </td>

                      {/* Linked Project */}
                      <td className="px-4 py-3 text-slate-600">
                        {j.project ? (
                          <div>
                            <p className="font-semibold text-slate-800">{j.project.projectName}</p>
                            <span className="font-mono text-[10px] text-slate-400">
                              {j.project.projectNumber}
                            </span>
                          </div>
                        ) : (
                          '—'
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
                              onClick={() => handleOpenAssignModal(j)}
                              className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold px-1 py-0.2 rounded hover:bg-indigo-50 transition-colors"
                              title="Modify assigned employees"
                            >
                              Edit
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenAssignModal(j)}
                            className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-indigo-600 font-semibold px-2 py-1 rounded-lg border border-dashed border-slate-300 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all cursor-pointer"
                            title="Assign to staff"
                          >
                            <UserPlus className="w-3 h-3 text-indigo-500" />
                            <span>Assign</span>
                          </button>
                        )}
                      </td>

                      {/* Estimated Cost */}
                      <td className="px-4 py-3 font-semibold text-slate-900 font-mono tabular-nums">
                        ₹{(Number(j.estimatedCost || 0) / 100).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                        })}
                      </td>

                      {/* Status dropdown */}
                      <td className="px-4 py-3">
                        <select
                          value={j.status}
                          onChange={(e) => handleUpdateStatus(j.id, e.target.value)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer focus:outline-none ${
                            j.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : j.status === 'IN_PROGRESS'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : j.status === 'BILLED'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="BILLED">BILLED</option>
                        </select>
                      </td>

                      {/* Progress */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/60">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, Number(j.finalProgress || 0))}%` }}
                            ></div>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-slate-700 tabular-nums">
                            {Number(j.finalProgress || 0).toFixed(0)}%
                          </span>
                        </div>
                      </td>

                      {/* Tasks count */}
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-[11px]">
                          <CheckSquare className="w-3 h-3 text-blue-600" />
                          <span>{j._count?.tasks || 0} Tasks</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Assign button */}
                          <button
                            onClick={() => handleOpenAssignModal(j)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold border border-indigo-200/80 transition-colors"
                            title="Assign or reassign employees"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Assign</span>
                          </button>

                          <button
                            onClick={() => navigate('/tasks')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold border border-slate-200 transition-colors"
                            title="Manage Tasks for this Job"
                          >
                            <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                            <span>Tasks</span>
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
      {/* QUICK ASSIGN EMPLOYEES TO JOB MODAL */}
      {/* ======================================================== */}
      {assigningJob && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-soft-xl border border-slate-200 w-full max-w-lg p-6 text-xs flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Assign Employees to Job
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate max-w-sm mt-0.5">
                    {assigningJob.jobNumber} • {assigningJob.jobName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAssigningJob(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Job Context Strip */}
            <div className="my-3 p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between flex-shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Project</span>
                <span className="font-semibold text-slate-800">
                  {assigningJob.project?.projectName} ({assigningJob.project?.projectNumber})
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
                  onClick={() => setAssigningJob(null)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingAssign}
                  onClick={handleSaveAssignment}
                  className="px-4 py-1.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-indigo-700 text-white rounded-lg text-xs font-semibold shadow-soft-sm transition disabled:opacity-50"
                >
                  {savingAssign ? 'Saving...' : 'Save Assignment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CREATE JOB MODAL */}
      {/* ======================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-soft-xl border border-slate-200 w-full max-w-lg p-6 text-xs my-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4 flex-shrink-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>Create New Job</span>
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-3.5 flex-1 overflow-y-auto pr-1">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Project *</label>
                <select
                  required
                  value={jobForm.projectId}
                  onChange={(e) => setJobForm({ ...jobForm, projectId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="">Select project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectName} ({p.projectNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scope of Work & Services, Excavation, Structural Survey"
                  value={jobForm.jobName}
                  onChange={(e) => setJobForm({ ...jobForm, jobName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows="2"
                  placeholder="Job scope, deliverables, or specifications..."
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Assign to Employees in Create Job Form */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Assign Employees ({jobForm.assignedTo?.length || 0} selected)</span>
                  </label>
                </div>
                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50/60 divide-y divide-slate-100">
                  {employeeList.length === 0 ? (
                    <div className="p-3 text-slate-400 text-center text-[11px]">No registered employees found</div>
                  ) : (
                    employeeList.map((emp) => {
                      const isSelected = jobForm.assignedTo?.includes(emp.id);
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Estimated Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={jobForm.estimatedCost}
                    onChange={(e) => setJobForm({ ...jobForm, estimatedCost: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Progress Mode</label>
                  <select
                    value={jobForm.progressMode}
                    onChange={(e) => setJobForm({ ...jobForm, progressMode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="HYBRID">Hybrid (Manual + Auto)</option>
                    <option value="AUTOMATIC">Automatic (From Tasks)</option>
                    <option value="MANUAL">Manual Entry</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingJob}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-lg shadow-soft-sm disabled:opacity-50"
                >
                  {savingJob ? 'Creating Job...' : 'Create Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


