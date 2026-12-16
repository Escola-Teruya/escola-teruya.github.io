import { SPRITE } from "./icons.mjs";
import {
  brl,
  escapeHtml,
  minInstallment,
  normalizeText,
  paymentLabel,
  planLabel,
  planMessage,
  planValue,
  searchText,
  waLink,
} from "./utils.mjs";

const e = escapeHtml;
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const arrow = `<svg class="arr" aria-hidden="true"><use href="#i-arrow"/></svg>`;

const areaMap = (data) => Object.fromEntries(data.areas.map((a) => [a.id, a]));

function split(text, offset = 0, highlightOr = false) {
  return String(text)
    .split(" ")
    .map((word, i) => {
      const isOr = highlightOr && /^ou$/i.test(word);
      return `<span class="w"><span style="--i:${i + offset}"${isOr ? ' class="or-word"' : ""}>${e(word)}</span></span>`;
    })
    .join(" ");
}

function highlightOrText(text) {
  return e(text).replace(/\b(ou)\b/gi, '<span class="or-word">$1</span>');
}

function cardBadges(course) {
  const badges = [];
  if (course.options?.length) {
    badges.push('<span class="card-badge card-badge-choice">Escolha 1 curso (um ou outro)</span>');
  }
  if (course.materialHighlight) {
    badges.push('<span class="card-badge card-badge-red">Não precisa comprar material · ganha kit</span>');
  } else if (course.materialFromSchool) {
    badges.push('<span class="card-badge card-badge-red">Material utilizado da escola</span>');
  } else if (course.materials?.length) {
    badges.push('<span class="card-badge card-badge-red">Lista de materiais do aluno</span>');
  }
  return badges.length ? `<div class="card-badges">${badges.join("")}</div>` : "";
}

function jsonLdScript(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
}

function organizationLd(data, baseAbs) {
  const s = data.school;
  return {
    "@type": "EducationalOrganization",
    "@id": `${baseAbs}/#escola`,
    name: s.name,
    alternateName: `${s.name} — ${s.unit}`,
    description: s.description,
    url: `${baseAbs}/`,
    logo: `${baseAbs}/assets/teruya-logo.png`,
    image: `${baseAbs}/${data.defaultOgImage}`,
    telephone: s.phones?.[0]?.href.replace("tel:", "") || `+${s.whatsapp}`,
    email: s.email,
    foundingDate: String(s.foundingYear),
    award: `${data.story.award.name} — ${data.story.award.organization} (${data.story.award.year})`,
    subjectOf: {
      "@type": "VideoObject",
      name: data.story.video.title,
      url: `https://www.youtube.com/watch?v=${data.story.video.youtubeId}`,
      thumbnailUrl: `${baseAbs}/${data.story.video.poster}`,
      uploadDate: data.story.video.published,
      description: data.story.video.description,
      publisher: { "@type": "Organization", name: data.story.video.publisher },
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: s.address.line1,
      addressLocality: "São Paulo",
      addressRegion: "SP",
      postalCode: "01205-000",
      addressCountry: "BR",
    },
    areaServed: "São Paulo",
    sameAs: [s.instagram.url, s.facebookUrl],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "17:00",
      },
    ],
  };
}

function breadcrumbLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function hoursSummary(s) {
  return s.hours.map((h) => `${h.days}, ${h.time}`).join(" · ");
}

function layout({
  data,
  root,
  homeHref,
  active = "",
  title,
  description,
  canonical,
  ogImage,
  ogType = "website",
  body,
  jsonLd,
  page,
  noindex = false,
}) {
  const css = `${root}assets/css/site.css`;
  const js = `${root}assets/js/site.js`;
  const logo = `${root}assets/teruya-logo.png`;
  const graph = jsonLd ? { "@context": "https://schema.org", "@graph": jsonLd } : null;
  return `<!DOCTYPE html>
<html lang="pt-BR" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
<meta name="theme-color" content="#131E42">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(canonical)}">`}
<meta property="og:type" content="${e(ogType)}">
<meta property="og:site_name" content="${e(data.school.name)} — ${e(data.school.unit)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(description)}">
${canonical ? `<meta property="og:url" content="${e(canonical)}">` : ""}
<meta property="og:image" content="${e(ogImage)}">
<meta property="og:image:alt" content="${e(data.school.name)} — ${e(data.school.unit)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${e(title)}">
<meta name="twitter:description" content="${e(description)}">
<meta name="twitter:image" content="${e(ogImage)}">
<link rel="icon" type="image/svg+xml" href="${root}assets/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="${root}assets/favicon-32.png">
<link rel="apple-touch-icon" href="${root}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=TikTok+Sans:opsz,wght@12..36,400..800&display=swap" rel="stylesheet">
${page === "home" ? '<link rel="preload" href="assets/fonts/dm-serif-display-italic.woff2" as="font" type="font/woff2" crossorigin>' : ""}
<link rel="stylesheet" href="${css}">
<script>document.documentElement.classList.remove("no-js");document.documentElement.classList.add("js");window.__siteFailed=false;window.__siteFail=function(){if(window.__siteFailed)return;window.__siteFailed=true;document.documentElement.classList.remove("js","anim");document.documentElement.classList.add("no-js")};window.__siteBoot=setTimeout(window.__siteFail,4000)</script>
${graph ? jsonLdScript(graph) : ""}
</head>
<body data-page="${e(page)}" data-wa="${e(data.school.whatsapp)}">
<a class="skip" href="#main">Pular para o conteúdo</a>
${SPRITE}
<div class="hours-bar">
  <div class="wrap">
    <a class="hours-pill" href="${e(homeHref)}#contato">${icon("clock")}<span><b>Funcionamento:</b> <span class="num">${e(hoursSummary(data.school))}</span>${data.school.hoursNote ? ` <strong class="hours-closed">${e(data.school.hoursNote)}</strong>` : ""}</span><span class="hours-loc"> · ${e(data.school.address.line1)}</span></a>
  </div>
