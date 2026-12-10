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
      <label className="block text-sm font-medium text-zinc-700 mb-1">
        Images
      </label>
      <p className="text-xs text-zinc-500 mb-2">
        Upload one or more images. They are stored on Cloudinary.
      </p>

      {images.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-3">
          {images.map((url, index) => (
            <div key={`${url}-${index}`} className="relative group">
              <img
                src={url}
                alt={`Product image ${index + 1}`}
                className="w-full h-24 object-cover rounded border border-zinc-200"
              />
              <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={`Remove image ${index + 1}`}
                className="absolute top-1 right-1 w-6 h-6 flex items-center justify-center rounded-full bg-red-600 text-white text-sm leading-none opacity-90 hover:opacity-100"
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
            className="text-sm bg-black text-white px-4 py-2 rounded hover:bg-zinc-800 transition font-medium disabled:opacity-50"
          >
            {isLoading ? "Opening uploader..." : "+ Upload images"}
          </button>
        )}
      </CldUploadWidget>

      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
