import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { toast } from '../../store/toastStore';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);

  const loadUsers = () => {
    api
      .get('/admin/users')
      .then((res) => setUsers(res.users || []))
      .catch((err) => toast.error('Load Failed', err.message));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleActive = async (user) => {
    try {
      await api.patch(`/admin/users/${user._id}`, { isActive: !user.isActive });
      toast.success('User Updated', `${user.email} is now ${!user.isActive ? 'active' : 'disabled'}.`);
      loadUsers();
    } catch (err) {
      toast.error('Update Failed', err.message);
    }
  };

  const handleRoleChange = async (user, role) => {
    try {
      await api.patch(`/admin/users/${user._id}`, { role });
      toast.success('Role Updated', `${user.email} assigned ${role}.`);
      loadUsers();
    } catch (err) {
      toast.error('Update Failed', err.message);
    }
  };

  return (
    <AppShell title="User & Role Management" subtitle="Manage customer, manufacturer, and administrator accounts.">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3 font-semibold">{u.name}</td>
                  <td className="px-4 py-3 font-tech">{u.email}</td>
                  <td className="px-4 py-3">{u.companyId?.name || '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                      className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                    >
                      <option value="customer">customer</option>
                      <option value="manufacturer">manufacturer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span className={u.isActive ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u)}
                      className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:border-blue-500"
                    >
                      {u.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

