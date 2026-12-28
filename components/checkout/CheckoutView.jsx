"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiSend } from "@/config/api";
import { useStore } from "@/components/store/StoreProvider";
import Price from "@/components/ui/Price";
import RemoteImage from "@/components/ui/RemoteImage";
import { placeOrder } from "@/service/orders";

const methods = [
  { method: "home_delivery", label: "Home Delivery", note: "We bring it to your address", icon: "fa-truck-fast" },
  { method: "store_pickup", label: "Store Pickup", note: "Collect it from our store, no fee", icon: "fa-store" },
];

const controlClass =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/15";

function placeSelection(value) {
  const id = String(value || "");
  if (id.startsWith("t-")) {
    return { shipping_upazila_id: null, shipping_thana_id: Number(id.slice(2)) };
  }
  const numeric = id.startsWith("u-") ? id.slice(2) : id;
  return { shipping_upazila_id: numeric ? Number(numeric) : null, shipping_thana_id: null };
}

export default function CheckoutView() {
  const store = useStore();
  const [method, setMethod] = useState("home_delivery");
  const [districts, setDistricts] = useState([]);
  const [districtState, setDistrictState] = useState("loading");
  const [districtId, setDistrictId] = useState("");
  const [thanas, setThanas] = useState([]);
  const [thanaState, setThanaState] = useState("idle");
  const [thanaId, setThanaId] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const district = districts.find((entry) => String(entry.id) === districtId) || null;
  const pickup = method === "store_pickup";
  const fee = pickup ? 0 : Number(district?.fee) || 0;
  const total = store.cartSubtotal - store.cartDiscount + fee;

  useEffect(() => {
    let cancelled = false;
    apiSend("locations/districts")
      .then((body) => {
        if (cancelled) return;
        const list = Array.isArray(body?.data) ? body.data : [];
        setDistricts(list);
        setDistrictState(list.length > 0 ? "ready" : "empty");
        const dhaka = list.find((entry) => entry.name === "Dhaka") || list[0];
        if (dhaka) {
          setThanaState("loading");
          setDistrictId(String(dhaka.id));
        }
      })
      .catch(() => {
        if (!cancelled) setDistrictState("empty");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!districtId) return undefined;
    let cancelled = false;
    apiSend(`locations/districts/${districtId}/thanas`)
      .then((body) => {
        if (cancelled) return;
        const list = Array.isArray(body?.data) ? body.data : [];
        setThanas(list);
        setThanaState(list.length > 0 ? "ready" : "empty");
        if (list[0]) setThanaId(String(list[0].id));
      })
      .catch(() => {
        if (!cancelled) setThanaState("empty");
      });
    return () => {
      cancelled = true;
    };
  }, [districtId]);

  function chooseDistrict(id) {
    setThanas([]);
    setThanaId("");
    setThanaState("loading");
    setDistrictId(id);
  }

  const nameParts = String(store.user.name || "").trim().split(/\s+/);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ");

  if (order) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-line bg-surface p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-3xl text-emerald-600">
          <i className="fa-solid fa-check" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black tracking-tight text-ink-strong">Order placed</h1>
          <p className="text-sm text-ink-muted">Thank you. We will call you to confirm this order.</p>
        </div>
        <dl className="space-y-3 rounded-xl border border-line bg-chip p-5 text-left text-sm">
          <div className="flex justify-between gap-4"><dt className="text-ink-muted">Order number</dt><dd className="font-bold text-ink-strong">{order.order_number}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-ink-muted">Payment</dt><dd className="font-bold text-ink-strong">{pickup ? "Cash at pickup" : "Cash on delivery"}</dd></div>
          <div className="flex justify-between gap-4 border-t border-line pt-3 text-base font-bold"><dt>Total</dt><dd><Price value={order.grand_total} className="text-brand" /></dd></div>
        </dl>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={`/track?order=${order.order_number}`} className="liquid-glass-red rounded-xl px-6 py-3 text-xs font-bold text-white">Track Order</Link>
          <Link href="/" className="rounded-xl border border-line px-6 py-3 text-xs font-bold hover:border-brand hover:text-brand">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  if (store.cartItems.length === 0) {
    return (
      <div className="space-y-4 rounded-2xl border border-line bg-surface p-12 text-center shadow-sm">
        <i className="fa-solid fa-cart-shopping text-5xl text-ink-muted" />
        <h1 className="text-lg font-bold text-ink-strong">Your cart is currently empty</h1>
        <Link href="/catalog" className="liquid-glass-red inline-block rounded-xl px-6 py-3 text-xs font-bold text-white">Start Shopping</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand">Home</Link>
        <i className="fa-solid fa-chevron-right text-[10px]" />
        <Link href="/cart" className="hover:text-brand">Shopping Cart</Link>
        <i className="fa-solid fa-chevron-right text-[10px]" />
        <span className="font-semibold text-ink">Checkout</span>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-ink-strong">Checkout</h1>
        {!store.user.isLoggedIn ? (
          <p className="text-sm text-ink-muted">
            Have an account?{" "}
            <button type="button" onClick={() => store.openUi("auth")} className="font-bold text-brand hover:underline">Sign in</button>
            {" "}to save this order to it.
          </p>
        ) : null}
      </div>

      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!pickup && !districtId) {
            setError("Choose a district, or select Store Pickup.");
            return;
          }
          if (!agreed) {
            setError("Please agree to the terms before confirming the order.");
            return;
          }
          const data = new FormData(event.currentTarget);
          setError("");
          setPending(true);
          try {
            const body = await placeOrder({
              shipping_method: method,
              shipping_name: `${data.get("first_name") || ""} ${data.get("last_name") || ""}`.trim(),
              shipping_phone: data.get("phone"),
              email: data.get("email"),
              shipping_address_line: pickup ? null : data.get("address"),
              shipping_district_id: pickup ? null : Number(districtId),
              ...placeSelection(pickup ? "" : thanaId),
              customer_note: data.get("comment") || null,
              coupon_code: store.cartDiscount > 0 ? store.activeCoupon.code : null,
              items: store.cartItems.map((item) => ({
                product_id: Number(item.product.id),
                qty: item.quantity,
                option_value_id: item.optionId || null,
              })),
            });
            store.forgetCart();
            setOrder(body.data);
          } catch (requestError) {
            const first = requestError.errors ? Object.values(requestError.errors).flat()[0] : "";
            setError(first || requestError.message || "Could not place the order.");
          } finally {
            setPending(false);
          }
        }}
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <Section icon="fa-user" title="Contact details" note="We call this number to confirm your order before we send it.">
            <Field label="First name" name="first_name" autoComplete="given-name" defaultValue={firstName} />
            <Field label="Last name" name="last_name" autoComplete="family-name" defaultValue={lastName} required={false} />
            <Field label="Mobile number" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="01XXXXXXXXX" pattern="01[0-9]{9}" title="11 digits, starting with 01" defaultValue={store.user.phone} />
            <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" defaultValue={store.user.email} />
          </Section>

          <Section icon="fa-truck-fast" title="Delivery">
            <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
              <legend className="sr-only">Delivery method</legend>
              {methods.map((entry) => {
                const selected = method === entry.method;
                return (
                  <label key={entry.method} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-brand/30 ${selected ? "border-brand bg-brand/5" : "border-line hover:border-brand/40"}`}>
                    <input type="radio" name="shipping_method" value={entry.method} checked={selected} onChange={() => setMethod(entry.method)} className="h-4 w-4 shrink-0 accent-brand" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-ink-strong">{entry.label}</span>
                      <span className="block text-xs text-ink-muted">{entry.note}</span>
                    </span>
                    <i className={`fa-solid ${entry.icon} text-lg ${selected ? "text-brand" : "text-ink-muted"}`} />
                  </label>
                );
              })}
            </fieldset>
            {/* Kept in the page while hidden, so a typed address survives switching to pickup and back. */}
            <div className={pickup ? "hidden" : "grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2"}>
              <SelectField label="District" value={districtId} onChange={chooseDistrict} required={!pickup} options={districts} emptyText={districtState === "loading" ? "Loading districts..." : "Districts are not available"} />
              <SelectField label="Thana" value={thanaId} onChange={setThanaId} required={!pickup} options={thanas} emptyText={{ idle: "Select a district first", loading: "Loading thanas...", empty: "Thanas are not available" }[thanaState] ?? ""} />
              {districtState === "empty" ? (
                <p role="alert" className="text-xs font-semibold text-brand sm:col-span-2">Districts could not be loaded. Reload the page to try again, or choose Store Pickup.</p>
              ) : null}
              <div className="sm:col-span-2">
                <Field label="Address" name="address" autoComplete="street-address" placeholder="House, road, area" defaultValue={store.user.address} required={!pickup} />
              </div>
            </div>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Order note <span className="font-normal text-ink-muted">(optional)</span></span>
              <textarea name="comment" rows={3} placeholder="Anything we should know about this order" className={`${controlClass} h-auto py-3`} />
            </label>
          </Section>

          <Section icon="fa-wallet" title="Payment">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-chip p-4 sm:col-span-2">
              <i className="fa-solid fa-money-bill-wave text-lg text-emerald-600" />
              <div>
                <p className="text-sm font-bold text-ink-strong">{pickup ? "Cash at pickup" : "Cash on delivery"}</p>
                <p className="text-xs text-ink-muted">{pickup ? "Pay at the store when you collect your order." : "Pay when your order reaches you."}</p>
              </div>
            </div>
          </Section>
        </div>

        <aside className="lg:sticky lg:top-40 lg:col-span-5 xl:col-span-4">
          <div className="space-y-5 rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-sm font-bold text-ink-strong">Order Summary</h2>
              <Link href="/cart" className="text-xs font-semibold text-brand hover:underline">Edit cart</Link>
            </div>
            <ul className="max-h-72 space-y-4 overflow-y-auto">
              {store.cartItems.map((item) => (
                <li key={`${item.product.id}-${item.optionId || 0}`} className="flex items-center gap-3">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-chip">
                    <RemoteImage src={item.product.image} alt="" sizes="56px" className="object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-bold text-ink-strong">{item.product.name}</p>
                    {item.optionLabel ? <p className="truncate text-[11px] text-ink-muted">{item.optionLabel}</p> : null}
                    <p className="text-[11px] text-ink-muted">Qty: {item.quantity}</p>
                  </div>
                  <Price value={item.unitPrice * item.quantity} className="shrink-0 text-xs font-bold" />
                </li>
              ))}
            </ul>
            <div className="space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><span className="text-ink-muted">Subtotal</span> <Price value={store.cartSubtotal} className="font-semibold" /></div>
              {store.cartDiscount > 0 ? (
                <div className="flex justify-between text-emerald-600">
                  <span>Coupon ({store.activeCoupon.code})</span>
                  <span className="font-semibold">- <Price value={store.cartDiscount} /></span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-ink-muted">{pickup ? "Store pickup" : "Home delivery"}</span>
                {pickup ? <span className="font-semibold text-emerald-600">Free</span> : district ? <Price value={fee} className="font-semibold" /> : <span className="text-ink-muted">Choose a district</span>}
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-3 font-bold text-ink-strong">
                <span>Total</span>
                <Price value={total} className="text-xl font-black text-brand" />
              </div>
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-ink-muted">
              <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand" />
              <span>
                I have read and agree to the{" "}
                <Link href="/info/terms" target="_blank" className="font-semibold text-ink underline hover:text-brand">Terms and Conditions</Link>
                , Privacy Policy and Refund and Return Policy
              </span>
            </label>
            {error ? <p role="alert" className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-xs font-semibold text-brand">{error}</p> : null}
            <button type="submit" disabled={pending} className="liquid-glass-red w-full rounded-xl py-3.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {pending ? "Placing order..." : "Confirm Order"}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Section({ icon, title, note, children }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <header className="mb-5 flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-sm text-brand">
          <i className={`fa-solid ${icon}`} />
        </span>
        <div>
          <h2 className="text-base font-bold text-ink-strong">{title}</h2>
          {note ? <p className="text-xs text-ink-muted">{note}</p> : null}
        </div>
      </header>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function FieldLabel({ children, required }) {
  return (
    <span className="mb-1.5 block text-xs font-semibold text-ink">
      {children} {required ? <span className="text-brand">*</span> : <span className="font-normal text-ink-muted">(optional)</span>}
    </span>
  );
}

function Field({ label, required = true, ...input }) {
  return (
    <label className="block">
      <FieldLabel required={required}>{label}</FieldLabel>
      <input required={required} className={controlClass} {...input} />
    </label>
  );
}

function SelectField({ label, value, onChange, required, options, emptyText }) {
  return (
    <label className="block">
      <FieldLabel required>{label}</FieldLabel>
      <span className="relative block">
        <select value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={options.length === 0} className={`${controlClass} appearance-none pr-10 disabled:cursor-not-allowed disabled:opacity-60`}>
          {options.length === 0 ? <option value="">{emptyText}</option> : null}
          {options.map((entry) => (
            <option key={entry.id} value={entry.id}>{entry.name}</option>
          ))}
        </select>
        <i className="fa-solid fa-chevron-down pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-xs text-ink-muted" />
      </span>
    </label>
  );
}
