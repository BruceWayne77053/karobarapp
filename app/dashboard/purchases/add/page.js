import { Suspense } from "react";
import AddPurchaseForm from "./AddPurchaseForm";

export const instant = false;

export default function AddPurchasePage() {
  return (
    <Suspense fallback={<p className="text-zinc-500 dark:text-zinc-400">Loading purchase form...</p>}>
      <AddPurchaseForm />
    </Suspense>
  );
}