</div>
<header class="site-header" id="top">
  <div class="wrap">
    <a class="brand" href="${e(homeHref)}" aria-label="${e(data.school.name)}, página inicial">
      <img src="${logo}" alt="${e(data.school.name)} — ${e(data.school.tagline)}" width="439" height="40">
    </a>
    <nav class="nav" aria-label="Principal">
      <a href="${root}cursos/index.html" data-nav="cursos"${active === "cursos" ? ' aria-current="page"' : ""}>Cursos</a>
      <a href="${e(homeHref)}#sobre" data-nav="sobre">Sobre</a>
      <a href="${e(homeHref)}#contato" data-nav="contato">Contato</a>
      ${page === "home" ? `<a class="mobile-wa" href="${e(waLink("Olá! Gostaria de informações sobre os cursos da unidade Centro.", data.school.whatsapp))}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
    </nav>
    <a class="btn btn-wa btn-sm" href="${e(waLink("Olá! Vim pelo site e gostaria de informações sobre os cursos.", data.school.whatsapp))}" target="_blank" rel="noopener">${icon("wa")}WhatsApp</a>
  </div>
</header>

<main id="main">
${body}
</main>

${footer(data, root, homeHref)}
${page === "home" ? "" : actionbar(data)}
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
<script src="${js}" defer onerror="window.__siteFail&&window.__siteFail()"></script>
</body>
</html>
`;
}

function footer(data, root, homeHref) {
  const s = data.school;
  return `<footer>
  <div class="wrap">
    <div class="cols">
      <div>
        <a class="logo" href="${e(homeHref)}" aria-label="${e(s.name)}, página inicial"><img loading="lazy" src="${root}assets/teruya-logo.png" alt="${e(s.name)} — ${e(s.tagline)}" width="417" height="38"></a>
        <p style="margin:16px 0 0;max-width:34ch">${e(s.address.line1)}, ${e(s.address.line2)}. ${e(s.address.reference)}.</p>
        <p class="footer-hours num">${icon("clock")}<span><b>Funcionamento:</b> ${e(hoursSummary(s))}${s.hoursNote ? ` <strong class="hours-closed">${e(s.hoursNote)}</strong>` : ""}</span></p>
      </div>
      <nav aria-label="Rodapé">
        <a href="${root}cursos/index.html">Cursos</a>
        <a href="${e(homeHref)}#sobre">Sobre</a>
        <a href="${e(homeHref)}#contato">Contato</a>
      </nav>
      <div class="social">
        <a href="${e(s.instagram.url)}" target="_blank" rel="noopener" aria-label="Instagram">${icon("ig")}</a>
        <a href="${e(s.facebookUrl)}" target="_blank" rel="noopener" aria-label="Facebook">${icon("fb")}</a>
        <a href="${e(waLink("Olá! Vim pelo site.", s.whatsapp))}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon("wa")}</a>
      </div>
    </div>
    <div class="legal">
      <span>${e(s.copyright)}</span>
      <span>Valores sujeitos a alteração. Confirmação pelo WhatsApp.</span>
    </div>
  </div>
  <div class="mark" aria-hidden="true" data-reveal></div>
</footer>`;
}

function actionbar(data) {
  const s = data.school;
  const callBtn = s.phones?.length
    ? `\n  <a class="btn btn-outline" href="${e(s.phones[0].href)}" aria-label="Ligar para a escola">${icon("phone")}<span>Ligar</span></a>`
    : "";
  return `<div class="actionbar">${callBtn}
  <a class="btn btn-wa" href="${e(waLink("Olá! Vim pelo site e gostaria de informações sobre os cursos.", s.whatsapp))}" target="_blank" rel="noopener">${icon("wa")}Falar no WhatsApp</a>
</div>`;
}

function featuredPlan(course, min) {
  const plan = course.plans.find(p => p.price === min);
  if (!plan) return '<div class="price">Valores sob consulta</div>';
  const payment = plan.paymentType === "mensal"
    ? `${plan.installments} ${plan.installments === 1 ? "mensalidade" : "mensalidades"} de R$ ${brl(plan.price)}`
    : `${planValue(plan)} ${paymentLabel(plan)}`.trim();
  const details = [planLabel(plan), plan.workloadHours && `${plan.workloadHours}h`, plan.schedule];
  const count = course.plans.length;
  return `<div class="meta">${e(details.filter(Boolean).join(" · "))}</div>
    <div class="price"><b class="num">${e(payment)}</b>
      <span class="go">${count > 1 ? `Ver os ${count} planos` : "Ver curso"}${arrow}</span>
    </div>`;
}

function card(course, index, root, data, featured = false) {
  const areas = areaMap(data);
  const min = minInstallment(course);
  const count = course.plans.length;
  const areaLabel = areas[course.areas[0]]?.label ?? course.areas[0];
  const meta = `${course.areas.map((a) => areas[a]?.label ?? a).join(" · ")}${
    count ? ` · ${count} ${count > 1 ? "planos" : "plano"}` : ""
  }${course.materialFromSchool ? " · Material da escola" : ""}`;
  const courseHref = `${root}cursos/${course.slug}/index.html`;
  const courseWa = waLink(planMessage(course), data.school.whatsapp);
  const shareText =
    min !== null
      ? `${course.name} na Escola Teruya (parcelas a partir de R$ ${brl(min)}). Veja os planos:`
      : `${course.name} na Escola Teruya. Veja horários e informações:`;
  return `<article class="card" style="--d:${(index % 3) * 55}ms" data-search="${e(searchText(course, areas))}" data-areas="${e(course.areas.join(" "))}" data-reveal>
    <a class="card-main" href="${courseHref}">
      <div class="ph"><img loading="lazy" decoding="async" src="${root}${e(course.photo)}" alt="${e(course.photoAlt)}"><span class="reel-tag">${e(areaLabel)}${course.materialHighlight ? " · Ganha kit de material" : course.materialFromSchool ? " · Material da escola" : ""}</span></div>
      <div class="body">
        <h3>${course.options?.length ? highlightOrText(course.name) : e(course.name)}</h3>
        ${cardBadges(course)}
        ${featured ? featuredPlan(course, min) : `<p class="card-summary">${e(course.summary)}</p>
        <div class="meta">${e(meta)}</div>
        <div class="price">${
          min !== null
            ? `<span>Parcelas a partir de <b class="num">R$ ${brl(min)}</b></span>`
            : "<span>Valores sob consulta</span>"
        }<span class="go">Ver curso${arrow}</span></div>`}
      </div>
    </a>
    ${featured ? "" : `<div class="reel-rail" aria-label="Ações rápidas para ${e(course.name)}">
      <a class="rail-btn rail-wa" href="${e(courseWa)}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp sobre ${e(course.name)}">${icon("wa")}<span>WhatsApp</span></a>
      <button class="rail-btn rail-share" type="button" data-share-title="${e(course.name)}" data-share-text="${e(shareText)}" data-share-url="${courseHref}" aria-label="Compartilhar ${e(course.name)}">${icon("share")}<span>Compartilhar</span></button>
    </div>`}
  </article>`;
}

