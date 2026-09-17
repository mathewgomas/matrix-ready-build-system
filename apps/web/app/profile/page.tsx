import { Suspense } from 'react';
import { ActiveSessions } from '@/components/ActiveSessions';

export default function ProfilePage() {
  return (
    <div className="container max-w-4xl mx-auto py-10 px-4 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Profile Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your account profile, personal details, and active device sessions.
        </p>
      </div>

      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-foreground mb-4">Personal Details</h2>
        <div className="space-y-4 text-sm text-muted-foreground">
          <p>Update your display name and email address associated with this account.</p>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-foreground mb-1">Security & Active Sessions</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Review and revoke active login sessions across devices and browsers.
        </p>
        <Suspense
          fallback={<div className="text-sm text-muted-foreground">Loading session details...</div>}
        >
          <ActiveSessions />
        </Suspense>
      </div>
    </div>
  );
}
