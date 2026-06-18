export default function HomePage() {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-bold">🚀 MyApp</h1>

        <a href="/login" className="text-blue-600 underline">
          Login
        </a>

        <br />

        <a href="/register" className="text-blue-600 underline">
          Register
        </a>
      </div>
    </div>
  );
}