function storiesStrip(data, root) {
  const areaThumbs = {
    cabelo: "assets/img/insta/nb-cabeleireiro.jpg",
    barbearia: "assets/img/insta/nb-barbeiro.jpg",
    quimica: "assets/img/cursos/nb-quimica.jpg",
    unhas: "assets/img/insta/nb-manicure.jpg",
    olhar: "assets/img/insta/nb-sobrancelhas.jpg",
    maquiagem: "assets/img/insta/nb-maquiagem.jpg",
    depilacao: "assets/img/cursos/nb-depilacao.jpg",
  };
  return `<nav class="stories" aria-label="Explorar cursos por área">${data.areas
    .map((area, i) => {
      const thumb = areaThumbs[area.id] || "assets/img/insta/nb-cabeleireiro.jpg";
      return `<a class="story-ring" data-reveal style="--d:${i * 45}ms" href="${root}cursos/index.html?area=${e(area.id)}#filters"><span class="ring"><img loading="lazy" decoding="async" src="${root}${thumb}" alt="Cursos de ${e(area.label)}" aria-hidden="true"></span><span>${e(area.label)}</span></a>`;
    })
    .join("")}<a class="all-areas link-arrow" href="${root}cursos/index.html">Ver todos${arrow}</a></nav>`;
}

function hero(data, root) {
  const s = data.school;
  const h = data.hero;
  return `<section class="hero intro" aria-label="Apresentação">
    <div class="hero-art">
    <div class="slides">${h.slides
      .map(
        (slide, i) =>
          `<figure class="slide${i === 0 ? " on" : ""}"><img ${
            i === 0 ? "src" : "data-src"
          }="${root}${e(slide.image)}" alt="${e(slide.alt)}" style="object-position:${e(slide.position)}" decoding="async"${
            i === 0 ? ' fetchpriority="high"' : ' loading="lazy"'
          }></figure>`
      )
      .join("")}<div class="blade" aria-hidden="true"></div></div>
      <svg class="school-seal" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="59" fill="currentColor"/>
        <g fill="var(--navy)">
          <defs>
            <path id="seal-top" d="M17 60a43 43 0 0 1 86 0"/>
            <path id="seal-bottom" d="M9 60a51 51 0 0 0 102 0"/>
          </defs>
          <g class="seal-ring">
            <circle cx="60" cy="60" r="36" fill="none" stroke="currentColor" color="var(--navy)" stroke-width=".8"/>
            <text><textPath href="#seal-top" startOffset="50%">ESCOLA TERUYA</textPath></text>
            <text><textPath href="#seal-bottom" startOffset="50%">DESDE ${s.foundingYear}</textPath></text>
            <path d="m13 57 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" id="seal-star"/>
            <use href="#seal-star" x="94"/>
          </g>
          <g class="seal-scissors">
            <g transform="rotate(36 60 60)">
              <circle cx="49" cy="78" r="6.7" fill="none" stroke="var(--navy)" stroke-width="2.4"/>
              <circle cx="71" cy="78" r="6.7" fill="none" stroke="var(--navy)" stroke-width="2.4"/>
              <path d="M52 72 73 32Q74 41 63 61L54 74ZM68 72 47 32Q46 41 57 61L66 74ZM75 83q5 8 12 4l-1-2q-5 2-9-4"/>
              <circle cx="60" cy="59" r="1.3" fill="var(--peach)"/>
            </g>
          </g>
        </g>
      </svg>
      <div class="photo-controls" role="group" aria-label="Fotos das técnicas">
        ${h.slides.map((slide, i) => `<button type="button" class="photo-choice" aria-label="Foto de ${e(slide.area)}" aria-pressed="${i === 0}"></button>`).join("")}
        <button type="button" class="pp" aria-label="Pausar a troca de fotos"><svg class="i-pause" aria-hidden="true"><use href="#i-pause"/></svg><svg class="i-play" aria-hidden="true"><use href="#i-play"/></svg></button>
      </div>
    </div>
    <div class="wrap">
      <h1>${h.headlineLines.map((line, i) => `<span class="hl-line" style="--i:${i}"><span>${e(line)}</span></span>`).join(" ")}</h1>
      <p>${e(h.lead)}</p>
      <a class="btn course-link" href="${root}cursos/index.html">Ver os ${data.courses.length} cursos e valores${arrow}</a>
      <a class="location" href="#contato">${icon("pin")}Centro de SP · Perto do metrô República</a>
    </div>
  </section>`;
}

