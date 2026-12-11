import EditProductClient from "./EditProductClient";
import { Suspense } from "react";

export const instant = false;

export default async function EditProductPage({ params }) {
  const { id } = await params;

  return (
    <Suspense fallback={<div className="p-8 text-zinc-600 dark:text-zinc-400">Loading product...</div>}>
      <EditProductClient id={id} />
    </Suspense>
  );
}
