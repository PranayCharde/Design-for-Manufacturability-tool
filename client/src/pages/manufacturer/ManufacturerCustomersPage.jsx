import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { toast } from '../../store/toastStore';

export function ManufacturerCustomersPage() {
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    api
      .get('/manufacturer/customers')
      .then((res) => setCustomers(res.customers || []))
      .catch((err) => toast.error('Load Failed', err.message));
  }, []);

  return (
    <AppShell title="Customer Directory" subtitle="Registered engineering teams and procurement contacts.">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-semibold">{c.name}</td>
                <td className="px-4 py-3">{c.email}</td>
                <td className="px-4 py-3">{c.companyId?.name || '—'}</td>
                <td className="px-4 py-3">{c.companyId?.city || '—'}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

