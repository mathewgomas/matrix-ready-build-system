import Navbar from "@/components/Navbar";

export default function BillingPage() {
  return (
    <>
      <Navbar />

      <div className="p-6">
        <h1 className="text-2xl font-bold">Billing</h1>

        <p className="mt-2 text-gray-600">
          Manage subscriptions and payments.
        </p>
      </div>
    </>
  );
}

