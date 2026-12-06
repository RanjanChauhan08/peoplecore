'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

type Employee = { id: string; full_name: string; email: string; title: string; status: string };

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/employees').then(async (res) => {
      const body = await res.json();
      if (!res.ok) { setError(body?.error?.message || 'Failed to load'); return; }
      setEmployees(body.data);
    });
  }, []);

  return (
    <div className="card">
      <h2>Employees</h2>
      {error && <div className="error">{error}</div>}
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Title</th><th>Status</th></tr></thead>
        <tbody>
          {employees.map((e) => (
            <tr key={e.id}><td>{e.full_name}</td><td>{e.email}</td><td>{e.title}</td><td>{e.status}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
