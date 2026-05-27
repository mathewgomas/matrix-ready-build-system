"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { login, getProfile } from "@/lib/api";
import { useAuthStore } from "@/lib/store/auth";

export default function LoginPage() {
  // ✅ Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // ✅ Loading state
  const [loading, setLoading] = useState(false);

  // ✅ Router
  const router = useRouter();

  // ✅ Zustand store
  const { setAuth } = useAuthStore();

  // ✅ Redirect if already logged in
  useEffect(() => {
    if (typeof window === "undefined") return;

    const token = localStorage.getItem("token");

    if (token) {
      router.push("/");
    }
  }, [router]);

  // ✅ Handle login
  async function handleLogin() {
    setLoading(true);

    try {
      const data = await login(email, password);

      if (data.token) {
        // ✅ Save token
        localStorage.setItem("token", data.token);

        // ✅ Fetch user info
        const user = await getProfile(data.token);

        // ✅ Save in Zustand
        setAuth(data.token, user);

        // ✅ Redirect to home
        router.push("/");
      } else {
        alert(data.error || "❌ Login failed");
      }
    } catch (err) {
      alert("❌ Network error");
    }

    setLoading(false);
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Login</h1>

      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <br />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <br />

      <button onClick={handleLogin} disabled={loading}>
        {loading ? "Logging in..." : "Login"}
      </button>
    </div>
  );
}
