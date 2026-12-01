import { useState } from "react";
import api from "../util/axios";
import { PLATFORMS } from "./Types";
import type { Brand, Style, Store, Item } from "../util/Types";

function EditItemModal({
  item,
  brands,
  styles,
  stores,
  sellMode = false,
  onClose,
  onSave,
}: {
  item: Item;
  brands: Brand[];
  styles: Style[];
  stores: Store[];
  sellMode?: boolean;
  onClose: () => void;
  onSave: (updated: Item) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const payload = {
      size: formData.get("size") as string,
      category: formData.get("cat") as string,
      price_bought: formData.get("price_bought") as string,
      price_sold: (formData.get("price_sold") as string) || null,
      status: formData.get("status") as string,
      brand_id: Number(formData.get("brand")),
      style_id: Number(formData.get("style")),
      store_id: Number(formData.get("store")),
      sold_platform: (formData.get("platform") as string) || null,
    };
    try {
      const { data } = await api.patch(`/inventory/items/${item.id}`, payload);
      onSave(data);
      onClose();
    } catch {
      setError("Failed to update item");
    }
  }

  const inputClass =
    "bg-card border border-border text-text-primary rounded-full px-5 py-3 w-full focus:outline-none focus:border-green-hover";
  const labelClass =
    "text-green-primary text-xs font-semibold uppercase tracking-widest";

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
      {sellMode ? "MARK AS SOLD" : "EDIT ITEM"}
      <div className="bg-bg border border-border rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="bg-green-primary text-center px-8 py-6 flex items-center justify-between">
          <h2 className="text-2xl font-black text-silver-primary tracking-wide">
            EDIT ITEM
          </h2>
          <button
            onClick={onClose}
            className="text-silver-primary font-bold text-xl hover:opacity-60"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="px-8 py-8 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className={labelClass}>Brand</label>
              <select
                name="brand"
                defaultValue={item.brand.id}
                className={inputClass}
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.brand}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass}>Style</label>
              <select
                name="style"
                defaultValue={item.style.id}
                className={inputClass}
              >
                {styles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.style}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass}>Store</label>
              <select
                name="store"
                defaultValue={item.store?.id ?? ""}
                className={inputClass}
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.store}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Size</label>
                <select
                  name="size"
                  defaultValue={item.size}
                  className={inputClass}
                >
                  {["XS", "S", "M", "L", "XL", "XXL"].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Category</label>
                <select
                  name="cat"
                  defaultValue={item.category}
                  className={inputClass}
                >
                  {["hoodie", "shirt", "pants", "jacket", "shoes"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Purchase Price</label>
                <input
                  type="number"
                  step="0.01"
                  name="price_bought"
                  defaultValue={item.price_bought}
                  className={inputClass}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>
                  Sold Price{" "}
                  <span className="normal-case tracking-normal font-normal text-text-muted">
                    (optional)
                  </span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="price_sold"
                  defaultValue={item.price_sold ?? ""}
                  autoFocus={sellMode}
                  required={sellMode}
                  className={inputClass}
                  placeholder="—"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass}>Status</label>
              <select
                name="status"
                defaultValue={sellMode ? "sold" : item.status}
                className={inputClass}
              >
                <option value="not_listed">Not Listed</option>
                <option value="listed">Listed</option>
                <option value="sold">Sold</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass}>Sold on</label>
              <select
                name="platform"
                defaultValue={item.sold_platform ?? ""}
                className={inputClass}
              >
                <option value="">—</option>
                {PLATFORMS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div className="bg-red-900/20 border border-red-800 text-red-300 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-green-primary text-silver-primary py-4 rounded-full font-black text-lg hover:bg-green-hover transition-all"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default EditItemModal;
