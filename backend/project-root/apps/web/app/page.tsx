"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getProfile } from "@/lib/api";

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");

    // ❌ No token → redirect to login
    if (!token) {
      router.push("/login");
      return;
    }

    // ✅ Fetch user
    getProfile(token).then((data) => {
      if (data.error) {
        localStorage.removeItem("token");
        router.push("/login");
      } else {
        setUser(data);
      }
    });
  }, []);

  function logout() {
    localStorage.removeItem("token");
    router.push("/login");
  }

  if (!user) return <p>Loading...</p>;

  return (
    <main style={{ padding: "20px" }}>
      <h1>🚀 Fullstack App</h1>

      <h2>✅ Logged in</h2>
      <p>Email: {user.email}</p>

      <button onClick={logout}>Logout</button>
    </main>
  );
}
