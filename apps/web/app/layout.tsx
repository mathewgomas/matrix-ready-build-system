import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';
import Navbar from './components/Navbar';
import { AuthProvider } from './context/AuthContext';

export const metadata: Metadata = {
  title: 'MyApp — Analytics Dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          {children}
          <Toaster position="top-right" />
        </AuthProvider>
      </body>
    </html>
  );
}
