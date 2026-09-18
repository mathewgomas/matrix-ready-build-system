'use client';

import React from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-8 text-center">
      <h2 className="text-xl font-semibold text-rose-600">Something went wrong</h2>
      <p className="text-neutral-500 mt-2">{error.message || 'An unexpected error occurred.'}</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 px-4 py-2 bg-neutral-900 text-white text-sm rounded-md hover:bg-neutral-800"
      >
        Try again
      </button>
    </div>
  );
}
