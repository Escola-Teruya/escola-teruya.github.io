import fs from "node:fs";
import path from "node:path";

const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fail(message) {
  throw new Error(`data/site.json inválido: ${message}`);
}

function requireString(value, label) {
  if (typeof value !== "string" || !value.trim()) fail(`${label} deve ser texto não vazio`);
}

function requireImage(root, value, label) {
  requireString(value, label);
  if (/^(https?:)?\/\//i.test(value)) {
    fail(`${label} deve ser um arquivo local, não uma URL (${value})`);
  }
  const full = path.join(root, value);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    fail(`${label} não existe: ${value}`);
  }
}

export function validateSiteData(data, root = process.cwd()) {
  if (!data || typeof data !== "object") fail("raiz deve ser um objeto");

  const s = data.school;
  if (!s || typeof s !== "object") fail("school ausente");
  for (const key of [
    "name",
    "shortName",
    "unit",
    "tagline",
    "description",
    "whatsapp",
    "whatsappDisplay",
    "email",
    "copyright",
    "priceNotice",
    "portalUrl",
    "facebookUrl",
  ]) {
    requireString(s[key], `school.${key}`);
  }
  if (!/^\d{12,13}$/.test(s.whatsapp)) fail("school.whatsapp deve conter DDI+DDD+número");
  if (s.phones !== undefined) {
    if (!Array.isArray(s.phones)) fail("school.phones deve ser lista");
    for (const [i, phone] of s.phones.entries()) {
      requireString(phone.label, `school.phones[${i}].label`);
      requireString(phone.href, `school.phones[${i}].href`);
      if (!phone.href.startsWith("tel:")) fail(`school.phones[${i}].href deve ser tel:`);
    }
  }
  requireString(s.address?.line1, "school.address.line1");
  requireString(s.address?.line2, "school.address.line2");
  requireString(s.address?.reference, "school.address.reference");
  requireString(s.mapsUrl, "school.mapsUrl");
  requireString(s.mapsEmbedUrl, "school.mapsEmbedUrl");
  if (!Array.isArray(s.hours) || s.hours.length === 0) fail("school.hours ausente");
  for (const [i, h] of s.hours.entries()) {
    requireString(h.days, `school.hours[${i}].days`);
    requireString(h.time, `school.hours[${i}].time`);
  }
  requireString(s.instagram?.handle, "school.instagram.handle");
  requireString(s.instagram?.url, "school.instagram.url");
  if (!Array.isArray(s.otherUnits)) fail("school.otherUnits ausente");
  for (const [i, u] of s.otherUnits.entries()) {
    requireString(u.title, `school.otherUnits[${i}].title`);
    requireString(u.body, `school.otherUnits[${i}].body`);
    requireString(u.contact, `school.otherUnits[${i}].contact`);
  }

  if (!Array.isArray(data.proof) || data.proof.length !== 4) fail("proof deve ter 4 itens");

  if (!Array.isArray(data.areas) || data.areas.length < 2) fail("areas ausente");
  const areaIds = new Set();
  for (const [i, area] of data.areas.entries()) {
    if (!slugRe.test(area.id || "")) fail(`areas[${i}].id inválido`);
    if (areaIds.has(area.id)) fail(`área duplicada: ${area.id}`);
    areaIds.add(area.id);
    requireString(area.label, `areas[${i}].label`);
  }

  if (!Array.isArray(data.courses) || data.courses.length === 0) fail("courses ausente");
  const slugs = new Set();
  for (const [i, c] of data.courses.entries()) {
    const at = `courses[${i}]`;
    if (!slugRe.test(c.slug || "")) fail(`${at}.slug inválido`);
    if (slugs.has(c.slug)) fail(`slug duplicado: ${c.slug}`);
    slugs.add(c.slug);
    requireString(c.name, `${at}.name`);
    requireString(c.summary, `${at}.summary`);
    if (!Array.isArray(c.areas) || c.areas.length === 0) fail(`${at}.areas ausente`);
    for (const a of c.areas) if (!areaIds.has(a)) fail(`${at}.areas contém área desconhecida: ${a}`);
    requireImage(root, c.photo, `${at}.photo`);
    requireString(c.photoAlt, `${at}.photoAlt`);
    if (!Array.isArray(c.plans)) fail(`${at}.plans deve ser lista`);
    for (const [j, p] of c.plans.entries()) {
      const pt = `${at}.plans[${j}]`;
      requireString(p.duration, `${pt}.duration`);
      if (p.workloadHours !== null && (typeof p.workloadHours !== "number" || p.workloadHours <= 0)) {
        fail(`${pt}.workloadHours deve ser número positivo ou null`);
      }
      requireString(p.schedule, `${pt}.schedule`);
      if (!Number.isInteger(p.installments) || p.installments < 1) {
        fail(`${pt}.installments inválido`);
      }
      if (typeof p.price !== "number" || p.price <= 0) fail(`${pt}.price inválido`);
      requireString(p.paymentType, `${pt}.paymentType`);
    }
    if (c.subjects !== undefined && !Array.isArray(c.subjects)) fail(`${at}.subjects inválido`);
    if (c.materials !== undefined && !Array.isArray(c.materials)) fail(`${at}.materials inválido`);
    if (c.options !== undefined && !Array.isArray(c.options)) fail(`${at}.options inválido`);
    if (c.materialHighlight !== undefined) requireString(c.materialHighlight, `${at}.materialHighlight`);
  }

  if (!Array.isArray(data.featuredSlugs) || data.featuredSlugs.length !== 6) {
    fail("featuredSlugs deve ter 6 cursos");
  }
  for (const slug of data.featuredSlugs) {
    if (!slugs.has(slug)) fail(`featuredSlugs aponta para curso inexistente: ${slug}`);
  }

  const h = data.hero;
  if (!h || !Array.isArray(h.headlineLines) || h.headlineLines.length === 0) fail("hero.headlineLines ausente");
  requireString(h.lead, "hero.lead");
  if (!Array.isArray(h.slides) || h.slides.length === 0) fail("hero.slides ausente");
  for (const [i, slide] of h.slides.entries()) {
    requireString(slide.area, `hero.slides[${i}].area`);
    requireString(slide.alt, `hero.slides[${i}].alt`);
    requireString(slide.position, `hero.slides[${i}].position`);
    requireImage(root, slide.image, `hero.slides[${i}].image`);
  }

  const st = data.story;
  if (!st || typeof st !== "object") fail("story ausente");
  requireString(st.year, "story.year");
  requireString(st.title, "story.title");
  if (!Array.isArray(st.paragraphs) || st.paragraphs.length === 0) fail("story.paragraphs ausente");
  if (!Array.isArray(st.gallery) || st.gallery.length === 0) fail("story.gallery ausente");
  for (const [i, g] of st.gallery.entries()) {
    requireImage(root, g.image, `story.gallery[${i}].image`);
    requireString(g.caption, `story.gallery[${i}].caption`);
    requireString(g.alt, `story.gallery[${i}].alt`);
  }
  if (st.gallery.filter(item => item.award).length !== 1 || !st.gallery.some(item => !item.award)) {
    fail("A galeria precisa de uma foto da premiação e fotos da escola");
  }
  for (const field of ["name", "organization", "source"]) requireString(st.award?.[field], `story.award.${field}`);
  if (!Number.isInteger(st.award.year)) fail("story.award.year inválido");
  requireImage(root, st.award.original, "story.award.original");
  for (const field of ["publisher", "published", "duration", "description"]) requireString(st.video?.[field], `story.video.${field}`);
  requireString(st.video?.youtubeId, "story.video.youtubeId");
  requireString(st.video?.title, "story.video.title");
  requireString(st.video?.alt, "story.video.alt");
  requireImage(root, st.video.poster, "story.video.poster");

  const al = data.alumni;
  if (!al || typeof al !== "object") fail("alumni ausente");
  for (const field of ["eyebrow", "title", "titleAccent", "lead", "note"]) {
    requireString(al[field], `alumni.${field}`);
  }
  if (!Array.isArray(al.items) || al.items.length < 3) {
    fail("alumni.items deve ter ao menos 3 relatos");
  }
  for (const [i, item] of al.items.entries()) {
    for (const field of ["outcome", "quote", "author", "context", "url"]) {
      requireString(item[field], `alumni.items[${i}].${field}`);
    }
    if (!/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]+&lc=[\w.-]+$/.test(item.url)) {
      fail(`alumni.items[${i}].url deve apontar para um comentário público no YouTube`);
    }
    if (item.highlight !== undefined) {
      requireString(item.highlight, `alumni.items[${i}].highlight`);
      if (!item.quote.includes(item.highlight)) {
        fail(`alumni.items[${i}].highlight deve ser um trecho exato de quote`);
      }
    }
  }

  const insta = data.instagramSection;
  if (!insta || typeof insta !== "object") fail("instagramSection ausente");
  requireString(insta.title, "instagramSection.title");
  if (!Array.isArray(insta.items) || insta.items.length === 0) fail("instagramSection.items ausente");
  for (const [i, item] of insta.items.entries()) {
    requireImage(root, item.image, `instagramSection.items[${i}].image`);
    for (const field of ["alt", "caption", "author", "url"]) {
      requireString(item[field], `instagramSection.items[${i}].${field}`);
    }
    if (!/^https:\/\/www\.instagram\.com\/[\w.]+\/(p|reel)\/[\w-]+\/$/.test(item.url)) {
      fail(`instagramSection.items[${i}].url deve apontar para uma publicação do Instagram`);
    }
  }

  requireImage(root, data.defaultOgImage, "defaultOgImage");
  requireImage(root, "assets/teruya-logo.png", "assets/teruya-logo.png");
  for (const fav of ["assets/favicon.svg", "assets/favicon-32.png", "assets/apple-touch-icon.png"]) {
    if (!fs.existsSync(path.join(root, fav))) fail(`arquivo ausente: ${fav}`);
  }

  const forbiddenNames = data.courses.filter((c) =>
    /alongamento afro|micropigmenta|aperfeiçoamento manicure|microblading|auto[- ]?maquiagem/i.test(c.name)
  );
  if (forbiddenNames.length) {
    fail(`curso fora do escopo presente: ${forbiddenNames.map((c) => c.name).join(", ")}`);
  }
  return true;
}