function about(data, root) {
  const story = data.story;
  const { award, video } = story;
  const photo = story.gallery.find(item => item.award);
  const gallery = story.gallery.filter(item => !item.award);
  const g0 = gallery[0];
  const watch = `https://www.youtube.com/watch?v=${video.youtubeId}`;
  return `<section class="block about" id="sobre">
    <div class="year" aria-hidden="true">${e(story.year)}</div>
    <div class="wrap">
      <div class="cols">
        <figure class="gallery" style="margin:0" data-reveal>
          <div class="main" id="g-main"><img loading="lazy" src="${root}${e(g0.image)}" alt="${e(g0.alt)}"></div>
          <figcaption id="g-cap">${e(g0.caption)}</figcaption>
          <div class="thumbs" role="group" aria-label="Fotos da escola">${gallery
            .map(
              (item, i) =>
                `<button type="button" data-g="${i}" data-src="${root}${e(item.image)}" data-caption="${e(item.caption)}" data-alt="${e(item.alt)}" aria-current="${i === 0}" aria-label="Foto ${i + 1}: ${e(item.caption)}"><img loading="lazy" src="${root}${e(item.image)}" alt="${e(item.alt)}"></button>`
            )
            .join("")}</div>
        </figure>
        <div class="story" data-reveal style="--d:.08s">
          <h2 style="margin-bottom:20px" data-split>${split(story.title)}</h2>
          ${story.paragraphs
            .map((p, i) => `<p${i === 0 ? ' class="first"' : ""}>${e(p)}</p>`)
            .join("\n          ")}
        </div>
      </div>
      <div class="coverage">
        <section id="premio" aria-labelledby="award-title" data-reveal style="--d:.05s">
          <h3 id="award-title">Prêmio internacional</h3>
          <p>Em ${award.year}, a ${e(award.organization)} concedeu à Escola Teruya o prêmio <strong>${e(award.name)}</strong>.</p>
          <figure>
            <img src="${root}${e(photo.image)}" alt="${e(photo.alt)}" loading="lazy">
            <figcaption>${e(photo.caption)}</figcaption>
          </figure>
          <div class="sources">
            <a class="link-arrow" href="${root}${e(award.original)}" target="_blank" rel="noopener">Foto original${arrow}</a>
            <a class="link-arrow" href="${e(award.source)}" target="_blank" rel="noopener">Fonte da escola${arrow}</a>
          </div>
        </section>
        <section class="video" id="reportagem" aria-labelledby="news-title" data-reveal style="--d:.14s">
          <h3 id="news-title">A Teruya no ${e(video.publisher)}</h3>
          <p>${e(video.description)}</p>
          <div class="frame" id="video">
            <img src="${root}${e(video.poster)}" alt="${e(video.alt)}" loading="lazy">
            <a data-video="${e(video.youtubeId)}" href="${e(watch)}" target="_blank" rel="noopener"><span class="play">${icon("play")}</span><span class="sr">Assistir à reportagem ${e(video.title)}</span></a>
          </div>
          <div class="byline"><strong>${e(video.title)}</strong><br>${e(new Date(video.published).toLocaleDateString("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" }))} · ${e(video.duration)}</div>
          <a class="link-arrow" href="${e(watch)}" target="_blank" rel="noopener">Assistir no YouTube${arrow}</a>
        </section>
      </div>
    </div>
  </section>`;
}

function authorInitial(author) {
  const clean = String(author || "").replace(/^@/, "").trim();
  return (clean[0] || "T").toUpperCase();
}

function highlightQuote(quote, highlight) {
  if (!highlight) return e(quote);
  const idx = quote.indexOf(highlight);
  if (idx === -1) return e(quote);
  const before = quote.slice(0, idx);
  const match = quote.slice(idx, idx + highlight.length);
  const after = quote.slice(idx + highlight.length);
  return `${e(before)}<mark class="print-hl">${e(match)}</mark>${e(after)}`;
}

const YT_BADGE = `<span class="print-yt" aria-hidden="true"><svg viewBox="0 0 24 17" width="18" height="13"><rect width="24" height="17" rx="4" fill="#FF0000"/><path d="M9.5 4.8L16 8.5l-6.5 3.7z" fill="#fff"/></svg><span>YouTube</span></span>`;
const THUMB_ICON = `<svg class="print-thumb" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l3.6-7.2A1.8 1.8 0 0 1 14 4.6V9h4.6a2 2 0 0 1 2 2.3l-1.1 6.7a2 2 0 0 1-2 1.7H7"/></svg>`;

function alumni(data, root) {
  const al = data.alumni;
  const s = data.school;
  const wa = waLink("Olá! Vi os relatos de ex-alunos no site e quero saber sobre as próximas turmas.", s.whatsapp);
  const tilts = ["-0.7deg", "0.55deg", "-0.45deg", "0.6deg", "-0.5deg", "0.45deg"];
  return `<section class="block alumni" id="depoimentos" aria-labelledby="alumni-title">
    <div class="wrap">
      <div class="section-head">
        <div>
          <p class="eyebrow" data-reveal>${e(al.eyebrow)}</p>
          <h2 id="alumni-title" data-split data-reveal>${split(al.title)} <em>${e(al.titleAccent)}</em></h2>
          <p class="lead" data-reveal style="--d:.15s">${e(al.lead)}</p>
        </div>
        <a class="link-arrow" href="${root}cursos/index.html">Ver os ${data.courses.length} cursos${arrow}</a>
      </div>
      <div class="alumni-grid">${al.items
        .map(
          (item, i) => `
        <article class="alumni-print${item.featured ? " is-featured" : ""}" data-reveal style="--d:${(i % 3) * 80}ms;--tilt:${tilts[i % tilts.length]}">
          <div class="print-head">
            <span class="print-avatar av-${i % 6}" aria-hidden="true">${e(authorInitial(item.author))}</span>
            <div class="print-who">
              <strong>${e(item.author)}</strong>
              <span>${e(item.context)}</span>
            </div>
            ${YT_BADGE}
          </div>
          ${item.featured ? '<div class="print-pin">Comentário em destaque · Unidade Centro</div>' : ""}
          <blockquote class="print-body">
            <p>${highlightQuote(item.quote, item.highlight)}</p>
          </blockquote>
          <div class="print-foot">
            <span class="alumni-outcome">${THUMB_ICON}<span>${e(item.outcome)}</span></span>
            <a class="alumni-source" href="${e(item.url)}" target="_blank" rel="noopener" aria-label="Ver comentário original de ${e(item.author)} no YouTube">Ver original${arrow}</a>
          </div>
        </article>`
        )
        .join("")}
      </div>
      <div class="alumni-foot" data-reveal>
        <p class="alumni-note">${icon("info")}<span>${e(al.note)}</span></p>
        <a class="btn btn-wa btn-sm" href="${e(wa)}" target="_blank" rel="noopener">${icon("wa")}Quero saber da próxima turma</a>
      </div>
    </div>
  </section>`;
}

