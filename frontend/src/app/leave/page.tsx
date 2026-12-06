'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type LeaveRequest = { id: string; employee_id: string; status: string; start_date: string; end_date: string; days_requested: number };

export default function LeavePage() {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);

  function load() {
    apiFetch('/leave/requests').then(async (res) => {
      const body = await res.json();
      if (res.ok) setRequests(body.data);
    });
  }
  useEffect(() => { load(); }, []);

  async function decide(id: string, decision: 'approved' | 'rejected') {
    await apiFetch(`/leave/requests/${id}/decision`, { method: 'PATCH', body: JSON.stringify({ decision }) });
    load();
  }

  return (
    <div className="card">
      <h2>Leave Requests</h2>
      <table>
        <thead><tr><th>Employee</th><th>Dates</th><th>Days</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {requests.map((r) => (
            <tr key={r.id}>
              <td>{r.employee_id.slice(0, 8)}…</td>
              <td>{r.start_date} → {r.end_date}</td>
              <td>{r.days_requested}</td>
              <td>{r.status}</td>
              <td>
                {r.status === 'pending' && (
                  <>
                    <button onClick={() => decide(r.id, 'approved')}>Approve</button>{' '}
                    <button onClick={() => decide(r.id, 'rejected')}>Reject</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
