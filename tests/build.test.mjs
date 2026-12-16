import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT_URL = "https://escola-teruya.github.io";
const dist = path.resolve("dist");
const data = JSON.parse(fs.readFileSync("data/site.json", "utf8"));
const firstSlug = data.courses[0].slug;

execFileSync(process.execPath, ["scripts/build.mjs"], {
  env: { ...process.env, SITE_URL: ROOT_URL },
  stdio: "pipe",
});

const read = (file) => fs.readFileSync(path.join(dist, file), "utf8");
const pages = () => {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) out.push(full);
    }
  };
  walk(dist);
  return out;
};

test("build gera todas as páginas e arquivos de publicação", () => {
  assert.ok(fs.existsSync(path.join(dist, "index.html")));
  assert.ok(fs.existsSync(path.join(dist, "404.html")));
  assert.ok(fs.existsSync(path.join(dist, "sitemap.xml")));
  assert.ok(fs.existsSync(path.join(dist, "robots.txt")));
  assert.ok(fs.existsSync(path.join(dist, ".nojekyll")));
  assert.ok(fs.existsSync(path.join(dist, "cursos/index.html")));
  for (const course of data.courses) {
    assert.ok(
      fs.existsSync(path.join(dist, "cursos", course.slug, "index.html")),
      `página ausente: ${course.slug}`
    );
  }
  const sitemap = read("sitemap.xml");
  assert.equal((sitemap.match(/<loc>/g) || []).length, data.courses.length + 2);
  assert.ok(sitemap.includes(`${ROOT_URL}/cursos/${firstSlug}/`));
  assert.match(read("robots.txt"), /Sitemap: https:\/\/escola-teruya\.github\.io\/sitemap\.xml/);
});

test("home tem a ordem das seções, marca, contato e formulário completos", () => {
  const s = data.school;
  const html = read("index.html");
  const order = [
    'class="hero',
    'class="proof"',
    'id="cursos"',
    'class="block about"',
    'id="premio"',
    'id="reportagem"',
    'id="depoimentos"',
    'class="block insta"',
    'id="contato"',
  ];
  const positions = order.map((token) => html.indexOf(token));
  assert.ok(positions.every((pos) => pos >= 0), `seção ausente: ${positions}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);

  assert.ok(html.includes('src="assets/teruya-logo.png"'));
  assert.ok(html.includes(s.copyright));
  assert.ok(html.includes("Valores sujeitos a alteração. Confirmação pelo WhatsApp."));
  assert.ok(html.includes(s.address.line1));
  assert.ok(html.includes(s.address.line2));
  for (const hour of s.hours) assert.ok(html.includes(hour.time));
  if (s.hoursNote) assert.ok(html.includes(s.hoursNote));
  assert.ok(html.includes(s.whatsappDisplay));
  assert.ok(html.includes(s.email));
  assert.ok(html.includes(`https://wa.me/${s.whatsapp}?text=`));
  if (s.phones?.length) {
    assert.ok(html.includes(`href="${s.phones[0].href}"`));
  } else {
    assert.ok(!html.includes('href="tel:'));
  }
  assert.ok(html.includes("maps.google.com/maps"));
  for (const unit of s.otherUnits) assert.ok(html.includes(unit.title));
  assert.ok(html.includes("escolateruya.com.br"));
  for (const [highlight, label, target] of data.proof) {
    assert.ok(html.includes(`href="#${target}"`) && html.includes(`id="${target}"`));
    assert.ok(html.includes(highlight));
    assert.ok(html.includes(label));
  }
  for (const item of data.story.gallery) assert.ok(html.includes(item.caption));
  assert.ok(!html.includes("Paris, em 2015"));
  assert.ok(html.includes('id="contact-form"'));
  assert.ok(html.includes('id="f-nome"') && html.includes('id="f-curso"') && html.includes('id="f-msg"'));
  assert.ok(html.includes("Ainda não sei"));
  const select = html.slice(
    html.indexOf('<select id="f-curso"'),
    html.indexOf("</select>", html.indexOf('<select id="f-curso"'))
  );
  assert.equal((select.match(/<option/g) || []).length, data.courses.length + 2);
  for (const course of data.courses) assert.ok(select.includes(course.name));
  assert.ok(html.includes("no-js-note"));
  assert.ok(html.includes('<html lang="pt-BR" class="no-js">'));
  assert.ok(html.includes("window.__siteFail"));
  assert.ok(html.includes('id="f-nome" name="nome" autocomplete="name" aria-required="true" aria-describedby="e-nome"'));
  assert.ok(html.includes('id="f-curso" name="curso" aria-required="true" aria-describedby="e-curso"'));
  assert.ok(!html.includes('id="f-nome" name="nome" autocomplete="name" required'));
  assert.ok(html.includes('id="e-nome" role="alert"'));
  assert.ok(html.includes('id="e-curso" role="alert"'));
  assert.ok(html.includes('onerror="window.__siteFail'));
  assert.ok(!/<optgroup label="[^"]*"><\/optgroup>/.test(html));
  assert.ok(
    html.includes(
      `<a data-video="${data.story.video.youtubeId}" href="https://www.youtube.com/watch?v=${data.story.video.youtubeId}" target="_blank" rel="noopener">`
    )
  );
  assert.ok(html.includes('class="mobile-wa"'));
  assert.ok(html.includes("Pausar a troca de fotos"));
  assert.ok(!html.includes('Cabelo</span><span class="bar"'));
});

test("catálogo lista todos os cursos com filtros por área e busca", () => {
  const html = read("cursos/index.html");
  assert.equal((html.match(/class="card"/g) || []).length, data.courses.length);
  assert.ok(html.includes("Todos"));
  for (const area of data.areas) assert.ok(html.includes(area.label), `filtro ausente: ${area.label}`);
  assert.ok(html.includes('id="q"'));
  assert.ok(html.includes('id="empty"'));
  assert.ok(html.includes("Limpar busca"));
  assert.ok(html.includes("Perguntar no WhatsApp"));
  assert.ok(html.includes(`href="../cursos/${firstSlug}/index.html"`));
  assert.ok(html.includes('href="../cursos/index.html"'));
  assert.ok(html.includes(`data-area="${data.areas[0].id}"`));
  assert.ok(!/data-search="[^"]*[áéíóúãõç]/i.test(html), "busca deve ser normalizada sem acentos");
});

