import { useState } from "react";

function App() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  return (
    <div style={{ padding: 40 }}>
      <h2>Auth UI 🚀</h2>

      <input
        name="name"
        placeholder="Name"
        autoComplete="name"
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />
      <br />

      <input
        name="email"
        type="email"
        placeholder="Email"
        autoComplete="email"
        onChange={(e) => setForm({ ...form, email: e.target.value })}
      />
      <br />

      <input
        name="password"
        type="password"
        placeholder="Password"
        autoComplete="current-password"
        onChange={(e) => setForm({ ...form, password: e.target.value })}
      />
      <br /><br />

      <button>Register</button>
      <button>Login</button>
      <button>Profile</button>
    </div>
  );
}

export default App;

