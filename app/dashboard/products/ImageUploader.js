"use client";

import { useState } from "react";
import { CldUploadWidget } from "next-cloudinary";

export default function ImageUploader({ images = [], onAdd, onRemove }) {
  const [error, setError] = useState("");

  function handleSuccess(result) {
    const url = result?.info?.secure_url;
    if (!url) return;
    setError("");
    onAdd(url);
  }

  function handleError(err) {
    setError(err?.statusText || err?.message || "Image upload failed");
  }

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Images
      </label>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
        Upload one or more images. They are stored on Cloudinary.
      </p>

      {images.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-3">
          {images.map((url, index) => (
            <div key={`${url}-${index}`} className="relative group">
              <img
                src={url}
                alt={`Product image ${index + 1}`}
                className="h-24 w-full rounded-xl border border-zinc-200 dark:border-zinc-800 object-cover"
              />
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Remove image ${index + 1}`}
                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-sm leading-none text-white shadow-sm transition hover:bg-rose-500"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-zinc-400 mb-3">No images added yet.</p>
      )}

      <CldUploadWidget
        signatureEndpoint="/api/cloudinary/sign"
        options={{
          folder: "karobar/products",
          multiple: true,
          maxFiles: 5,
          clientAllowedFormats: ["png", "jpg", "jpeg", "webp"],
        }}
        onSuccess={handleSuccess}
        onError={handleError}
      >
        {({ open, isLoading }) => (
          <button
            type="button"
            onClick={() => open()}
            disabled={isLoading}
            className="text-sm btn-primary"
          >
            {isLoading ? "Opening uploader..." : "+ Upload images"}
          </button>
        )}
      </CldUploadWidget>

      {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
