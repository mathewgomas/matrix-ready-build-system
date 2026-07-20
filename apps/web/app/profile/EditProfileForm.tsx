"use client";

import { useEffect, useState } from "react";

export default function EditProfileForm() {
  type User = {
    id: string;
    email: string;
    name?: string;
    plan?: string;
  };
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // ✅ Fetch profile
  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/user/me`, {
      credentials: "include",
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
  }, []);

  // ✅ Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return;

    setUser({
      ...user,
      [e.target.name]: e.target.value,
    });
  };

  // ✅ Submit update
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!user) return;

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/user/profile`, {
      method: "PUT",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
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

        <button className="bg-blue-600 text-white px-4 py-2 rounded">Save Changes</button>
      </form>

      <p>{message}</p>

      {/* ✅ Logout Button */}
      <button
        onClick={async () => {
          await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/logout`, {
            method: "POST",
            credentials: "include",
          });
        }}
        className="bg-red-500 text-white px-4 py-2 rounded"
      >
        Logout
      </button>
    </div>
  );
}
