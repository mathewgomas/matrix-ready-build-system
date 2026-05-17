import { api, setToken } from "../lib/api"
import { useNavigate } from "react-router-dom"

export default function Dashboard() {
  const navigate = useNavigate()

  function logout() {
    setToken(null)
    navigate("/login")
  }

  return (
    <div style={{ padding: 40 }}>
      <h1>Dashboard</h1>
      <p>You are logged in ✅</p>

      <button onClick={logout}>Logout</button>
    </div>
  )
}
