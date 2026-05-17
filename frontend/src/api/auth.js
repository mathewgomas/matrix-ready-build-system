import axios from "axios";

// ✅ Base API config
const API = axios.create({
  baseURL: "http://localhost:5000"
});

// ✅ Attach JWT token automatically
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");

  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
});

// ✅ Signup
export const signup = (data) => {
  return API.post("/signup", data);
};

// ✅ Login
export const login = (data) => {
  return API.post("/login", data);
};

// ✅ Protected route
export const getProfile = () => {
  return API.get("/profile");
};
