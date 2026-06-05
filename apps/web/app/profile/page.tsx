"use client";

import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import EditProfileForm from "./EditProfileForm";

export default function ProfilePage() {
  const { token } = useAuth();

  useEffect(() => {
    if (!token) {
      window.location.href = "/login";
    }
  }, [token]);

  if (!token) {
    return <p>Redirecting...</p>;
  }

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold mb-4">Edit Profile</h1>
      <EditProfileForm />
    </div>
  );
}
