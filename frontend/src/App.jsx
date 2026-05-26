import { useState } from "react";

function App() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [token, setToken] = useState("");

  const API = "https://matrix-ready-build-system.onrender.com";

  // ✅ handle input
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ✅ register
  const register = async () => {
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      alert(JSON.stringify(data));
    } catch (err) {
      alert("Register failed ❌");
    }
  };

  // ✅ login
  const login = async () => {
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: form.email,
          password: form.password
        }),
      });

      const data = await res.json();

      localStorage.setItem("token", data.token);
      setToken(data.token);
      alert("Logged in ✅");
    } catch (err) {
      alert("Login failed ❌");
    }
  };

  // ✅ profile
  const profile = async () => {
    try {
      const res = await fetch(`${API}/api/profile`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      });

      const data = await res.json();
      alert(JSON.stringify(data));
    } catch (err) {
      alert("Profile failed ❌");
    }
  };

  return (
    <div style={{ padding: 40 }}>
      <h2>Auth UI 🚀</h2>

      <input
        name="name"
        placeholder="Name"
        autoComplete="name"
        onChange={handleChange}
      />
      <br />

      <input
        name="email"
        type="email"
        placeholder="Email"
        autoComplete="email"
        onChange={handleChange}
      />
      <br />

      <input
        name="password"
        type="password"
        placeholder="Password"
        autoComplete="current-password"
        onChange={handleChange}
      />
      <br /><br />

      <button onClick={register}>Register</button>
      <button onClick={login}>Login</button>
      <button onClick={profile}>Profile</button>
    </div>
  );
}

export default App;
