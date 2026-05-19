import { useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";

import { login } from "./api/auth";
import ProtectedRoute from "./components/ProtectedRoute";

// ✅ Login Page
function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const res = await login({ email, password });
      localStorage.setItem("token", res.data.token);
      navigate("/dashboard");
    } catch {
      alert("Login failed ❌");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-full max-w-sm p-6 border rounded-lg shadow">
        <div>
          <h2>Login</h2>
        </div>

        <input
          type="email"
          placeholder="Email"
          className="w-full mt-4 px-4 py-2 border rounded"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full mt-4 px-4 py-2 border rounded"
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleLogin}
          className="w-full mt-4 py-2 bg-blue-500 text-white rounded"
        >
          Login
        </button>
      </div>
    </div>
  );
} // ✅ THIS WAS MISSING

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/dashboard" element={<ProtectedRoute><h1>Dashboard</h1></ProtectedRoute>} />
    </Routes>
  );
}

export default App;

