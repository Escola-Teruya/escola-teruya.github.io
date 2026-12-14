import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT_URL = "https://escolateruya.github.io";
const dist = path.resolve("dist");
const data = JSON.parse(fs.readFileSync("data/site.json", "utf8"));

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
  assert.equal((sitemap.match(/<loc>/g) || []).length, 27);
  assert.ok(sitemap.includes(`${ROOT_URL}/cursos/barbeiro/`));
  assert.match(read("robots.txt"), /Sitemap: https:\/\/escolateruya\.github\.io\/sitemap\.xml/);
});

test("home tem a ordem das seções, marca, contato e formulário completos", () => {
  const html = read("index.html");
  const order = [
    'class="hero',
    'class="proof"',
    'id="cursos"',
    'class="ticker"',
    'class="block about"',
    'class="block insta"',
    'id="contato"',
  ];
  const positions = order.map((token) => html.indexOf(token));
  assert.ok(positions.every((pos) => pos >= 0), `seção ausente: ${positions}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);

  assert.ok(html.includes("assets/teruya-logo.png"));
  assert.ok(html.includes("© 2026 Escola Teruya · Unidade Centro"));
  assert.ok(html.includes("Valores sujeitos a alteração. Confirme pelo WhatsApp."));
  assert.ok(html.includes("Av. Rio Branco, 99, Campos Elíseos"));
  assert.ok(html.includes("Sábado") && html.includes("09h–13h"));
  assert.ok(html.includes("(11) 93280-6262"));
  assert.ok(html.includes("escolateruya.centro@gmail.com"));
  assert.ok(html.includes("https://wa.me/5511932806262?text="));
  assert.ok(html.includes('href="tel:+551133333308"'));
  assert.ok(html.includes('href="tel:+551132298418"'));
  assert.ok(html.includes("maps.google.com/maps"));
  assert.ok(html.includes("Penha") && html.includes("Santo André"));
  assert.ok(html.includes("escolateruya.com.br"));
  assert.ok(html.includes("1965") && html.includes("45 mil") && html.includes("Prêmio 2015"));
  assert.ok(html.includes("Foto da galeria") === false);
  assert.ok(html.includes("Entrega do prêmio Best Continental Academy"));
  assert.ok(html.includes("Aula prática no salão da escola, com alunos atendendo modelos."));
  assert.ok(html.includes("Salão de aulas práticas da escola."));
  assert.ok(!html.includes("Paris, em 2015"));
  assert.ok(html.includes('id="contact-form"'));
  assert.ok(html.includes('id="f-nome"') && html.includes('id="f-curso"') && html.includes('id="f-msg"'));
  assert.ok(html.includes("Ainda não sei"));
  const select = html.slice(html.indexOf('<select id="f-curso"'), html.indexOf("</select>", html.indexOf('<select id="f-curso"')));
  assert.equal((select.match(/<option/g) || []).length, 27);
  assert.ok(select.includes("Barbeiro"));
  assert.ok(html.includes("no-js-note"));
  assert.ok(html.includes('<html lang="pt-BR" class="no-js">'));
  assert.ok(html.includes("window.__siteFail"));
  assert.ok(html.includes('id="f-nome" name="nome" autocomplete="name" aria-required="true" aria-describedby="e-nome"'));
  assert.ok(html.includes('id="f-curso" name="curso" aria-required="true" aria-describedby="e-curso"'));
  assert.ok(!html.includes('id="f-nome" name="nome" autocomplete="name" required'));
  assert.ok(html.includes('onerror="window.__siteFail'));
  assert.ok(html.includes('id="e-nome" role="alert"'));
  assert.ok(html.includes('id="e-curso" role="alert"'));
  assert.ok(!/<optgroup label="[^"]*"><\/optgroup>/.test(html));
  assert.ok(html.includes('<a data-video="8JRL2qGIKdQ" href="https://www.youtube.com/watch?v=8JRL2qGIKdQ" target="_blank" rel="noopener">'));
  assert.ok(html.includes('class="actionbar"'));
  assert.ok(html.includes("Pausar a troca de fotos"));
  assert.ok(!html.includes("Cabelo</span><span class=\"bar\""));
});

test("catálogo lista os 25 cursos com filtros por área e busca", () => {
  const html = read("cursos/index.html");
  assert.equal((html.match(/class="card"/g) || []).length, 25);
  for (const label of [
    "Todos",
    "Cabelo",
    "Barbearia",
    "Química",
    "Unhas",
    "Sobrancelhas e cílios",
    "Maquiagem",
    "Depilação",
  ]) {
    assert.ok(html.includes(label), `filtro ausente: ${label}`);
  }
  assert.ok(html.includes('id="q"'));
  assert.ok(html.includes('id="empty"'));
  assert.ok(html.includes("Limpar busca"));
  assert.ok(html.includes("Perguntar no WhatsApp"));
  assert.ok(html.includes('barbearia'));
  assert.ok(html.includes("quimica"));
  assert.ok(html.includes('data-area="quimica"'));
  assert.ok(html.includes("reciclagem de corte e escova"));
  assert.ok(html.includes('href="../cursos/barbeiro/index.html"'));
  assert.ok(html.includes('href="../cursos/index.html"'));
  assert.ok(!/data-search="[^"]*[áéíóúãõç]/i.test(html), "busca deve ser normalizada sem acentos");
});

test("páginas de curso têm SEO, JSON-LD, planos e botões de WhatsApp corretos", () => {
  for (const course of data.courses) {
    const html = read(`cursos/${course.slug}/index.html`);
    assert.ok(html.includes(`<title>${course.name} · Escola Teruya Centro</title>`));
    assert.ok(html.includes('property="og:title"'));
    assert.ok(html.includes('property="og:image" content="https://escolateruya.github.io/assets/img/cursos/'));
    assert.ok(html.includes('name="twitter:card"'));
    assert.ok(html.includes(`<link rel="canonical" href="https://escolateruya.github.io/cursos/${course.slug}/">`));
    assert.ok(html.includes(`https://escolateruya.github.io/cursos/${course.slug}/`));
    assert.ok(html.includes('"@type":"Course"'));
    assert.ok(html.includes('"@type":"EducationalOrganization"'));
    assert.ok(html.includes('"@type":"BreadcrumbList"'));
    const ld = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]
    );
    const types = ld["@graph"].map((x) => x["@type"]);
    assert.ok(types.includes("Course"));
    assert.ok(html.includes(course.name));
    assert.ok(html.includes(course.summary));
    const planLinks = (html.match(/href="https:\/\/wa\.me\/5511932806262\?text=/g) || []).length;
    assert.ok(planLinks >= 1, `sem link de WhatsApp em ${course.slug}`);
    if (course.plans.length) {
      assert.equal((html.match(/<tr data-reveal/g) || []).length, course.plans.length);
      assert.ok(html.includes("Quero este plano"));
      assert.ok(html.includes("Valores sujeitos a alteração. Confirme pelo WhatsApp antes de se matricular."));
    } else {
      assert.ok(html.includes("Consultar valores"));
      assert.ok(html.includes("Consulte valores") || html.includes("valores e horários deste curso"));
      assert.ok(html.includes("Valores sujeitos a alteração. Confirme pelo WhatsApp antes de se matricular."));
      assert.ok(!html.includes("Quero este plano"));
    }
  }
});

