import { Suspense } from "react";
import CustomerInvoiceClient from "./CustomerInvoiceClient";

export const instant = false;

export default async function CustomerInvoicePage({ params }) {
  const { id } = await params;

  return (
    <Suspense fallback={<p className="text-zinc-500 dark:text-zinc-400">Loading invoice...</p>}>
      <CustomerInvoiceClient id={id} />
    </Suspense>
  );
}
