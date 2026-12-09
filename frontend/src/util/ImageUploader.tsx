import { useEffect, useRef, useState } from "react";

function ImageUploader({
  file,
  onChange,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          onChange(e.target.files?.[0] ?? null);
          e.target.value = ""; // lets you re-pick the same file
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-bg text-sm text-text-muted transition-all hover:border-green-hover hover:text-text-primary"
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Item preview"
            className="h-full w-full object-cover"
          />
        ) : (
          "+ Add photo"
        )}
      </button>
      {previewUrl && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="absolute right-2 top-2 rounded-full bg-bg/80 px-2 py-0.5 text-xs text-text-muted hover:text-red-400"
        >
          ✕
        </button>
      )}
    </div>
  );
}

export default ImageUploader;