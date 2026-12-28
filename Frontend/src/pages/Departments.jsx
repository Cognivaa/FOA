import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  FolderTree,
  Users,
  Search,
  CheckCircle,
  XCircle,
  X,
  Layers,
  ArrowRight,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Departments() {
  const { activeCompany } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showCreateDept, setShowCreateDept] = useState(false);
  const [selectedDeptForCategories, setSelectedDeptForCategories] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Create Dept Form
  const [formData, setFormData] = useState({
    departmentName: '',
    departmentCode: '',
    managerUserId: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDepartments();
    fetchEmployees();
  }, [activeCompany?.id]);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/departments');
      setDepartments(res.data.data || []);
    } catch (err) {
      console.error('Failed to load departments', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data.data?.employees || []);
    } catch (err) {
      console.error('Failed to load employees', err);
    }
  };

  const handleCreateDept = async (e) => {
    e.preventDefault();
    if (!formData.departmentName || !formData.departmentCode) {
      setError('Name and Department Code are required');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.post('/departments', {
        ...formData,
        companyId: activeCompany?.id,
        managerUserId: formData.managerUserId || undefined,
      });
      setShowCreateDept(false);
      setFormData({ departmentName: '', departmentCode: '', managerUserId: '' });
      fetchDepartments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create department');
    } finally {
      setSubmitting(false);
    }
  };

  const openCategoriesModal = async (dept) => {
    setSelectedDeptForCategories(dept);
    setLoadingCategories(true);
    try {
      const res = await api.get(`/work-categories?departmentId=${dept.id}`);
      setCategories(res.data.data || []);
    } catch (err) {
      console.error('Failed to load work categories', err);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName) return;
    try {
      await api.post('/work-categories', {
        departmentId: selectedDeptForCategories.id,
        name: newCatName,
        description: newCatDesc,
      });
      setNewCatName('');
      setNewCatDesc('');
      // Reload categories
      const res = await api.get(`/work-categories?departmentId=${selectedDeptForCategories.id}`);
      setCategories(res.data.data || []);
      fetchDepartments(); // to refresh count
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add work category');
    }
  };

  const filteredDepts = departments.filter(
    (d) =>
      d.departmentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.departmentCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-7 h-7 text-blue-600" />
            Internal Departments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage organization departments, department heads, and work categories for internal office tasks.
          </p>
        </div>

        <button
          onClick={() => setShowCreateDept(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Add Department
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
        <Search className="w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search departments by name or code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 bg-transparent border-none text-sm text-slate-900 focus:outline-none"
        />
      </div>

      {/* Department Cards Grid */}
      {loading ? (
        <div className="py-12 text-center text-slate-400">Loading departments...</div>
      ) : filteredDepts.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No departments found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Create departments (e.g., HR, Accounts, IT, Maintenance) to categorize internal office workflows.
          </p>
          <button
            onClick={() => setShowCreateDept(true)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            <Plus className="w-4 h-4" />
            Create First Department
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDepts.map((dept) => (
            <div
              key={dept.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                      {dept.departmentCode.slice(0, 3)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 text-base">{dept.departmentName}</h3>
                      <span className="text-xs text-slate-400 font-mono">{dept.departmentCode}</span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      dept.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {dept.status === 'ACTIVE' ? (
                      <CheckCircle className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    {dept.status}
                  </span>
                </div>

                {/* Manager */}
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Department Head:</span>
                    <span className="font-medium text-slate-800">
                      {dept.manager?.name || 'Unassigned'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Work Categories:</span>
                    <span className="font-medium text-slate-800">
                      {dept._count?.workCategories || 0} categories
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="text-slate-400">Active Tasks:</span>
                    <span className="font-medium text-slate-800">
                      {dept._count?.tasks || 0} tasks
                    </span>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="mt-5 pt-3 border-t border-slate-100">
                <button
                  onClick={() => openCategoriesModal(dept)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition"
                >
                  <FolderTree className="w-3.5 h-3.5 text-blue-600" />
                  Manage Work Categories
                  <ArrowRight className="w-3.5 h-3.5 ml-auto text-slate-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Create Department */}
      {showCreateDept && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900 text-lg flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                Create Department
              </h3>
              <button
                onClick={() => setShowCreateDept(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDept} className="p-5 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Accounts & Finance, HR, IT Support"
                  value={formData.departmentName}
                  onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Department Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ACC, HR, IT, OPS"
                  value={formData.departmentCode}
                  onChange={(e) =>
                    setFormData({ ...formData, departmentCode: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Unique identifier code within the company.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Assign Manager (Optional)
                </label>
                <select
                  value={formData.managerUserId}
                  onChange={(e) => setFormData({ ...formData, managerUserId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="">Select an employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.userId} value={emp.userId}>
                      {emp.user?.name} ({emp.designation || 'Staff'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateDept(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-sm font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium shadow-sm transition disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Work Categories */}
      {selectedDeptForCategories && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 text-lg flex items-center gap-2">
                  <FolderTree className="w-5 h-5 text-blue-600" />
                  Work Categories
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedDeptForCategories.departmentName} ({selectedDeptForCategories.departmentCode})
                </p>
              </div>
              <button
                onClick={() => setSelectedDeptForCategories(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content List */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {loadingCategories ? (
                <div className="py-6 text-center text-slate-400 text-sm">Loading categories...</div>
              ) : categories.length === 0 ? (
                <div className="p-6 bg-slate-50 rounded-xl text-center text-xs text-slate-500">
                  No work categories defined yet. Add categories below (e.g., Audit, Payroll, Compliance).
                </div>
              ) : (
                <div className="space-y-2">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{cat.name}</p>
                        {cat.description && (
                          <p className="text-slate-500 text-[11px] mt-0.5">{cat.description}</p>
                        )}
                      </div>
                      <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-semibold">
                        {cat._count?.tasks || 0} tasks
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Add New Category Box */}
              <form onSubmit={handleAddCategory} className="pt-4 border-t border-slate-200 space-y-3">
                <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Add Work Category
                </h4>
                <div>
                  <input
                    type="text"
                    required
                    placeholder="Category Name (e.g. Tax Filing, Recruitment, IT Procurement)"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    placeholder="Short description (optional)"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-sm transition"
                >
                  Add Category
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

