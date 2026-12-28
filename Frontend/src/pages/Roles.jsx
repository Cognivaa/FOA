import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { ShieldCheck, Plus, Check, Lock, Edit3, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Roles() {
  const { activeCompany, organization } = useAuth();
  const [roles, setRoles] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedRoleForPerms, setSelectedRoleForPerms] = useState(null);
  const [selectedPermIds, setSelectedPermIds] = useState([]);

  const [newRole, setNewRole] = useState({
    name: '',
    description: '',
    scope: 'COMPANY',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [rolesRes, permsRes] = await Promise.all([
        apiRequest('/roles'),
        apiRequest('/permissions').catch(() => ({ data: [] })),
      ]);
      setRoles(rolesRes.data || []);
      setAllPermissions(permsRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeCompany]);

  const handleCreateRole = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/roles', {
        method: 'POST',
        body: JSON.stringify(newRole),
      });
      setShowCreateModal(false);
      setNewRole({ name: '', description: '', scope: 'COMPANY' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const openPermissionConfig = (role) => {
    setSelectedRoleForPerms(role);
    const existingIds = role.rolePermissions?.map((rp) => rp.permissionId) || [];
    setSelectedPermIds(existingIds);
  };

  const handleTogglePerm = (permId) => {
    setSelectedPermIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    );
  };

  const handleSavePermissions = async () => {
    try {
      await apiRequest(`/roles/${selectedRoleForPerms.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissionIds: selectedPermIds }),
      });
      alert('Permissions saved successfully!');
      setSelectedRoleForPerms(null);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteRole = async (roleId) => {
    if (!window.confirm('Are you sure you want to delete this custom role?')) return;
    try {
      await apiRequest(`/roles/${roleId}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Group permissions by module
  const permissionsByModule = allPermissions.reduce((acc, p) => {
    acc[p.module] = acc[p.module] || [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Roles & Access Control (RBAC)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure granular permissions for organization administrators, project managers, accountants, and staff
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Role</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-3 p-8 text-center text-xs text-slate-400">Loading roles...</div>
        ) : roles.length === 0 ? (
          <div className="col-span-3 bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-400">
            No roles found.
          </div>
        ) : (
          roles.map((r) => (
            <div
              key={r.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      r.isSystemRole
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                  >
                    {r.isSystemRole ? 'System Role' : 'Custom Role'}
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-slate-400">
                    Scope: {r.scope}
                  </span>
                </div>
                <h3 className="font-bold text-base text-slate-900 mt-1">{r.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {r.description || 'No description.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  {r.rolePermissions?.length || 0} Permissions
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openPermissionConfig(r)}
                    className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-700 rounded font-medium transition-colors"
                  >
                    Configure Access
                  </button>
                  {!r.isSystemRole && (
                    <button
                      onClick={() => handleDeleteRole(r.id)}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                      title="Delete custom role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Custom Role Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4">Create Custom Role</h3>
            <form onSubmit={handleCreateRole} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Role Name *</label>
                <input
                  type="text"
                  required
                  value={newRole.name}
                  onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                  placeholder="e.g. Site Supervisor"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Description</label>
                <input
                  type="text"
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  placeholder="Role responsibilities..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Access Scope</label>
                <select
                  value={newRole.scope}
                  onChange={(e) => setNewRole({ ...newRole, scope: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="COMPANY">Company Scope (Standard)</option>
                  <option value="ORGANIZATION">Organization Scope (Cross-company)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
                >
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permissions Checkbox Grid Modal */}
      {selectedRoleForPerms && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Configure Permissions: {selectedRoleForPerms.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select granted actions ({selectedPermIds.length} of {allPermissions.length} selected)
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPermIds(allPermissions.map((p) => p.id))}
                  className="text-xs text-blue-600 hover:underline font-semibold"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedPermIds([])}
                  className="text-xs text-slate-500 hover:underline font-semibold"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {Object.entries(permissionsByModule).map(([moduleName, perms]) => (
                <div key={moduleName} className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                    {moduleName} Module
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {perms.map((p) => (
                      <label
                        key={p.id}
                        className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer hover:bg-white p-1.5 rounded transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPermIds.includes(p.id)}
                          onChange={() => handleTogglePerm(p.id)}
                          className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <p className="font-semibold text-slate-900 leading-tight">{p.code}</p>
                          <p className="text-[10px] text-slate-500 leading-tight">{p.description}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 mt-6">
              <button
                type="button"
                onClick={() => setSelectedRoleForPerms(null)}
                className="px-3.5 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm"
              >
                Save Role Permissions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

