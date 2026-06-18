import "./globals.css";
import LogoutButton from "./components/LogoutButton";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <nav className="flex justify-between items-center px-6 py-4 bg-white shadow-md">
          <a href="/" className="text-xl font-bold text-blue-600">
            🚀 MyApp
          </a>

          <div className="flex items-center gap-4">
            <a href="/dashboard">📊 Dashboard</a>
            <a href="/profile">👤 Profile</a>
            <LogoutButton />
          </div>
        </nav>

        {children}
      </body>
    </html>
  );
}
