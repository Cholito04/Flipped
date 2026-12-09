import { useEffect, useState } from "react";
import api from "../util/axios";

interface TestItem {
  id: number;
  category: string;
  image?: string | null;
}

// Django returns "/media/items/x.jpg". If the frontend and backend run on
// different origins in dev, prefix the API origin here (or use the Vite proxy below).
const API_ORIGIN = "http://127.0.0.1:8000"; // e.g. "http://127.0.0.1:8000" if you skip the proxy
const resolve = (url: string) =>
  url.startsWith("http") ? url : `${API_ORIGIN}${url}`;

function ImageTile({ item }: { item: TestItem }) {
  const [state, setState] = useState<"loading" | "ok" | "failed">("loading");

  return (
    <div className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-text-muted uppercase tracking-widest">
          #{item.id} · {item.category}
        </span>
        <span
          className={
            state === "ok"
              ? "text-status-sold"
              : state === "failed"
                ? "text-red-400"
                : "text-text-muted"
          }
        >
          {state}
        </span>
      </div>

      {item.image ? (
        <img
          src={resolve(item.image)}
          alt={`Item ${item.id}`}
          onLoad={() => setState("ok")}
          onError={() => setState("failed")}
          className="h-40 w-full rounded-lg object-cover"
        />
      ) : (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border text-sm text-text-muted">
          No image
        </div>
      )}

      <p className="break-all text-[11px] text-text-muted">
        {item.image ?? "image: null"}
      </p>
    </div>
  );
}

export default function ImageTest() {
  const [items, setItems] = useState<TestItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/inventory/items")
      .then(({ data }) => setItems(Array.isArray(data) ? data : []))
      .catch(() => setError("Failed to load items"));
  }, []);

  const withImage = items.filter((i) => i.image).length;

  return (
    <main className="mx-auto max-w-7xl px-6 pt-28 pb-12">
      <h1 className="text-text-primary text-xl font-semibold">Image test</h1>
      <p className="mt-1 mb-6 text-sm text-text-muted">
        {items.length} items · {withImage} with an image
      </p>
      {error && <p className="mb-4 text-red-400">{error}</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((item) => (
          <ImageTile key={item.id} item={item} />
        ))}
      </div>
    </main>
  );
}