test("todas as 25 páginas de curso têm cursos relacionados e as imagens abaixo da dobra são lazy", () => {
  for (const course of data.courses) {
    const html = read(`cursos/${course.slug}/index.html`);
    assert.ok(html.includes('class="related"'), `sem relacionados em ${course.slug}`);
  }
  const depilacao = read("cursos/depilacao-feminina/index.html");
  assert.ok(depilacao.includes('class="related"'));
  assert.ok((depilacao.match(/class="card"/g) || []).length >= 3);
  const home = read("index.html");
  assert.ok(/<a class="logo" href="index\.html"[^>]*><img loading="lazy"/.test(home));
  assert.ok(/id="g-main"><img loading="lazy"/.test(home));
  assert.equal((home.match(/aria-label="Foto \d+: [^"]*"><img loading="lazy"/g) || []).length, 3);
  const css = read("assets/css/site.css");
  assert.ok(css.includes(".chip .count{opacity:1;color:var(--muted)"));
  assert.ok(css.includes(".btn-sm{padding:11px 18px;font-size:15px;min-height:44px}"));
  assert.ok(css.includes("@media (max-width:860px){"));
  assert.ok(css.includes("padding-bottom:calc(128px"));
  assert.ok(css.includes(".hero::after{background:linear-gradient(0deg,rgba(22,34,74,.94)"));
});

test("regras específicas do folheto aparecem nas páginas geradas", () => {
  const barbeiro = read("cursos/barbeiro/index.html");
  assert.ok(barbeiro.includes("1 mês e 15 dias"));
  assert.ok(barbeiro.includes("180 horas"));
  assert.ok(barbeiro.includes("3x R$ 400,00"));
  assert.ok(barbeiro.includes("no cartão"));
  assert.ok(barbeiro.includes("Lista de materiais do aluno"));
  assert.ok(barbeiro.includes("Psicologia do cabeleireiro"));

  const iniciante = read("cursos/iniciante-corte-e-escova-ou-quimica/index.html");
  assert.ok(iniciante.includes("4x R$ 315,00"));
  assert.ok(iniciante.includes("108 horas"));

  const penteado = read("cursos/penteados/index.html");
  assert.ok(penteado.includes("Promoção: 10% de desconto, R$ 631,00 à vista"));
  assert.ok(penteado.includes(">Consulte<"));

  const penteadoAvancado = read("cursos/penteados-avancado/index.html");
  assert.ok(penteadoAvancado.includes(">Consulte<"));

  const compartilhado = read("cursos/reciclagem-corte-escova-quimica-escovista/index.html");
  assert.ok(compartilhado.includes("Reciclagem de Corte e Escova"));
  assert.ok(compartilhado.includes("Química ou Escovista (iniciante ou reciclagem)"));
  assert.equal((compartilhado.match(/<tr data-reveal/g) || []).length, 5);

  const cachos = read("cursos/curso-de-cachos/index.html");
  assert.ok(cachos.includes("R$ 120,00"));
  assert.ok(cachos.includes("à vista"));

  assert.ok(!/Turma<span class="mode turma">Turma<\/span>/.test(penteado));
  assert.ok(!/VIP<span class="mode vip">VIP<\/span>/.test(penteado));
  const mechas = read("cursos/especializacao-em-mechas/index.html");
  assert.ok(mechas.includes('<span class="mode turma">Turma</span>'));
  assert.ok(!/Turma<span class="mode turma">Turma<\/span>/.test(mechas));
  const design = read("cursos/design-de-sobrancelhas/index.html");
  assert.ok(!/VIP<span class="mode vip">VIP<\/span>/.test(design));
  assert.ok(design.includes('<span class="mode vip">VIP</span>'))

  for (const slug of ["lash-lifting", "auto-maquiagem"]) {
    const html = read(`cursos/${slug}/index.html`);
    assert.ok(html.includes("Consulte valores"));
    assert.ok(html.includes("Consultar valores"));
    assert.ok(!html.includes('class="plans"'));
    assert.ok(!html.includes("<table"));
  }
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
  assert.ok(imageCount > 150, `esperado >150 imagens, encontrado ${imageCount}`);
  const home = read("index.html");
  const heroFirst = home.match(/<figure class="slide on"><img[^>]*>/)[0];
  assert.ok(!heroFirst.includes('loading="lazy"'));
  assert.ok(home.includes('loading="lazy"'));
});

test("todos os links e recursos internos resolvem no dist", () => {
  const externalAllowed = [
    "https://wa.me/5511932806262",
    "https://www.instagram.com/escolateruyacentro",
    "https://www.facebook.com/escolateruya/",
    "https://www.escolateruya.com.br",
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
    /wixstatic|NEOROSTO|browbarinc_template|info@mysite\.com|rafaelt0|PROTÓTIPO|protótipo|Alongamento Afro|Micropigmentação|taxa zero de matrícula|autorização em nível técnico|Secretaria de Educação|google-analytics|googletagmanager|gtag\(|facebook\.net|hotjar|clarity\.ms/i;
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
});

test("build rejeita SITE_URL com rafaelt0 ou fora da organização e aceita subcaminho", () => {
  const bad = spawnSync(process.execPath, ["scripts/build.mjs"], {
    env: { ...process.env, SITE_URL: "https://rafaelt0.github.io/escola-teruya" },
    encoding: "utf8",
  });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /rafaelt0/);

  const wrong = spawnSync(process.execPath, ["scripts/build.mjs"], {
    env: { ...process.env, SITE_URL: "https://example.org/escola-teruya" },
    encoding: "utf8",
  });
  assert.notEqual(wrong.status, 0);
  const wrongHost = spawnSync(process.execPath, ["scripts/build.mjs"], {
    env: { ...process.env, SITE_URL: "https://escolateruya.example.org" },
    encoding: "utf8",
  });
  assert.notEqual(wrongHost.status, 0);

  try {
    execFileSync(process.execPath, ["scripts/build.mjs"], {
      env: { ...process.env, SITE_URL: "https://escolateruya.github.io/escola-teruya" },
      stdio: "pipe",
    });
    const home = read("index.html");
    assert.ok(home.includes('href="cursos/index.html"'));
    assert.ok(home.includes('href="cursos/barbeiro/index.html"'));
    assert.ok(home.includes('<link rel="canonical" href="https://escolateruya.github.io/escola-teruya/">'));
    assert.ok(home.includes('content="https://escolateruya.github.io/escola-teruya/assets/img/og-escola-teruya.jpg"'));
    assert.ok(read("cursos/index.html").includes('href="../assets/css/site.css"'));
    const nf = read("404.html");
    assert.ok(nf.includes('/escola-teruya/assets/css/site.css'));
    assert.ok(nf.includes('href="/escola-teruya/cursos/index.html"'));
    assert.ok(read("sitemap.xml").includes("https://escolateruya.github.io/escola-teruya/cursos/"));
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
    assert.ok(html.includes("<main id=\"main\">"));
    assert.ok(html.includes("<footer>"));
    assert.ok(html.includes('name="description"'));
    assert.ok(html.includes('property="og:title"'));
    assert.ok(html.includes('property="og:description"'));
    assert.ok(html.includes('name="twitter:card"'));
    assert.ok(html.includes("application/ld+json"));
    assert.ok(html.includes('class="skip"'));
  }
});
