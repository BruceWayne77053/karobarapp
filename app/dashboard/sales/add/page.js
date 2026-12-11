import { Suspense } from "react";
import AddSaleForm from "./AddSaleForm";

export const instant = false;

export default function AddSalePage() {
  return (
    <Suspense fallback={<p className="text-zinc-500 dark:text-zinc-400">Loading sale form...</p>}>
      <AddSaleForm />
    </Suspense>
  );
}
