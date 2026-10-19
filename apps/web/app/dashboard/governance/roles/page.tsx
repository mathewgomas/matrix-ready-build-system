'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';

interface RoleCatalogItem {
  name: string;
  permissions: string[];
}

interface UserItem {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export default function GovernanceRolesPage() {
  const { token } = useAuth();
  const [roles, setRoles] = useState<RoleCatalogItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [editingRoles, setEditingRoles] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const getHeaders = useCallback(() => {
    const effectiveToken =
      token || (typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (effectiveToken) {
      headers['Authorization'] = `Bearer ${effectiveToken}`;
    }
    return headers;
  }, [token]);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const headers = getHeaders();
      const [rolesRes, usersRes] = await Promise.all([
        fetch('/api/admin/governance/roles', { headers, credentials: 'include' }),
        fetch('/api/admin/governance/users', { headers, credentials: 'include' }),
      ]);

      if (rolesRes.status === 403 || usersRes.status === 403) {
        setError('Access denied: You do not possess the roles:assign capability.');
        return;
      }

      if (rolesRes.status === 401 || usersRes.status === 401) {
        setError('Access denied: Unauthorized');
        return;
      }

      if (!rolesRes.ok || !usersRes.ok) {
        throw new Error('Failed to load RBAC governance data.');
      }

      const rolesData = (await rolesRes.json()) as { roles?: RoleCatalogItem[] };
      const usersData = (await usersRes.json()) as { users?: UserItem[] };

      setRoles(rolesData.roles || []);
      setUsers(usersData.users || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error communicating with governance API');
    } finally {
      setLoading(false);
    }
  }, [getHeaders]);

  useEffect(() => {
    let ignore = false;

    async function execute() {
      try {
        const headers = getHeaders();
        const [rolesRes, usersRes] = await Promise.all([
          fetch('/api/admin/governance/roles', { headers, credentials: 'include' }),
          fetch('/api/admin/governance/users', { headers, credentials: 'include' }),
        ]);

        if (ignore) return;

        if (rolesRes.status === 403 || usersRes.status === 403) {
          setError('Access denied: You do not possess the roles:assign capability.');
          return;
        }

        if (rolesRes.status === 401 || usersRes.status === 401) {
          setError('Access denied: Unauthorized');
          return;
        }

        if (!rolesRes.ok || !usersRes.ok) {
          throw new Error('Failed to load RBAC governance data.');
        }

        const rolesData = (await rolesRes.json()) as { roles?: RoleCatalogItem[] };
        const usersData = (await usersRes.json()) as { users?: UserItem[] };

        setRoles(rolesData.roles || []);
        setUsers(usersData.users || []);
      } catch (err: unknown) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Error communicating with governance API');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void execute();

    return () => {
      ignore = true;
    };
  }, [getHeaders]);

  function openEditModal(user: UserItem) {
    setSelectedUser(user);
    setEditingRoles([...user.roles]);
    setModalError(null);
    setIsModalOpen(true);
  }

  function toggleRole(roleName: string) {
    setEditingRoles((prev) =>
      prev.includes(roleName) ? prev.filter((r) => r !== roleName) : [...prev, roleName]
    );
  }

  async function saveRoles() {
    if (!selectedUser) return;
    try {
      setSaving(true);
      setModalError(null);
      const res = await fetch(`/api/admin/governance/users/${selectedUser.id}/roles`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({ roles: editingRoles }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Failed to update user roles');
      }

      setIsModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Failed to update user roles');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8 text-neutral-400">Loading RBAC governance data...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="rounded border border-red-500/30 bg-red-950/20 p-4 text-red-400">
          <h2 className="font-semibold text-red-300">Authorization Restricted</h2>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Governance Roles & Permissions
        </h1>
        <p className="text-sm text-neutral-400 mt-1">
          Role-to-permission mapping catalog, user capability delegation, and audit events.
        </p>
      </div>

      {/* Section A: Capability Matrix */}
      <div className="border border-neutral-800 rounded-lg overflow-hidden bg-neutral-900/50">
        <div className="px-6 py-4 border-b border-neutral-800">
          <h2 className="text-lg font-semibold text-white">Role Capability Matrix</h2>
        </div>
        <table className="w-full text-left text-sm text-neutral-300">
          <thead className="bg-neutral-800/40 text-neutral-400 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 w-44">Role</th>
              <th className="px-6 py-3">Granted Permissions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800 font-mono text-xs">
            {roles.map((role) => (
              <tr key={role.name} className="hover:bg-neutral-800/20">
                <td className="px-6 py-4 font-bold text-white">{role.name}</td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1">
                    {role.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="px-2 py-0.5 rounded bg-blue-950/60 text-blue-400 border border-blue-800/40"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Section B: User Role Delegations */}
      <div className="border border-neutral-800 rounded-lg overflow-hidden bg-neutral-900/50">
        <div className="px-6 py-4 border-b border-neutral-800">
          <h2 className="text-lg font-semibold text-white">User Role Delegations</h2>
        </div>
        <table className="w-full text-left text-sm text-neutral-300">
          <thead className="bg-neutral-800/40 text-neutral-400 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">User Email</th>
              <th className="px-6 py-3">Assigned Roles</th>
              <th className="px-6 py-3">Effective Permissions</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-neutral-800/20">
                <td className="px-6 py-4 font-medium text-white">{u.email}</td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <span
                        key={r}
                        className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1 max-w-xl">
                    {u.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-neutral-800 text-neutral-300 border border-neutral-700"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    data-testid={`edit-roles-${u.id}`}
                    onClick={() => openEditModal(u)}
                    className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs rounded border border-neutral-700 transition"
                  >
                    Edit Roles
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Section C: Role Assignment Modal */}
      {isModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold text-white">Assign User Roles</h3>
            <p className="text-xs text-neutral-400">
              Modifying capabilities for{' '}
              <span className="text-white font-medium">{selectedUser.email}</span>
            </p>

            {modalError && (
              <div className="p-3 bg-red-950/40 border border-red-800 text-red-300 text-xs rounded">
                {modalError}
              </div>
            )}

            <div className="space-y-2 py-2">
              {['FREE', 'PRO', 'ADMIN', 'SUPERADMIN'].map((roleName) => (
                <label
                  key={roleName}
                  className="flex items-center space-x-3 p-2 rounded bg-neutral-800/40 hover:bg-neutral-800/80 cursor-pointer border border-neutral-800"
                >
                  <input
                    type="checkbox"
                    checked={editingRoles.includes(roleName)}
                    onChange={() => toggleRole(roleName)}
                    className="rounded border-neutral-700 text-blue-600 focus:ring-0"
                  />
                  <div>
                    <div className="text-sm font-semibold text-white">{roleName}</div>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-neutral-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={saving}
                className="px-3 py-1.5 text-xs text-neutral-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveRoles}
                disabled={saving}
                className="px-4 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded transition disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
