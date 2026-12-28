import { apiSend } from "@/config/api";

export async function findCoupon(code) {
  const { data } = await apiSend(`coupons/${encodeURIComponent(code)}`);
  return { code: data.code, type: data.type, value: Number(data.value), minTotal: Number(data.min_total) };
}
