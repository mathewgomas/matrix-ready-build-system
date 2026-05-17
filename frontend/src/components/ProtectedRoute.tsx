import { Navigate } from "react-router-dom";

function ProtectedRoute({ children }: { children: JSX.Element }) {
  // ✅ Check token
  const token = localStorage.getItem("token");

  // ❌ If not logged in → redirect to login
  if (!token) {
    return <Navigate to="/" replace />;
  }

  // ✅ If logged in → allow access
  return children;
}

export default ProtectedRoute;
