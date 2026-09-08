'use client';

import { useRouter } from 'next/navigation';

export function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    // ... logout API call / clear tokens
    router.push('/login');
  };

  return (
    <button data-testid="logout-button" onClick={handleLogout}>
      Logout
    </button>
  );
}

export default LogoutButton;
