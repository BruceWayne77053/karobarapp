import { Suspense } from "react";
import SupplierBillClient from "./SupplierBillClient";

export const instant = false;

export default async function SupplierBillPage({ params }) {
  const { id } = await params;

  return (
    <Suspense fallback={<p className="text-zinc-500 dark:text-zinc-400">Loading bill...</p>}>
      <SupplierBillClient id={id} />
    </Suspense>
  );
}
