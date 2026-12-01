import { useState } from "react";
import api from "./axios";
import type { Item, Platform } from "./Types";
import { PLATFORMS } from "./Types";
import { money } from "./Format";

function SoldModal({
  item,
  onClose,
  onSave,
}: {
  item: Item;
  onClose: () => void;
  onSave: (updated: Item) => void;
}) {
  const [price, setPrice] = useState("");
  const [platform, setPlatform] = useState<Platform | "">("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const profit =
    price !== "" ? Number(price) - Number(item.price_bought) : null;

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (price === "") return setError("Enter the price it sold for");
    if (!platform) return setError("Pick where it sold");

    setSaving(true);
    try {
      const { data } = await api.patch(`/inventory/items/${item.id}`, {
        status: "sold",
        price_sold: price,
        sold_platform: platform,
      });
      onSave(data);
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail ?? "Failed to mark as sold");
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="bg-bg border border-border rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl">
        <div className="bg-green-primary px-8 py-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-silver-primary tracking-wide">
              MARK AS SOLD
            </h2>
            <p className="text-silver-primary text-sm opacity-80">
              {item.brand?.brand} {item.category} · bought for{" "}
              {money(Number(item.price_bought))}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-silver-primary font-bold text-xl hover:opacity-60"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-8 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-text-muted text-xs font-semibold uppercase tracking-widest px-4">
              Sold price
            </label>
            <input
              autoFocus
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="bg-card border border-border text-text-primary rounded-full px-5 py-3 w-full focus:outline-none focus:border-green-hover placeholder-text-muted"
            />
            {profit !== null && (
              <p className="text-xs px-4 text-text-muted">
                Profit{" "}
                <span
                  className={`font-bold ${
                    profit >= 0 ? "text-status-sold" : "text-red-400"
                  }`}
                >
                  {money(profit)}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-text-muted text-xs font-semibold uppercase tracking-widest px-4">
              Sold on
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPlatform(p.value)}
                  className={`py-3 rounded-full text-sm font-semibold border transition-all ${
                    platform === p.value
                      ? "bg-green-primary text-silver-primary border-green-hover"
                      : "bg-card text-text-muted border-border hover:text-text-primary"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-green-primary text-silver-primary py-4 rounded-full font-black text-lg hover:bg-green-hover transition-all disabled:opacity-50"
          >
            {saving ? "Saving..." : "Mark as Sold"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default SoldModal;
