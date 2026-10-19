export function Header() {
  return (
    <header className="flex items-center justify-between border-b bg-white px-6 py-4">
      <h1 className="text-xl font-semibold">Admin Dashboard</h1>

      <div className="flex items-center gap-4">
        <button>🔔</button>
        <button>👤</button>
      </div>
    </header>
  );
}
