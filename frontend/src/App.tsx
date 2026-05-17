import { useState } from "react";
import { login, getProfile } from "./api/auth";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      const res = await login({ email, password });

      console.log("Login response:", res.data);

      // ✅ Save token
      localStorage.setItem("token", res.data.token);

      alert("Login successful ✅");
    } catch (err) {
      console.error(err);
      alert("Login failed ❌");
    }
  };

  const handleProfile = async () => {
    try {
      const res = await getProfile();

      console.log("Profile:", res.data);
      alert("Check console ✅");
    } catch (err) {
      console.error(err);
      alert("Access denied ❌");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Auth Test</h2>

      <input
        type="email"
        placeholder="Email"
        onChange={(e) => setEmail(e.target.value)}
      />

      <br /><br />

      <input
        type="password"
        placeholder="Password"
        onChange={(e) => setPassword(e.target.value)}
      />

      <br /><br />

      <button onClick={handleLogin}>Login</button>

      <br /><br />

      <button onClick={handleProfile}>Get Profile</button>
    </div>
  );
}

export default App;
