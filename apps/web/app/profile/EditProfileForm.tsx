"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function EditProfileForm() {
  const { token, logout } = useAuth();

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // ✅ Redirect if not logged in
  useEffect(() => {
    if (!token) {
      window.location.href = "/login";
    }
  }, [token]);

  // ✅ Fetch profile
  useEffect(() => {
    if (!token) return;

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch(() => {
        setMessage("Failed to load profile ❌");
        setLoading(false);
      });
  }, [token]);

  // ✅ Handle input change
  const handleChange = (e: any) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value,
    });
  };

  // ✅ Submit update
  const handleSubmit = async (e: any) => {
    e.preventDefault();

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: user.name,
      }),
    });

    if (res.ok) {
      setMessage("✅ Profile updated");
    } else {
      setMessage("❌ Update failed");
    }
  };

  if (loading) return <p>Loading...</p>;
  if (!user) return <p>No user data</p>;

  return (
    <div className="p-6 max-w-md space-y-4">
      <h2 className="text-lg font-semibold">Edit Profile</h2>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          name="name"
          value={user.name || ""}
          onChange={handleChange}
          className="border p-2 w-full rounded"
          placeholder="Name"
        />

        <input
          value={user.email || ""}
          disabled
          className="border p-2 w-full bg-gray-100 rounded"
        />

        <button className="bg-blue-600 text-white px-4 py-2 rounded">
          Save Changes
        </button>
      </form>

      <p>{message}</p>

      {/* ✅ Logout Button */}
      <button
        onClick={logout}
        className="bg-red-500 text-white px-4 py-2 rounded"
      >
        Logout
      </button>
    </div>
  );
}
