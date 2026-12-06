'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';

export default function AttendancePage() {
  const [employeeId, setEmployeeId] = useState('');
  const [message, setMessage] = useState('');

  async function punch(eventType: 'check_in' | 'check_out') {
    const res = await apiFetch('/attendance/events', {
      method: 'POST',
      body: JSON.stringify({
        employeeId, eventType, eventTime: new Date().toISOString(),
        idempotencyKey: `${eventType}-${new Date().toISOString().slice(0, 10)}`,
      }),
    });
    const body = await res.json();
    setMessage(res.ok ? `Recorded ${eventType} at ${new Date(body.data.event_time).toLocaleTimeString()}` : body?.error?.message);
  }

  return (
    <div className="card">
      <h2>Attendance</h2>
      <label>Employee ID</label>
      <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="UUID of employee" />
      <button className="primary" onClick={() => punch('check_in')} style={{ marginRight: 8 }}>Check in</button>
      <button className="primary" onClick={() => punch('check_out')}>Check out</button>
      {message && <p className="muted" style={{ marginTop: 12 }}>{message}</p>}
    </div>
  );
}
