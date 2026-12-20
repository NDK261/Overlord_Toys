import type { Product } from "@/types/product";
export const profiles = {
  study: [40, 0, 8, 25, 0, 20, 20, 25, 10],
  office: [45, 0, 8, 25, 0, 25, 20, 15, 15],
  design: [65, 60, 16, 25, 35, 25, 5, 5, 5],
  gaming: [60, 65, 16, 20, 45, 20, 5, 5, 5],
};
export const labels = {
  study: "Học tập",
  office: "Văn phòng",
  design: "Đồ họa",
  gaming: "Gaming",
};
export function rank(
  models: Product[],
  need: keyof typeof profiles,
  budget: number,
  limit = 5,
) {
  if (
    !Object.hasOwn(profiles, need) ||
    !Number.isSafeInteger(budget) ||
    budget < 1 ||
    !Number.isInteger(limit) ||
    limit < 1
  )
    throw Error("INVALID");
  const [c, g, r, ...weights] = profiles[need];
  return models
    .flatMap((p) => {
      const m = p.laptop;
      if (
        !m ||
        p.stock < 1 ||
        p.price > budget ||
        m.cpu_score < c ||
        m.gpu_score < g ||
        m.ram_gb < r
      )
        return [];
      const scores = [
        m.cpu_score / 100,
        m.gpu_score / 100,
        m.ram_gb / 32,
        m.battery_wh / 80,
        (2.5 - m.weight_kg) / 1.5,
        1 - p.price / budget,
      ].map((v, i) => Math.max(0, Math.min(1, v)) * weights[i]);
      const reasons = [0, 1, 2, 3, 4]
        .sort((a, b) => scores[b] - scores[a])
        .slice(0, 2)
        .map(
          (i) =>
            [
              m.cpu,
              m.gpu,
              m.ram_gb + " GB RAM",
              m.battery_wh + " Wh",
              m.weight_kg + " kg",
            ][i],
        );
      return [{ ...p, score: scores.reduce((a, b) => a + b, 0), reasons }];
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.price - b.price ||
        a.laptop!.sku.localeCompare(b.laptop!.sku),
    )
    .slice(0, limit);
}
