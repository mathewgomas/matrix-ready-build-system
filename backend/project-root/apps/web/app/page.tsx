"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getProfile } from "@/lib/api";
import { useAuthStore } from "@/lib/store/auth";

export default function Home() {
  const { user, setAuth, logout } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/login");
      return;
    }

    getProfile(token).then((data) => {
      if (data.error) {
        logout();
        router.push("/login");
      } else {
        setAuth(token, data);
      }
    });
  }, []);

  if (!user) return <p>Loading...</p>;

  return (
    <main style={{ padding: 20 }}>
      <h1>🚀 Fullstack App</h1>

      <h2>✅ Logged in</h2>
      <p>Email: {user.email}</p>

      <button onClick={logout}>Logout</button>
    </main>
  );
}
