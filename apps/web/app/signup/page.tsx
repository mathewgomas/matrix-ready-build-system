'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface ValidationErrors {
  name?: string[];
  email?: string[];
  password?: string[];
  organization?: string[];
}

export default function SignupPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    password: '',
  });

  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Compute live password strength
  const getPasswordStrength = () => {
    const { password } = formData;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strengthScore = getPasswordStrength();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear specific field error on typing
    if (fieldErrors[name as keyof ValidationErrors]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setFieldErrors({});
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.details) {
          setFieldErrors(data.details);
        } else {
          setGeneralError(data.error || 'Registration failed');
        }
        return;
      }

      // Store auth session
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      // Redirect to QualityOps dashboard
      router.push('/dashboard');
    } catch (err) {
      console.error(err);
      setGeneralError('Network error. Unable to contact authentication server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-neutral-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 mb-3 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Create QualityOps Account</h2>
        <p className="mt-1 text-xs text-neutral-400">
          Get started with full-stack observability & release governance
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-8 shadow-xl backdrop-blur-md space-y-5">
          {generalError && (
            <div className="rounded-lg bg-rose-950/50 border border-rose-800/80 p-3 text-xs text-rose-300 flex items-center gap-2">
              <span>⚠</span>
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="name" className="block text-xs font-medium text-neutral-300 mb-1">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Elena Rostova"
                className={`w-full rounded-lg bg-neutral-950 border px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none transition ${
                  fieldErrors.name
                    ? 'border-rose-500'
                    : 'border-neutral-800 focus:border-indigo-500'
                }`}
              />
              {fieldErrors.name && (
                <p className="mt-1 text-[11px] text-rose-400">{fieldErrors.name[0]}</p>
              )}
            </div>

            {/* Work Email */}
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-neutral-300 mb-1">
                Work Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="elena@company.com"
                className={`w-full rounded-lg bg-neutral-950 border px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none transition ${
                  fieldErrors.email
                    ? 'border-rose-500'
                    : 'border-neutral-800 focus:border-indigo-500'
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-[11px] text-rose-400">{fieldErrors.email[0]}</p>
              )}
            </div>

            {/* Organization */}
            <div>
              <label
                htmlFor="organization"
                className="block text-xs font-medium text-neutral-300 mb-1"
              >
                Company / Organization
              </label>
              <input
                id="organization"
                name="organization"
                type="text"
                required
                value={formData.organization}
                onChange={handleChange}
                placeholder="Acme Corp SRE"
                className={`w-full rounded-lg bg-neutral-950 border px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none transition ${
                  fieldErrors.organization
                    ? 'border-rose-500'
                    : 'border-neutral-800 focus:border-indigo-500'
                }`}
              />
              {fieldErrors.organization && (
                <p className="mt-1 text-[11px] text-rose-400">{fieldErrors.organization[0]}</p>
              )}
            </div>

            {/* Password with live strength indicators */}
            <div>
              <label htmlFor="password" className="block text-xs font-medium text-neutral-300 mb-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                className={`w-full rounded-lg bg-neutral-950 border px-3.5 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none transition ${
                  fieldErrors.password
                    ? 'border-rose-500'
                    : 'border-neutral-800 focus:border-indigo-500'
                }`}
              />
              {fieldErrors.password && (
                <p className="mt-1 text-[11px] text-rose-400">{fieldErrors.password[0]}</p>
              )}

              {/* Password strength bar */}
              {formData.password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1 h-1">
                    <div
                      className={`rounded-full ${strengthScore >= 1 ? 'bg-rose-500' : 'bg-neutral-800'}`}
                    />
                    <div
                      className={`rounded-full ${strengthScore >= 2 ? 'bg-amber-500' : 'bg-neutral-800'}`}
                    />
                    <div
                      className={`rounded-full ${strengthScore >= 3 ? 'bg-indigo-500' : 'bg-neutral-800'}`}
                    />
                    <div
                      className={`rounded-full ${strengthScore >= 4 ? 'bg-emerald-500' : 'bg-neutral-800'}`}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-neutral-500 pt-0.5">
                    <span>Requirements: 8+ chars, A-Z, 0-9</span>
                    <span>{strengthScore >= 3 ? 'Strong' : 'Weak'}</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 px-4 text-sm transition shadow-md shadow-indigo-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Provisioning Account...</span>
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-neutral-500">
          Already have an account?{' '}
          <Link href="/login" className="text-indigo-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
