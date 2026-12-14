import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const data = JSON.parse(fs.readFileSync("data/site.json", "utf8"));
const bySlug = Object.fromEntries(data.courses.map((c) => [c.slug, c]));

test("catálogo tem os 25 cursos oficiais do folheto, sem duplicatas", () => {
  assert.equal(data.courses.length, 25);
  assert.equal(new Set(data.courses.map((c) => c.slug)).size, 25);
  const expectedSlugs = [
    "cabeleireiro-feminino",
    "cabeleireiro-feminino-e-barbeiro",
    "barbeiro",
    "reciclagem-em-barbearia",
    "iniciante-corte-e-escova-ou-quimica",
    "reciclagem-corte-escova-quimica-escovista",
    "quimica-avancada",
    "especializacao-em-mechas",
    "estrutura-do-corte",
    "penteados",
    "penteados-avancado",
    "curso-de-cachos",
    "mega-hair-ou-trancas-afro",
    "pacote-mega-hair-e-trancas-afro",
    "manicure-e-pedicure",
    "reciclagem-manicure-e-pedicure",
    "alongamento-de-unhas",
    "esmaltacao-em-gel",
    "design-de-sobrancelhas",
    "microblading",
    "alongamento-de-cilios",
    "lash-lifting",
    "maquiagem",
    "auto-maquiagem",
    "depilacao-feminina",
  ];
  assert.deepEqual(data.courses.map((c) => c.slug).sort(), expectedSlugs.sort());
});

test("cursos fora do folheto não existem e Aperfeiçoamento não é duplicado", () => {
  const names = data.courses.map((c) => c.name.toLowerCase()).join(" | ");
  assert.doesNotMatch(names, /alongamento afro/);
  assert.doesNotMatch(names, /micropigmenta/);
  assert.doesNotMatch(names, /aperfeiçoamento manicure/);
  assert.equal(bySlug["reciclagem-manicure-e-pedicure"].summary.includes("Aperfeiçoamento"), true);
});

test("Reciclagem de Corte e Escova / Química ou Escovista fica em uma página com as opções e a tabela comum", () => {
  const course = bySlug["reciclagem-corte-escova-quimica-escovista"];
  assert.deepEqual(course.options, [
    "Reciclagem de Corte e Escova",
    "Química ou Escovista (iniciante ou reciclagem)",
  ]);
  assert.equal(course.plans.length, 5);
  assert.match(course.plans[0].duration, /2 meses/);
  assert.equal(course.plans[0].price, 275);
});

test("Iniciante Corte e Escova ou Química inclui o plano de 3 meses, 108h, 4x R$ 315,00", () => {
  const course = bySlug["iniciante-corte-e-escova-ou-quimica"];
  const plan = course.plans.find(
    (p) =>
      p.duration === "3 meses" &&
      p.workloadHours === 108 &&
      p.installments === 4 &&
      p.price === 315
  );
  assert.ok(plan, "plano de 4x R$ 315,00 ausente");
  assert.equal(plan.paymentType, "cartão");
  assert.equal(plan.schedule, "3x por semana, 09h–12h ou 14h–17h");
});

test("VIP de Penteados e Penteados Avançado não informa carga horária e promoção de Penteados é mantida", () => {
  for (const slug of ["penteados", "penteados-avancado"]) {
    const vip = bySlug[slug].plans.find((p) => p.mode === "VIP");
    assert.ok(vip);
    assert.equal(vip.workloadHours, null);
    assert.equal(vip.price, 334);
  }
  const turma = bySlug["penteados"].plans.find((p) => p.mode === "Turma");
  assert.equal(turma.workloadHours, 33);
  assert.equal(turma.price, 234);
  assert.match(turma.promo, /10% de desconto/);
  assert.match(turma.promo, /R\$ 631,00/);
  assert.equal(turma.installments, 3);
});

test("cursos sem preço no folheto têm lista de planos vazia", () => {
  assert.equal(bySlug["lash-lifting"].plans.length, 0);
  assert.equal(bySlug["auto-maquiagem"].plans.length, 0);
});

