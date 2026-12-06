'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function PerformancePage() {
  const [employeeId, setEmployeeId] = useState('');
  const [reviews, setReviews] = useState<any[]>([]);

  async function load() {
    const res = await apiFetch(`/performance/employees/${employeeId}`);
    const body = await res.json();
    if (res.ok) setReviews(body.data);
  }

  return (
    <div className="card">
      <h2>Performance Reviews</h2>
      <label>Employee ID</label>
      <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="UUID of employee" />
      <button className="primary" onClick={load}>Load reviews</button>
      <table style={{ marginTop: 16 }}>
        <thead><tr><th>Period</th><th>Rating</th><th>Status</th></tr></thead>
        <tbody>
          {reviews.map((r) => (
            <tr key={r.id}><td>{r.review_period}</td><td>{r.rating ?? '—'}</td><td>{r.status}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
