import { apiClient, type User } from '@repo/api-client';

async function getUsers(): Promise<User[]> {
  try {
    const res = await fetch(`${apiClient.getBaseUrl()}/users`, {
      next: { revalidate: 60 }, // Cache and revalidate every 60 seconds
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch users: ${res.statusText}`);
    }

    return res.json();
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
}

export default async function UsersPage() {
  const users = await getUsers();

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto font-sans">
      <header className="mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold tracking-tight">Users Directory</h1>
        <p className="text-gray-500 text-sm mt-1">
          Loaded via{' '}
          <code className="bg-gray-100 px-1 py-0.5 rounded text-xs">@repo/api-client</code>
        </p>
      </header>

      {users.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-gray-500">
          No users found or API server unavailable.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {users.map((user) => (
            <li
              key={user.id}
              className="rounded-lg border bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <h2 className="text-lg font-semibold text-gray-900">{user.name}</h2>
              <p className="text-sm text-gray-500">{user.email}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