test("preços e condições principais batem com o folheto", () => {
  const check = (slug, duration, workloadHours, installments, price, paymentType) => {
    const plan = bySlug[slug].plans.find(
      (p) =>
        p.duration === duration &&
        p.workloadHours === workloadHours &&
        p.installments === installments &&
        p.price === price &&
        p.paymentType === paymentType
    );
    assert.ok(plan, `plano divergente em ${slug}: ${duration}/${workloadHours}h/${installments}x/${price}`);
  };
  check("cabeleireiro-feminino", "3 meses", 420, 3, 850, "mensal");
  check("cabeleireiro-feminino-e-barbeiro", "5 meses", 500, 5, 550, "mensal");
  check("barbeiro", "1 mês e 15 dias", 180, 3, 400, "cartão");
  check("barbeiro", "4 meses", 96, 4, 263, "mensal");
  check("manicure-e-pedicure", "5 meses", 180, 5, 160, "mensal");
  check("reciclagem-em-barbearia", "8 aulas", 48, 2, 260, "cartão");
  check("quimica-avancada", "4 aulas", 24, 3, 434, "cartão");
  check("curso-de-cachos", "1 aula", 6, 1, 120, "à vista");
  check("esmaltacao-em-gel", "1 aula", 7, 3, 200, "cartão");
  check("microblading", "2 aulas", 6, 4, 350, "cartão");
  check("maquiagem", "VIP", 24, 4, 325, "cartão");
  check("depilacao-feminina", "4 aulas", 24, 2, 250, "cartão");
  check("alongamento-de-unhas", "8 aulas", 32, 5, 300, "cartão");
});

test("história, contato e unidades seguem o combinado", () => {
  const story = data.story.paragraphs.join(" ");
  assert.match(story, /1965/);
  assert.match(story, /45 mil/);
  assert.match(story, /2015/);
  assert.match(story, /São Paulo e em Santo André/);
  assert.doesNotMatch(story, /cinco unidades/i);
  const allText = JSON.stringify(data);
  assert.doesNotMatch(allText, /taxa zero de matrícula/i);
  assert.doesNotMatch(allText, /autorização em nível técnico/i);
  assert.doesNotMatch(allText, /Secretaria de Educação/i);
  assert.equal(data.school.whatsapp, "5511932806262");
  assert.equal(data.school.email, "escolateruya.centro@gmail.com");
  assert.ok(data.school.hours.some((h) => h.days === "Sábado" && h.time === "09h–13h"));
  assert.ok(data.school.hours.some((h) => h.days === "Seg. a sex." && h.time === "09h–17h"));
  assert.match(data.school.address.reference, /metrô República/);
  assert.equal(data.school.otherUnits.length, 2);
  assert.equal(data.school.copyright, "© 2026 Escola Teruya · Unidade Centro");
});

test("galeria tem as três legendas corrigidas", () => {
  assert.equal(data.story.gallery.length, 3);
  const captions = data.story.gallery.map((g) => g.caption);
  assert.equal(
    captions[0],
    "Entrega do prêmio Best Continental Academy, da Intercoiffure Mondial, em 2015."
  );
  assert.doesNotMatch(captions[0], /Paris/);
  assert.equal(captions[1], "Aula prática no salão da escola, com alunos atendendo modelos.");
  assert.equal(captions[2], "Salão de aulas práticas da escola.");
});

test("todas as imagens são locais e existem no repositório", () => {
  const images = [
    data.defaultOgImage,
    "assets/teruya-logo.png",
    ...data.hero.slides.map((s) => s.image),
    ...data.story.gallery.map((g) => g.image),
    data.story.video.poster,
    ...data.instagramSection.items.map((i) => i.image),
    ...data.courses.map((c) => c.photo),
  ];
  for (const image of images) {
    assert.match(image, /^assets\//, `imagem não local: ${image}`);
    assert.doesNotMatch(image, /wixstatic|pexels|cdninstagram/i);
    assert.ok(fs.existsSync(image), `arquivo ausente: ${image}`);
  }
});
