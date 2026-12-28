import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Briefcase, Plus, Search, Calendar, Users, Layers, X, ArrowRight, CheckSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Projects() {
  const navigate = useNavigate();
  const { activeCompany } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProject, setNewProject] = useState({
    projectName: '',
    description: '',
    startDate: '',
    endDate: '',
    contractAmount: 0,
    progressMode: 'HYBRID',
  });

  // Jobs modal state
  const [selectedProjectForJobs, setSelectedProjectForJobs] = useState(null);
  const [projectJobs, setProjectJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [showAddJob, setShowAddJob] = useState(false);
  const [newJobForm, setNewJobForm] = useState({
    jobName: '',
    description: '',
    estimatedCost: 0,
  });
  const [savingJob, setSavingJob] = useState(false);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/projects?search=${search}`);
      setProjects(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [activeCompany, search]);

  const loadJobsForProject = async (projId) => {
    try {
      setLoadingJobs(true);
      const res = await apiRequest(`/jobs?projectId=${projId}`);
      setProjectJobs(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingJobs(false);
    }
  };

  const handleOpenJobs = (proj) => {
    setSelectedProjectForJobs(proj);
    setShowAddJob(false);
    loadJobsForProject(proj.id);
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newJobForm.jobName || !selectedProjectForJobs) return;
    setSavingJob(true);
    try {
      await apiRequest('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          projectId: selectedProjectForJobs.id,
          jobName: newJobForm.jobName,
          description: newJobForm.description,
          estimatedCost: Number(newJobForm.estimatedCost || 0),
        }),
      });
      setNewJobForm({ jobName: '', description: '', estimatedCost: 0 });
      setShowAddJob(false);
      await loadJobsForProject(selectedProjectForJobs.id);
      loadProjects();
    } catch (err) {
      alert(err.message || 'Failed to create job');
    } finally {
      setSavingJob(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/projects', {
        method: 'POST',
        body: JSON.stringify({
          ...newProject,
          companyId: activeCompany?.id,
          contractAmount: Number(newProject.contractAmount || 0),
        }),
      });
      setShowCreateModal(false);
      setNewProject({
        projectName: '',
        description: '',
        startDate: '',
        endDate: '',
        contractAmount: 0,
        progressMode: 'HYBRID',
      });
      loadProjects();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Projects</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage projects, phases, jobs, and execution hierarchy
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-3 border border-slate-200 rounded-xl flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or PRJ code..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-400">
          No projects found. Click "New Project" to start one.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {p.projectNumber}
                  </span>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {p.status}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 mt-1">{p.projectName}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                  {p.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>Progress ({p.progressMode})</span>
                    <span>{p.finalProgress || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${p.finalProgress || 0}%` }}
                    ></div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <button
                    onClick={() => handleOpenJobs(p)}
                    className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-semibold bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 transition-colors"
                    title="View & manage jobs under this project"
                  >
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>{p._count?.jobs || 0} Jobs</span>
                  </button>
                  <span>
                    Amount: ₹{(Number(p.contractAmount || 0) / 100).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Jobs under Project Modal */}
      {selectedProjectForJobs && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden text-xs">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <span>{selectedProjectForJobs.projectName}</span>
                    <span className="font-mono text-xs text-blue-600 bg-white px-2 py-0.5 rounded border border-blue-200">
                      {selectedProjectForJobs.projectNumber}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Jobs hierarchy under this project (Project → Job → Task → Subtask)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedProjectForJobs(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs">
                  Project Jobs ({projectJobs.length})
                </span>
                <button
                  onClick={() => setShowAddJob(!showAddJob)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddJob ? 'Close Form' : 'New Job'}</span>
                </button>
              </div>

              {/* Add Job Form */}
              {showAddJob && (
                <form
                  onSubmit={handleCreateJob}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <h4 className="font-bold text-slate-900 text-xs">Create New Job</h4>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Job Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Civil Excavation, Electrical Cabling"
                      value={newJobForm.jobName}
                      onChange={(e) => setNewJobForm({ ...newJobForm, jobName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Estimated Cost (₹)</label>
                      <input
                        type="number"
                        placeholder="0"
                        value={newJobForm.estimatedCost}
                        onChange={(e) => setNewJobForm({ ...newJobForm, estimatedCost: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Description</label>
                      <input
                        type="text"
                        placeholder="Job scope..."
                        value={newJobForm.description}
                        onChange={(e) => setNewJobForm({ ...newJobForm, description: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddJob(false)}
                      className="px-3 py-1 text-slate-600 hover:bg-slate-200 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingJob}
                      className="px-4 py-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg disabled:opacity-50 shadow-2xs"
                    >
                      {savingJob ? 'Saving...' : 'Save Job'}
                    </button>
                  </div>
                </form>
              )}

              {/* Jobs List */}
              {loadingJobs ? (
                <div className="p-8 text-center text-slate-400">Loading project jobs...</div>
              ) : projectJobs.length === 0 ? (
                <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No jobs found for this project yet. Click "New Job" to create one.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {projectJobs.map((j) => (
                    <div
                      key={j.id}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-mono text-[11px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200">
                            {j.jobNumber}
                          </span>
                          <span className="font-semibold text-slate-900 text-xs truncate">
                            {j.jobName}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-slate-100 text-slate-600">
                            {j.status}
                          </span>
                        </div>
                        {j.description && (
                          <p className="text-[11px] text-slate-500 truncate max-w-md">
                            {j.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                          <span>
                            Cost: ₹{(Number(j.estimatedCost || 0) / 100).toLocaleString('en-IN')}
                          </span>
                          <span>•</span>
                          <span className="text-blue-600 font-semibold">
                            {j._count?.tasks || 0} Tasks
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedProjectForJobs(null);
                          navigate('/tasks');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 transition-colors flex-shrink-0"
                        title="View tasks in Tasks page"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                        <span>Manage Tasks</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Tasks & subtasks rollup progress into Jobs and Projects
              </span>
              <button
                onClick={() => setSelectedProjectForJobs(null)}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4">Create New Project</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Project Name *</label>
                <input
                  type="text"
                  required
                  value={newProject.projectName}
                  onChange={(e) => setNewProject({ ...newProject, projectName: e.target.value })}
                  placeholder="e.g. Office Building Design & Survey"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows="3"
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  placeholder="Scope of work and details..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Contract Amount (₹)</label>
                  <input
                    type="number"
                    value={newProject.contractAmount}
                    onChange={(e) => setNewProject({ ...newProject, contractAmount: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Progress Mode</label>
                  <select
                    value={newProject.progressMode}
                    onChange={(e) => setNewProject({ ...newProject, progressMode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="HYBRID">Hybrid (Manual + Auto)</option>
                    <option value="AUTOMATIC">Automatic (From Tasks)</option>
                    <option value="MANUAL">Manual Entry</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Start Date</label>
                  <input
                    type="date"
                    value={newProject.startDate}
                    onChange={(e) => setNewProject({ ...newProject, startDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">End Date</label>
                  <input
                    type="date"
                    value={newProject.endDate}
                    onChange={(e) => setNewProject({ ...newProject, endDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

