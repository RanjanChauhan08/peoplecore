'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getToken } from '@/lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!getToken()) { router.push('/login'); return; }
    apiFetch('/employees?pageSize=1').then(async (res) => {
      if (res.status === 401) { router.push('/login'); return; }
      const body = await res.json();
      setCount(body.page ? body.data.length : null);
    });
  }, [router]);

  return (
    <div>
      <h2>Dashboard</h2>
      <div className="grid">
        <div className="card"><div className="muted">Headcount (sample)</div><div className="stat">{count ?? '—'}</div></div>
        <div className="card"><div className="muted">Open leave requests</div><div className="stat">—</div></div>
        <div className="card"><div className="muted">Payroll periods</div><div className="stat">—</div></div>
        <div className="card"><div className="muted">Pending reviews</div><div className="stat">—</div></div>
      </div>
      <p className="muted">Use the nav above to manage employees, attendance, leave, payroll and performance.</p>
    </div>
  );
}
