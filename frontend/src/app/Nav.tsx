'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clearSession } from '@/lib/api';

export default function Nav() {
  const router = useRouter();
  return (
    <nav>
      <Link href="/" className="brand">PeopleCore</Link>
      <Link href="/employees">Employees</Link>
      <Link href="/attendance">Attendance</Link>
      <Link href="/leave">Leave</Link>
      <Link href="/payroll">Payroll</Link>
      <Link href="/performance">Performance</Link>
      <button onClick={() => { clearSession(); router.push('/login'); }}>Log out</button>
    </nav>
  );
}
