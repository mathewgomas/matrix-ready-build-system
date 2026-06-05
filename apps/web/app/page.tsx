"use client";

import { useEffect } from "react";

export default function Page() {
  useEffect(() => {
    window.location.href = "/dashboard";
  }, []);

  return <p className="p-6">Redirecting...</p>;
}

