'use client';

export default function LogoutButton() {
  return (
    <button
      data-testid="logout-button"
      onClick={() => {
        localStorage.removeItem('auth_token');
        window.location.assign('/login');
      }}
      className="text-sm text-red-500 hover:text-red-700"
    >
      Logout
    </button>
  );
}
