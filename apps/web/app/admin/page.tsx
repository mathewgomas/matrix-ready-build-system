import Navbar from "@/components/Navbar";

export default function AdminPage() {
  return (
    <>
      <Navbar />

      <div className="p-6">
        <h1 className="text-2xl font-bold">Admin</h1>

        <p className="mt-2 text-gray-600">
          Admin dashboard.
        </p>
      </div>
    </>
  );
}
