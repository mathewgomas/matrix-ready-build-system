"use client";

export default function LogoutButton() {
  return (
    <button
      onClick={() => {
        localStorage.removeItem("token");
        window.location.href = "/login";
      }}
      className="text-sm text-red-500 hover:text-red-700"
    >
      Logout
    </button>
  );
}
