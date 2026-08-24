import Link from 'next/link';

export default function Dashboard() {
  return (
    <div>
      <h1>Quality Dashboard</h1>

      <ul>
        <li>
          <Link href="/admin/dashboard/platform">Platform Health</Link>
        </li>

        <li>
          <Link href="/admin/dashboard/users">User Quality</Link>
        </li>

        <li>
          <Link href="/admin/dashboard/ai">AI Quality</Link>
        </li>

        <li>
          <Link href="/admin/dashboard/billing">Billing Quality</Link>
        </li>

        <li>
          <Link href="/admin/dashboard/release">Release Quality</Link>
        </li>
      </ul>
    </div>
  );
}