function insta(data, root) {
  const s = data.school;
  const instaData = data.instagramSection;
  return `<section class="block insta">
    <div class="wrap">
      <div data-reveal>
        <h2>${e(instaData.title)}</h2>
        <a class="link-arrow" href="${e(s.instagram.url)}" target="_blank" rel="noopener">${icon("ig")}${e(s.instagram.handle)}</a>
      </div>
      <div class="row">${instaData.items.map((item, i) => `
        <a class="tile" data-reveal style="--d:${i * 110}ms" href="${e(item.url)}" target="_blank" rel="noopener">
          <img loading="lazy" src="${root}${e(item.image)}" alt="${e(item.alt)}">
          <b>${e(item.caption)}</b><small>${e(item.author)}</small>
        </a>`).join("")}</div>
    </div>
  </section>`;
}

function contact(data, root) {
  const s = data.school;
  const areas = areaMap(data);
  const genericWa = waLink("Olá! Vim pelo site.", s.whatsapp);
  return `<section class="block contact" id="contato" style="background:#fff;border-top:1px solid var(--line)">
    <div class="wrap">
      <div class="section-head">
        <div><h2 data-split data-reveal>${split("Unidade Centro")}</h2><p class="lead" data-reveal style="--d:.08s">Dúvidas sobre horários, valores ou a próxima turma? A equipe atende pelo WhatsApp.</p></div>
      </div>
      <div class="cols">
        <div>
          <div class="noscript no-js-note">O formulário precisa de JavaScript. Contato direto por <a href="${e(waLink("Olá! Vim pelo site.", s.whatsapp))}" target="_blank" rel="noopener">WhatsApp ${e(s.whatsappDisplay)}</a>${s.phones?.length ? ` · <a href="${e(s.phones[0].href)}">${e(s.phones[0].label)}</a>` : ""} · <a href="mailto:${e(s.email)}">${e(s.email)}</a>.</div>
          <form class="form" id="contact-form" novalidate data-reveal>
            <h3>Mensagem para a escola</h3>
            <p class="help">Você pode revisar a mensagem no WhatsApp antes de enviar.</p>
            <div class="field"><label for="f-nome">Seu nome</label><input id="f-nome" name="nome" autocomplete="name" aria-required="true" aria-describedby="e-nome"><div class="err" id="e-nome" role="alert">Falta o seu nome.</div></div>
            <div class="field"><label for="f-curso">Curso de interesse</label>
              <select id="f-curso" name="curso" aria-required="true" aria-describedby="e-curso"><option value="">Curso de interesse</option><option>Ainda não sei</option>${data.areas
                .map((area) => {
                  const options = data.courses
                    .filter((c) => c.areas[0] === area.id)
                    .map((c) => `<option>${e(c.name)}</option>`)
                    .join("");
                  return options
                    ? `<optgroup label="${e(area.label)}">${options}</optgroup>`
                    : "";
                })
                .join("")}</select>
              <div class="err" id="e-curso" role="alert">Falta o curso de interesse. A opção “Ainda não sei” também vale.</div></div>
            <div class="field"><label for="f-msg">Mensagem <small>(opcional)</small></label><textarea id="f-msg" name="mensagem" placeholder="Ex.: quero saber quando começa a próxima turma…"></textarea></div>
            <button class="btn btn-wa" type="submit">${icon("wa")}Abrir WhatsApp</button>
            <div class="sent" id="sent" role="status" aria-live="polite"><b>Sua mensagem está pronta.</b>O envio é feito no WhatsApp.  <a id="sent-link" target="_blank" rel="noopener" href="${e(genericWa)}">Abrir em outra aba</a><pre id="sent-text"></pre></div>
          </form>
        </div>
        <div class="info" data-reveal style="--d:.08s">
          <dl>
            <div class="hours-box"><dt>${icon("clock")}Horário de funcionamento</dt><dd class="hours num">${s.hours
              .map((h) => `<span>${e(h.days)}</span><span>${e(h.time)}</span>`)
              .join("")}</dd>${s.hoursNote ? `<p class="hours-closed-note">${e(s.hoursNote)}</p>` : ""}</div>
            <div><dt>${icon("pin")}Endereço</dt><dd>${e(s.address.line1)}<br>${e(s.address.line2)}<br><span style="color:var(--muted)">${e(s.address.reference)}</span><br><a class="link-arrow" href="${e(s.mapsUrl)}" target="_blank" rel="noopener">Como chegar${arrow}</a></dd></div>
            ${
              s.phones?.length
                ? `<div><dt>${icon("phone")}Telefones</dt><dd class="num">${s.phones
                    .map((p) => `<a href="${e(p.href)}">${e(p.label)}</a>`)
                    .join(" · ")}<br>WhatsApp <a href="${e(genericWa)}" target="_blank" rel="noopener">${e(s.whatsappDisplay)}</a></dd></div>`
                : `<div><dt>${icon("wa")}WhatsApp</dt><dd class="num"><a href="${e(genericWa)}" target="_blank" rel="noopener">${e(s.whatsappDisplay)}</a></dd></div>`
            }
            <div><dt>${icon("mail")}E-mail</dt><dd><a href="mailto:${e(s.email)}">${e(s.email)}</a></dd></div>
          </dl>
          <div class="map"><iframe title="Mapa: ${e(s.address.line1)}, ${e(s.address.line2)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${e(s.mapsEmbedUrl)}"></iframe></div>
        </div>
      </div>
      <div class="units" data-reveal>
        <h3>Outras unidades</h3>
        <div class="list">
          ${s.otherUnits
            .map(
              (u) =>
                `<article><b>${e(u.title)}</b>${e(u.body)}<br>${e(u.contact)}</article>`
            )
            .join("\n          ")}
          <article><b>Todas as unidades</b>Portal da rede Teruya <a class="link-arrow" href="${e(s.portalUrl)}" target="_blank" rel="noopener">escolateruya.com.br${arrow}</a></article>
        </div>
      </div>
    </div>
  </section>`;
}

