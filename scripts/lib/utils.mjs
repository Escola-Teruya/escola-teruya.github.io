export function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export const brl = (value) =>
  Number(value).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const waLink = (text, number) =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export function normalizeText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function paymentLabel(plan) {
  if (plan.paymentType === "cartão") return "no cartão";
  if (plan.paymentType === "mensal") return "mensalidade";
  if (plan.paymentType === "à vista") return "à vista";
  return plan.installments === 1 ? "à vista" : "";
}

export function planValue(plan) {
  return plan.installments > 1
    ? `${plan.installments}x R$ ${brl(plan.price)}`
    : `R$ ${brl(plan.price)}`;
}

export function planLabel(plan) {
  const mode = plan.mode;
  if (!mode) return plan.duration;
  if (!plan.duration || plan.duration === mode) return mode;
  return `${mode} de ${plan.duration}`;
}

export function planMessage(course, plan) {
  if (!plan) {
    return `Olá! Tenho interesse no curso de ${course.name}. Pode me passar mais informações?`;
  }
  const load = plan.workloadHours ? ` (${plan.workloadHours}h)` : "";
  const value =
    plan.installments > 1
      ? `${plan.installments}x de R$ ${brl(plan.price)}`
      : `R$ ${brl(plan.price)}`;
  return `Olá! Tenho interesse no curso de ${course.name}, plano ${planLabel(plan)}${load}, ${plan.schedule}, ${value}. Pode me passar mais informações?`;
}

export function searchText(course, areasById) {
  const labels = course.areas.map((id) => areasById[id]?.label ?? id).join(" ");
  const options = (course.options ?? []).join(" ");
  const subjects = (course.subjects ?? []).join(" ");
  return normalizeText(`${course.name} ${course.summary} ${labels} ${options} ${subjects}`);
}

export function minInstallment(course) {
  return course.plans.length
    ? Math.min(...course.plans.map((plan) => plan.price))
    : null;
}

export const INSTAGRAM_LOGO_ALT = "Logo da Escola Teruya";

export function absoluteBase(siteUrl) {
  const trimmed = String(siteUrl || "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error(`SITE_URL inválida: ${siteUrl}`);
  }
  if (/rafaelt0/i.test(trimmed)) {
    throw new Error(
      "SITE_URL não pode conter o usuário pessoal rafaelt0; use a organização Escola-Teruya."
    );
  }
  return trimmed;
}

export function basePathOf(siteUrl) {
  const path = new URL(absoluteBase(siteUrl) + "/").pathname;
  return path.endsWith("/") ? path : path + "/";
}
