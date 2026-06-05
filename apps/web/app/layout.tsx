import "./globals.css";
import { getServerSession } from "next-auth";
import LogoutButton from "./components/LogoutButton";
import Providers from "./components/Providers";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();

  return (
    <html lang="en">
      <body>
        <Providers>
          <nav className="flex justify-between items-center px-6 py-4 bg-white shadow-md">
            <a href="/" className="text-xl font-bold text-blue-600">🚀 MyApp</a>
            <div className="flex items-center gap-4">
              {session ? (
                <>
                  <a href="/dashboard" className="text-gray-700 hover:text-blue-600">📊 Dashboard</a>
                  <a href="/profile" className="text-gray-700 hover:text-blue-600">👤 Profile</a>
                  <LogoutButton />
                </>
              ) : (
                <>
                  <a href="/login" className="text-gray-700 hover:text-blue-600">Login</a>
                  <a href="/register" className="text-gray-700 hover:text-blue-600">Register</a>
                </>
              )}
            </div>
          </nav>
          {children}
        </Providers>
      </body>
    </html>
  );
}