function renderHome(data, ctx) {
  const root = "";
  const body = `${hero(data, root)}
  <nav class="proof" aria-label="História e reconhecimento da Teruya">
    <div class="wrap">${data.proof.map(([highlight, label, target], i) =>
      `<a href="#${e(target)}" data-reveal style="--d:${i * 65}ms"><b>${e(highlight)}</b><span>${e(label)}${target === "sobre" ? "" : arrow}</span></a>`
    ).join("")}</div>
  </nav>
  <section class="block" id="cursos">
    <div class="wrap">
      <div class="section-head">
        <div><h2 data-split data-reveal>${split("O que você quer")} <em>aprender?</em></h2><p class="lead" data-reveal style="--d:.08s">Formação inicial, especializações e opções VIP. Todos os cursos oferecem diploma ou certificado.</p></div>
        <a class="link-arrow" href="${root}cursos/index.html">Ver todos os ${data.courses.length} cursos${arrow}</a>
      </div>
      ${storiesStrip(data, root)}
      <div class="grid featured">${data.featuredSlugs
        .map((slug, i) => card(data.courses.find((c) => c.slug === slug), i, root, data, true))
        .join("")}</div>
      <p class="swipe-hint" aria-hidden="true">Deslize para o lado para ver mais cursos <span aria-hidden="true">→</span></p>
    </div>
  </section>
  ${about(data, root)}
  ${alumni(data, root)}
  ${insta(data, root)}
  ${contact(data, root)}`;

  const title = `${data.school.name} · ${data.school.unit} — Cursos de cabeleireiro e beleza em São Paulo`;
  return layout({
    data,
    root,
    homeHref: "index.html",
    active: "",
    title,
    description: data.school.description,
    canonical: `${ctx.baseAbs}/`,
    ogImage: `${ctx.baseAbs}/${data.defaultOgImage}`,
    body,
    page: "home",
    jsonLd: [
      organizationLd(data, ctx.baseAbs),
      {
        "@type": "WebSite",
        "@id": `${ctx.baseAbs}/#site`,
        url: `${ctx.baseAbs}/`,
        name: `${data.school.name} — ${data.school.unit}`,
        inLanguage: "pt-BR",
        publisher: { "@id": `${ctx.baseAbs}/#escola` },
      },
    ],
  });
}

function renderCatalog(data, ctx) {
  const root = "../";
  const areas = areaMap(data);
  const counts = { todos: data.courses.length };
  for (const area of data.areas) {
    counts[area.id] = data.courses.filter((c) => c.areas.includes(area.id)).length;
  }
  const chips = [
    { id: "todos", label: "Todos" },
    ...data.areas.map((a) => ({ id: a.id, label: a.label })),
  ]
    .map(
      (chip) =>
        `<button class="chip" type="button" data-area="${chip.id}" aria-pressed="${chip.id === "todos"}">${e(chip.label)}<span class="count num">${counts[chip.id]}</span></button>`
    )
    .join("");

  const body = `<section class="block" style="padding-top:64px">
    <div class="wrap">
      <div class="crumbs"><a href="${root}index.html">Início</a> / Cursos</div>
      <h1 style="font-size:clamp(40px,5vw,64px)" data-split data-reveal>${split("Cursos")}</h1>
      <p class="lead" style="margin-bottom:36px;--d:.06s" data-reveal>${data.courses.length} cursos de cabelo, barbearia, química, unhas, sobrancelhas, cílios, maquiagem e depilação. Toque num curso para ver planos, horários e valores.</p>
      <label class="search"><span class="sr">Buscar curso</span>${icon("search")}<input id="q" type="search" placeholder="Buscar curso (ex.: barba, unhas, química)" aria-label="Buscar curso"></label>
      <div id="filters" class="filters" role="group" aria-label="Filtrar por área">${chips}</div>
      <div class="view-bar" role="group" aria-label="Modo de visualização">
        <button class="view-btn" type="button" data-view="grid" aria-pressed="true">${icon("grid")}Lista</button>
        <button class="view-btn" type="button" data-view="reels" aria-pressed="false">${icon("reels")}Modo Reels</button>
      </div>
      <div class="reels-hud" id="reels-hud" hidden>
        <button class="reels-exit" type="button" id="reels-exit">← Voltar à lista</button>
        <span class="reels-pos num" id="reels-pos">1 / ${data.courses.length}</span>
      </div>
      <div class="grid" id="results">${data.courses
        .map((c, i) => card(c, i, root, data))
        .join("")}</div>
      <div class="empty" id="empty" hidden>
        <h3 id="empty-title">Nenhum curso encontrado</h3>
        <p id="empty-text">Tente outra palavra ou veja todos os cursos. Se preferir, pergunte direto para a escola.</p>
        <div class="ctas"><button class="btn btn-outline" type="button" id="clear">Limpar busca</button><a class="btn btn-wa" id="ask-wa" href="${e(waLink("Olá! Procurei no site um curso e não encontrei. Vocês têm?", data.school.whatsapp))}" target="_blank" rel="noopener">${icon("wa")}Perguntar no WhatsApp</a></div>
      </div>
    </div>
  </section>`;

  const title = `Cursos · ${data.school.name} ${data.school.unit}`;
  const description = `Conheça os ${data.courses.length} cursos da ${data.school.name} ${data.school.unit}: cabelo, barbearia, química, unhas, sobrancelhas, cílios, maquiagem e depilação, com planos e valores.`;
  return layout({
    data,
    root,
    homeHref: `${root}index.html`,
    active: "cursos",
    title,
    description,
    canonical: `${ctx.baseAbs}/cursos/`,
    ogImage: `${ctx.baseAbs}/${data.defaultOgImage}`,
    body,
    page: "catalog",
    jsonLd: [
      organizationLd(data, ctx.baseAbs),
      {
        "@type": "CollectionPage",
        name: title,
        description,
        url: `${ctx.baseAbs}/cursos/`,
        inLanguage: "pt-BR",
        isPartOf: { "@id": `${ctx.baseAbs}/#site` },
      },
      breadcrumbLd([
        { name: "Início", url: `${ctx.baseAbs}/` },
        { name: "Cursos", url: `${ctx.baseAbs}/cursos/` },
      ]),
    ],
  });
}