test("páginas de curso têm SEO, JSON-LD, planos e botões de WhatsApp corretos", () => {
  for (const course of data.courses) {
    const html = read(`cursos/${course.slug}/index.html`);
    assert.ok(html.includes(`<title>${course.name} · Escola Teruya Centro</title>`));
    assert.ok(html.includes('property="og:title"'));
    assert.ok(html.includes(`property="og:image" content="${ROOT_URL}/${course.photo}"`));
    assert.ok(html.includes('name="twitter:card"'));
    assert.ok(html.includes(`<link rel="canonical" href="${ROOT_URL}/cursos/${course.slug}/">`));
    assert.ok(html.includes(`"@type":"Course"`));
    assert.ok(html.includes('"@type":"EducationalOrganization"'));
    assert.ok(html.includes('"@type":"BreadcrumbList"'));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    const types = ld["@graph"].map((x) => x["@type"]);
    assert.ok(types.includes("Course"));
    assert.ok(html.includes(course.name));
    assert.ok(html.includes(course.summary));
    const planLinks = (html.match(/href="https:\/\/wa\.me\/\d+\?text=/g) || []).length;
    assert.ok(planLinks >= 1, `sem link de WhatsApp em ${course.slug}`);
    if (course.plans.length) {
      assert.equal((html.match(/<tr data-reveal/g) || []).length, course.plans.length);
      assert.ok(html.includes("Quero este plano"));
      assert.ok(html.includes(data.school.priceNotice));
    } else {
      assert.ok(html.includes("Valores sob consulta"));
      assert.ok(html.includes("Consultar valores"));
      assert.ok(html.includes(data.school.priceNotice));
      assert.ok(!html.includes('class="plans"'));
      assert.ok(!html.includes("<table"));
    }
    if (data.courses.length > 1) assert.ok(html.includes('class="related"'), `sem relacionados em ${course.slug}`);
  }
});

test("imagens abaixo da dobra são lazy, alvos de toque e contraste dos chips estão garantidos", () => {
  const home = read("index.html");
  assert.ok(/<a class="logo" href="index\.html"[^>]*><img loading="lazy"/.test(home));
  assert.ok(/id="g-main"><img loading="lazy"/.test(home));
  assert.equal((home.match(/aria-label="Foto \d+: [^"]*"><img loading="lazy"/g) || []).length, data.story.gallery.filter((item) => !item.award).length);
  const css = read("assets/css/site.css");
  assert.ok(css.includes(".chip .count{opacity:1;color:var(--muted)"));
  assert.ok(css.includes(".btn-sm{padding:11px 18px;font-size:15px;min-height:44px}"));
  assert.ok(css.includes("min-height:44px;border-radius:999px"));
  const hero = home.slice(home.indexOf('<section class="hero'), home.indexOf('</section>'));
  assert.ok(hero.includes(`href="cursos/index.html">Ver os ${data.courses.length} cursos e valores`));
  assert.ok(hero.includes('href="#contato"'));
  assert.ok(css.includes(".hero .wrap{order:-1"));
  assert.ok(!css.includes(".hero::after"));
});

test("todas as imagens são locais, têm alt em pt-BR e lazy loading abaixo da dobra", () => {
  const htmlPages = pages();
  let imageCount = 0;
  for (const file of htmlPages) {
    const html = fs.readFileSync(file, "utf8");
    for (const match of html.matchAll(/<img\b[^>]*>/g)) {
      imageCount++;
      const tag = match[0];
      const alt = tag.match(/\balt="([^"]*)"/);
      assert.ok(alt && alt[1].trim().length > 0, `img sem alt em ${path.relative(dist, file)}: ${tag}`);
      const src = tag.match(/\bsrc="([^"]*)"/);
      assert.ok(src, `img sem src em ${path.relative(dist, file)}`);
      assert.doesNotMatch(src[1], /^(https?:)?\/\//, `img externa em ${path.relative(dist, file)}: ${src[1]}`);
      const cleanSrc = src[1].split(/[?#]/)[0];
      const resolved = cleanSrc.startsWith("/")
        ? path.join(dist, cleanSrc.replace(/^\//, ""))
        : path.resolve(path.dirname(file), cleanSrc);
      assert.ok(fs.existsSync(resolved), `imagem ausente: ${src[1]} em ${path.relative(dist, file)}`);
    }
  }
  assert.ok(imageCount > data.courses.length * 4);
  const home = read("index.html");
  const heroFirst = home.match(/<figure class="slide on"><img[^>]*>/)[0];
  assert.ok(!heroFirst.includes('loading="lazy"'));
  assert.ok(home.includes('loading="lazy"'));
});

test("todos os links e recursos internos resolvem no dist", () => {
  const s = data.school;
  const externalAllowed = [
    `https://wa.me/${s.whatsapp}`,
    s.instagram.url,
    ...data.instagramSection.items.map(item => item.url),
    s.facebookUrl,
    s.portalUrl,
    "https://www.google.com/maps/",
    "https://maps.google.com/maps",
    "https://fonts.googleapis.com",
    "https://fonts.gstatic.com",
    "https://www.youtube.com/watch?v=",
    "mailto:",
    "tel:",
    "#",
  ];
  for (const file of pages()) {
    const html = fs
      .readFileSync(file, "utf8")
      .replace(/<link rel="canonical"[^>]*>/g, "");
    const relFile = path.relative(dist, file);
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const value = match[1];
      if (value.startsWith("#") || value.startsWith("data:")) continue;
      if (value.startsWith("http") || value.startsWith("mailto:") || value.startsWith("tel:")) {
        assert.ok(
          externalAllowed.some((prefix) => value.startsWith(prefix)),
          `URL externa não permitida em ${relFile}: ${value}`
        );
        continue;
      }
      if (value.startsWith("/")) {
        assert.equal(relFile, "404.html", `caminho absoluto inesperado em ${relFile}: ${value}`);
        const cleanAbs = value.split(/[?#]/)[0].replace(/^\//, "");
        const target = path.join(dist, cleanAbs);
        assert.ok(
          fs.existsSync(target) || fs.existsSync(path.join(target, "index.html")),
          `recurso do 404 ausente: ${value}`
        );
        continue;
      }
      const clean = value.split(/[?#]/)[0];
      if (!clean) continue;
      const target = path.resolve(path.dirname(file), clean);
      const exists =
        fs.existsSync(target) &&
        (fs.statSync(target).isFile() || fs.existsSync(path.join(target, "index.html")));
      assert.ok(exists, `link quebrado em ${relFile}: ${value}`);
      assert.ok(
        !/\/$/.test(clean) || clean === "." || clean === ".." || clean.endsWith("/index.html"),
        `link de diretório em ${relFile}: ${value}`
      );
    }
  }
});

test("404.html tem links para Início e Cursos e funciona em raiz/subcaminho", () => {
  const html = read("404.html");
  assert.ok(html.includes("Página não encontrada"));
  assert.ok(html.includes('href="/"'));
  assert.ok(html.includes('href="/cursos/index.html"'));
  assert.ok(html.includes('name="robots" content="noindex"'));
});

test("site não contém proibições, rastreadores, protótipo ou conteúdo fora do escopo", () => {
  const forbidden =
    /wixstatic|NEOROSTO|browbarinc_template|info@mysite\.com|rafaelt0|PROTÓTIPO|protótipo|Alongamento Afro|Micropigmentação|Microblading|Auto[- ]?Maquiagem|tem turma aos s[aá]bados|09h–13h|Saturday|taxa zero de matrícula|google-analytics|googletagmanager|gtag\(|facebook\.net|hotjar|clarity\.ms/i;
  for (const file of pages()) {
    const html = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(html, forbidden, `conteúdo proibido em ${path.relative(dist, file)}`);
    assert.doesNotMatch(html, /images\.pexels\.com|i\.ytimg\.com|scontent.*cdninstagram/i);
    assert.ok(!html.includes("proto-tag"));
  }
  const js = read("assets/js/site.js");
  assert.doesNotMatch(js, /document\.cookie|localStorage\.setItem|google-analytics|gtag\(/);
  assert.ok(!/protótipo/i.test(js));
  assert.ok(js.includes('classList.add("js")'));
  assert.ok(js.includes("tokens.every"));
  assert.ok(js.includes("/(?:^|\\/)cursos\\/([^/]+)\\/(?:index\\.html)?$/"));
});

test("build rejeita hosts fora de escola-teruya.github.io e aceita subcaminho", () => {
  for (const url of [
    "https://rafaelt0.github.io/escola-teruya",
    "https://example.org/escola-teruya",
    "https://escola-teruya.example.org",
    "http://localhost:8080",
  ]) {
    const bad = spawnSync(process.execPath, ["scripts/build.mjs"], {
      env: { ...process.env, SITE_URL: url },
      encoding: "utf8",
    });
    assert.notEqual(bad.status, 0, `deveria rejeitar ${url}`);
  }

  const subpath = "https://escola-teruya.github.io/escola-teruya";
  try {
    execFileSync(process.execPath, ["scripts/build.mjs"], {
      env: { ...process.env, SITE_URL: subpath },
      stdio: "pipe",
    });
    const home = read("index.html");
    assert.ok(home.includes(`<link rel="canonical" href="${subpath}/">`));
    assert.ok(home.includes(`content="${subpath}/${data.defaultOgImage}"`));
    assert.ok(home.includes('href="cursos/index.html"'));
    assert.ok(home.includes(`href="cursos/${firstSlug}/index.html"`));
    assert.ok(read("cursos/index.html").includes('href="../assets/css/site.css"'));
    const nf = read("404.html");
    assert.ok(nf.includes("/escola-teruya/assets/css/site.css"));
    assert.ok(nf.includes('href="/escola-teruya/cursos/index.html"'));
    assert.ok(read("sitemap.xml").includes(`${subpath}/cursos/${firstSlug}/`));
  } finally {
    execFileSync(process.execPath, ["scripts/build.mjs"], {
      env: { ...process.env, SITE_URL: ROOT_URL },
      stdio: "pipe",
    });
  }
});

test("HTML é semântico, em pt-BR e tem metadados completos", () => {
  for (const file of pages()) {
    const html = fs.readFileSync(file, "utf8");
    assert.match(html, /<html lang="pt-BR"/);
    assert.ok(html.includes('<header class="site-header"'));
    assert.ok(html.includes('<main id="main">'));
    assert.ok(html.includes("<footer>"));
    assert.ok(html.includes('name="description"'));
    assert.ok(html.includes('property="og:title"'));
    assert.ok(html.includes('property="og:description"'));
    assert.ok(html.includes('name="twitter:card"'));
    assert.ok(html.includes("application/ld+json"));
    assert.ok(html.includes('class="skip"'));
  }
});

test("compartilhamento inclui redes sociais (WhatsApp, Facebook, Instagram, TikTok, X, E-mail)", () => {
  const js = read("assets/js/site.js");
  for (const net of ["whatsapp", "facebook", "instagram", "tiktok", "x", "email", "copy", "native"]) {
    assert.ok(js.includes(`data-share-net="${net}"`), `rede ausente no share: ${net}`);
  }
  const home = read("index.html");
  for (const sym of ["i-wa", "i-fb", "i-ig", "i-tiktok", "i-x", "i-mail", "i-link", "i-close", "i-more"]) {
    assert.ok(home.includes(`id="${sym}"`), `ícone ausente no sprite: ${sym}`);
  }
});

test("home associa preço e horário ao mesmo plano e dá crédito às publicações", () => {
  const home = read("index.html");
  assert.doesNotMatch(home, /class="ticker"|class="actionbar"|data-reel-deck|view=reels/);
  const featured = home.split('class="grid featured">')[1].split("</section>")[0];
  assert.match(featured, /10 meses · 280h · 1x por semana, 09h–17h/);
  assert.match(featured, /10 mensalidades de R\$ 230,00/);
  assert.match(featured, /3x R\$ 234,00 no cartão/);
  assert.ok(featured.includes("Ver os 5 planos"));
  assert.equal(data.instagramSection.items.length, 2);
  for (const item of data.instagramSection.items) {
    assert.match(item.url, /^https:\/\/www\.instagram\.com\/[\w.]+\/(p|reel)\/[\w-]+\/$/);
    assert.ok(home.includes(`href="${item.url}"`));
    assert.ok(home.includes(item.author));
    assert.ok(!item.image.includes("/nb-"));
  }
});

test("premiação e reportagem aparecem fora da galeria e têm acesso direto", () => {
  const home = read("index.html");
  const award = home.split('id="premio"')[1].split("</section>")[0];
  const news = home.split('id="reportagem"')[1].split("</section>")[0];
  assert.ok(award.includes(data.story.gallery.find(photo => photo.award).image));
  assert.ok(award.includes(`href="${data.story.award.original}"`));
  assert.ok(award.includes("Intercoiffure Mondial"));
  assert.ok(news.includes("Jornal da Gazeta"));
  assert.ok(news.includes("24 de novembro de 2017"));
  assert.ok(news.includes("3min48s"));
  assert.equal(news.split(`href="https://www.youtube.com/watch?v=${data.story.video.youtubeId}"`).length, 3);
});

test("seção de ex-alunos exibe relatos reais com autoria e link para o comentário original", () => {
  const home = read("index.html");
  const section = home.split('id="depoimentos"')[1].split("</section>")[0];
  assert.ok(data.alumni.items.length >= 3);
  assert.ok(section.includes(data.alumni.eyebrow));
  assert.ok(section.includes(data.alumni.note));
  for (const item of data.alumni.items) {
    assert.match(item.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]+&lc=[\w.-]+$/);
    assert.ok(section.includes(item.author), `autor ausente: ${item.author}`);
    assert.ok(section.includes(item.outcome), `destaque ausente: ${item.outcome}`);
    assert.ok(section.includes(`href="${item.url.replace(/&/g, "&amp;")}"`), `link ausente: ${item.url}`);
  }
});

test("cursos 'ou' deixam claro um curso por matrícula e materiais aparecem em destaque vermelho", () => {
  for (const slug of [
    "iniciante-corte-e-escova-ou-quimica",
    "reciclagem-corte-escova-quimica-escovista",
    "mega-hair-ou-trancas-afro",
  ]) {
    const html = read(`cursos/${slug}/index.html`);
    assert.ok(html.includes("Escolha 1 curso (um ou outro)"), `tag ausente em ${slug}`);
    assert.ok(html.includes('class="or-sep"'), `separador OU ausente em ${slug}`);
    assert.ok(html.includes('class="or-word"'), `destaque ou ausente em ${slug}`);
  }
  for (const slug of [
    "alongamento-de-unhas",
    "esmaltacao-em-gel",
    "design-de-sobrancelhas",
    "maquiagem",
  ]) {
    const html = read(`cursos/${slug}/index.html`);
    assert.ok(html.includes('class="material-callout"'), `callout vermelho ausente em ${slug}`);
    assert.ok(html.includes("Material utilizado da escola"), `aviso de material ausente em ${slug}`);
  }
  const cilios = read("cursos/alongamento-de-cilios/index.html");
  assert.ok(cilios.includes('class="material-callout"'));
  assert.ok(cilios.includes("Não é necessário comprar material"));
  const barbeiro = read("cursos/barbeiro/index.html");
  assert.ok(barbeiro.includes('class="materials-box" id="materiais"'));
  assert.ok(barbeiro.includes('class="tag tag-red" href="#materiais"'));
});
