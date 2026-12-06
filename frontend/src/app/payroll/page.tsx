'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Period = { id: string; period_start: string; period_end: string; status: string };

export default function PayrollPage() {
  const [periods, setPeriods] = useState<Period[]>([]);

  function load() {
    apiFetch('/payroll/periods').then(async (res) => {
      const body = await res.json();
      if (res.ok) setPeriods(body.data);
    });
  }
  useEffect(() => { load(); }, []);

  async function runPayroll(id: string) {
    await apiFetch(`/payroll/periods/${id}/run`, { method: 'POST' });
    load();
  }

  return (
    <div className="card">
      <h2>Payroll Periods</h2>
      <table>
        <thead><tr><th>Period</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {periods.map((p) => (
            <tr key={p.id}>
              <td>{p.period_start} → {p.period_end}</td>
              <td>{p.status}</td>
              <td>{p.status === 'draft' && <button onClick={() => runPayroll(p.id)}>Run payroll</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