function renderCourse(data, course, ctx) {
  const root = "../../";
  const areas = areaMap(data);
  const area = course.areas[0];
  const areaLabel = areas[area]?.label ?? area;
  const sameArea = data.courses
    .filter((other) => other.slug !== course.slug && other.areas.includes(area))
    .slice(0, 3);
  const related = sameArea.length
    ? sameArea
    : data.featuredSlugs
        .map((slug) => data.courses.find((c) => c.slug === slug))
        .filter((c) => c && c.slug !== course.slug)
        .slice(0, 3);
  const relatedTitle = sameArea.length ? `Outros cursos de ${areaLabel}` : "Outros cursos";
  const courseWa = waLink(planMessage(course), data.school.whatsapp);
  const plansRows = course.plans
    .map((plan, i) => {
      const label = paymentLabel(plan);
      return `<tr data-reveal style="--d:${Math.min(i * 45, 225)}ms">
          <td class="dur" data-label="Duração">${plan.mode && plan.duration === plan.mode ? "" : e(plan.duration)}${plan.mode ? `<span class="mode ${plan.mode === "VIP" ? "vip" : "turma"}">${e(plan.mode)}</span>` : ""}</td>
          <td class="num" data-label="Carga horária">${plan.workloadHours ? `${plan.workloadHours} horas` : "Consulte"}</td>
          <td data-label="Dias e horário">${e(plan.schedule)}</td>
          <td class="val num" data-label="Valor"><b>${planValue(plan)}</b>${label ? `<small>${e(label)}</small>` : ""}${plan.promo ? `<span class="promo">${e(plan.promo)}</span>` : ""}</td>
          <td class="act"><a class="btn btn-outline btn-sm" href="${e(waLink(planMessage(course, plan), data.school.whatsapp))}" target="_blank" rel="noopener">Quero este plano</a></td>
        </tr>`;
    })
    .join("");

  const notice = `<p class="notice">${icon("info")}<span>${e(data.school.priceNotice)}${course.materialFromSchool ? " Material utilizado da escola." : ""}</span></p>`;
  const plansSection = course.plans.length
    ? `<div class="plans"><table>
        <caption class="sr">Planos e valores do curso ${e(course.name)}</caption>
        <thead><tr><th scope="col">Duração</th><th scope="col">Carga horária</th><th scope="col">Dias e horário</th><th scope="col">Valor</th><th scope="col"><span class="sr">Ação</span></th></tr></thead>
        <tbody>${plansRows}</tbody>
      </table></div>
      ${notice}`
    : `<div class="consult"><div><strong>Valores sob consulta</strong><p>A equipe informa os horários e valores da próxima turma pelo WhatsApp.</p></div><a class="btn btn-wa" href="${e(courseWa)}" target="_blank" rel="noopener">${icon("wa")}Consultar valores</a></div>
      ${notice}`;

  const optionsSection = course.options?.length
    ? `<div class="options" role="note" aria-label="Escolha um curso por matrícula">
        <div class="options-head">
          <b>Atenção: escolha 1 curso por matrícula (um ou outro)</b>
          <p>Os valores abaixo valem para <strong>um curso por vez</strong> — não incluem as opções juntas.</p>
        </div>
        <ul class="options-list">${course.options
          .map(
            (o, i) =>
              `${i > 0 ? '<li class="or-sep" aria-hidden="true">OU</li>' : ""}<li class="opt-item">${e(o)}</li>`
          )
          .join("")}</ul>${
            course.slug === "mega-hair-ou-trancas-afro"
              ? `<p class="options-pack">Quer fazer os dois juntos? <a class="link-arrow" href="${root}cursos/pacote-mega-hair-e-trancas-afro/index.html">Ver Pacote Mega Hair + Tranças Afro${arrow}</a></p>`
              : ""
          }
      </div>`
    : "";

  const materialCallout = course.materialHighlight
    ? `<div class="material-callout" role="note">
        ${icon("info")}
        <div>
          <strong>${e(course.materialHighlight)}</strong>
          <span>Você não precisa comprar material à parte para começar as aulas.</span>
        </div>
      </div>`
    : course.materialFromSchool
      ? `<div class="material-callout" role="note">
          ${icon("info")}
          <div>
            <strong>Material utilizado da escola</strong>
            <span>O material usado nas aulas práticas deste curso é fornecido pela escola.</span>
          </div>
        </div>`
      : "";

  const materialsSection = course.materials?.length
    ? `<div class="materials-box" id="materiais">
        <div class="materials-head">
          <span class="materials-eyebrow">${icon("info")}Materiais necessários do aluno</span>
          <h3>Lista de materiais do aluno</h3>
          <p>Estes materiais são de responsabilidade do aluno e necessários para acompanhar o curso.</p>
        </div>
        <ul>${course.materials
          .map((m) => `<li${/obrigat[oó]ri/i.test(m) ? ' class="is-mandatory"' : ""}>${e(m)}</li>`)
          .join("")}</ul>
      </div>`
    : "";

  const subjectsSection = course.subjects?.length
    ? `<div class="subjects">
        <div><h2 style="font-size:clamp(28px,3.4vw,40px)" data-split data-reveal>${split("O que você vai aprender")}</h2><p class="lead">Disciplinas teóricas e práticas.</p></div>
        <div><ul>${course.subjects.map((s) => `<li>${e(s)}</li>`).join("")}</ul></div>
      </div>`
    : "";

  const relatedSection = related.length
    ? `<div class="related"><h2 data-split data-reveal>${split(relatedTitle)}</h2><div class="grid">${related
        .map((other, i) => card(other, i, root, data))
        .join("")}</div></div>`
    : "";

  const min = minInstallment(course);
  const body = `<section class="course-hero">
    <div class="wrap">
      <div class="crumbs"><a href="${root}index.html">Início</a> / <a href="${root}cursos/index.html">Cursos</a> / <a href="${root}cursos/index.html?area=${e(area)}#filters">${e(areaLabel)}</a></div>
      <div class="cols">
        <div>
          <h1 data-split>${split(course.name, 0, Boolean(course.options?.length))}</h1>
          <p class="summary">${e(course.summary)}</p>
          <div class="tags">${
            min !== null
              ? `<span class="tag tag-price num">Parcelas a partir de R$ ${brl(min)}</span>`
              : ""
          }${course.options?.length ? '<span class="tag tag-choice">Escolha 1 curso (um ou outro)</span>' : ""}${
            course.materialHighlight
              ? '<span class="tag tag-red">Não é necessário comprar material · ganha kit</span>'
              : course.materialFromSchool
                ? '<span class="tag tag-red">Material utilizado da escola</span>'
                : course.materials?.length
                  ? '<a class="tag tag-red" href="#materiais">Materiais necessários do aluno ↓</a>'
                  : ""
          }${course.areas
            .map((a) => `<span class="tag">${e(areas[a]?.label ?? a)}</span>`)
            .join("")}${
            course.plans.length
              ? `<span class="tag num">${course.plans.length} ${course.plans.length > 1 ? "planos" : "plano"}</span>`
              : ""
          }<span class="tag">Diploma ou certificado</span></div>
          <div class="ctas">
            <a class="btn btn-wa" href="${e(courseWa)}" target="_blank" rel="noopener">${icon("wa")}Quero esse curso</a>
            <a class="btn btn-outline" href="#planos">Ver planos e valores</a>
            <button class="btn btn-outline btn-share" type="button" data-share-title="${e(course.name)} · Escola Teruya" data-share-text="${e(min !== null ? `${course.name} na Escola Teruya (parcelas a partir de R$ ${brl(min)}). Veja os planos:` : `${course.name} na Escola Teruya. Veja horários e valores:`)}" data-share-url="" aria-label="Compartilhar este curso">${icon("share")}Compartilhar</button>
          </div>
        </div>
        <div class="ph" style="view-transition-name:ph-${e(course.slug)}"><img src="${root}${e(course.photo)}" alt="${e(course.photoAlt)}" fetchpriority="high" decoding="async"></div>
      </div>
    </div>
  </section>
  <section class="block" id="planos" style="padding-top:64px">
    <div class="wrap">
      <h2 style="margin-bottom:28px" data-split data-reveal>${split("Planos e valores")}</h2>
      ${optionsSection}
      ${materialCallout}
      ${plansSection}
      ${materialsSection}
      ${subjectsSection}
      ${relatedSection}
    </div>
  </section>`;

  const url = `${ctx.baseAbs}/cursos/${course.slug}/`;
  const title = `${course.name} · ${data.school.name} Centro`;
  return layout({
    data,
    root,
    homeHref: `${root}index.html`,
    active: "cursos",
    title,
    description: course.summary,
    canonical: url,
    ogImage: `${ctx.baseAbs}/${course.photo}`,
    ogType: "article",
    body,
    page: "course",
    jsonLd: [
      organizationLd(data, ctx.baseAbs),
      {
        "@type": "Course",
        name: course.name,
        description: course.summary,
        url,
        image: `${ctx.baseAbs}/${course.photo}`,
        inLanguage: "pt-BR",
        provider: { "@id": `${ctx.baseAbs}/#escola` },
      },
      breadcrumbLd([
        { name: "Início", url: `${ctx.baseAbs}/` },
        { name: "Cursos", url: `${ctx.baseAbs}/cursos/` },
        { name: course.name, url },
      ]),
    ],
  });
}

