import { useMsal } from "@azure/msal-react";
import { api, setToken } from "../lib/api";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { instance } = useMsal();
  const navigate = useNavigate();

  async function login() {
    const response = await instance.loginPopup({
      scopes: ["api://<MYAPP-BFF-CLIENT-ID>/access_as_user"]
    });

    const account = response.account!;

    const tokenResponse = await instance.acquireTokenSilent({
      scopes: ["api://<MYAPP-BFF-CLIENT-ID>/access_as_user"]
      account,
    });

    const result = await api.post<{ token: string }>("/auth/entra", {
      accessToken: tokenResponse.accessToken,
    });

    setToken(result.token);
    navigate("/dashboard");
  }

  return (
    <div style={{ padding: 40, background: "lime", color: "black" }}>
      <h1>LOGIN COMPONENT IS RENDERING</h1>
      <button onClick={login}>Login with Microsoft</button>
    </div>
  );
}
