import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:3000"
});

// ✅ attach token automatically
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");

  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
});

// ✅ signup
export const signup = (data) => {
  return API.post("/signup", data);
};

// ✅ login
export const login = (data) => {
  return API.post("/login", data);
};

// ✅ protected route
export const getProfile = () => {
  return API.get("/profile");
};