function renderNotFound(data, ctx) {
  const root = ctx.basePath;
  const body = `<section class="block">
    <div class="wrap">
      <div class="crumbs"><a href="${root}">Início</a> / Página não encontrada</div>
      <div class="empty" style="margin-top:24px">
        <h1 style="font-size:clamp(36px,5vw,56px);margin-bottom:10px">Página não encontrada</h1>
        <p>O endereço que você abriu não corresponde a nenhuma página do site. Ele pode ter mudado de nome.</p>
        <div class="ctas"><a class="btn btn-outline" href="${root}">Ir para a página inicial</a><a class="btn btn-wa" href="${root}cursos/index.html">Ver todos os cursos</a></div>
      </div>
    </div>
  </section>`;
  return layout({
    data,
    root,
    homeHref: `${root}index.html`,
    title: `Página não encontrada · ${data.school.name} Centro`,
    description: "O endereço que você abriu não corresponde a nenhuma página do site da Escola Teruya Unidade Centro.",
    canonical: null,
    ogImage: `${ctx.baseAbs}/${data.defaultOgImage}`,
    body,
    page: "404",
    noindex: true,
    jsonLd: [organizationLd(data, ctx.baseAbs)],
  });
}

export function renderSite(data, ctx) {
  const pages = [];
  pages.push({ path: "index.html", html: renderHome(data, ctx) });
  pages.push({ path: "cursos/index.html", html: renderCatalog(data, ctx) });
  for (const course of data.courses) {
    pages.push({
      path: `cursos/${course.slug}/index.html`,
      html: renderCourse(data, course, ctx),
    });
  }
  pages.push({ path: "404.html", html: renderNotFound(data, ctx) });
  return pages;
}

export function renderSitemap(data, ctx) {
  const urls = [
    `${ctx.baseAbs}/`,
    `${ctx.baseAbs}/cursos/`,
    ...data.courses.map((c) => `${ctx.baseAbs}/cursos/${c.slug}/`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${e(url)}</loc></url>`).join("\n")}
</urlset>
`;
}

export function renderRobots(ctx) {
  return `User-agent: *\nAllow: /\nSitemap: ${ctx.baseAbs}/sitemap.xml\n`;
}

export { normalizeText };
