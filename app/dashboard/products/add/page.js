import { Suspense } from "react";
import AddProductForm from "./AddProductForm";

export const instant = false;

export default function AddProductPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Loading product form...</p>}>
      <AddProductForm />
    </Suspense>
  );
}
