import api from "../api/axios";

export const login = async (username, password) => {
  const res = await api.post("/auth/login/", {
    username,
    password,
  });

  localStorage.setItem("access", res.data.access);
  localStorage.setItem("refresh", res.data.refresh);

  return res.data;
};

export const register = async (username, email, password) => {
  return api.post("/auth/register/", {
    username,
    email,
    password,
  });
};

export const logout = () => {
  localStorage.clear();
};