// Conferência histórica do folheto inicial (23 cursos e preços de 2026).
// Rode com `npm run test:conteudo`; não faz parte do deploy automático para
// que o mantenedor possa atualizar preços/cursos apenas em data/site.json.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT_URL = "https://escola-teruya.github.io";
execFileSync(process.execPath, ["scripts/build.mjs"], {
  env: { ...process.env, SITE_URL: ROOT_URL },
  stdio: "pipe",
});

const data = JSON.parse(fs.readFileSync("data/site.json", "utf8"));
const bySlug = Object.fromEntries(data.courses.map((c) => [c.slug, c]));
const read = (file) => fs.readFileSync(path.resolve("dist", file), "utf8");

let passed = 0;
const check = (name, fn) => {
  try {
    fn();
    passed++;
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`FALHOU - ${name}`);
    console.error(error.message);
    process.exitCode = 1;
  }
};

check("23 cursos oficiais do folheto, sem duplicatas", () => {
  assert.equal(data.courses.length, 23);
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
    "alongamento-de-cilios",
    "lash-lifting",
    "maquiagem",
    "depilacao-feminina",
  ];
  assert.deepEqual(data.courses.map((c) => c.slug).sort(), expectedSlugs.sort());
});

check("Aperfeiçoamento Manicure e Pedicure não é duplicado", () => {
  assert.equal(bySlug["reciclagem-manicure-e-pedicure"].summary.includes("Aperfeiçoamento"), true);
});

check("Reciclagem de Corte e Escova / Química ou Escovista em página única", () => {
  const course = bySlug["reciclagem-corte-escova-quimica-escovista"];
  assert.deepEqual(course.options, [
    "Reciclagem de Corte e Escova",
    "Química ou Escovista (iniciante ou reciclagem)",
  ]);
  assert.equal(course.plans.length, 5);
  assert.equal(course.plans[0].price, 275);
});

check("Iniciante Corte e Escova ou Química inclui 3 meses, 108h, 4x R$ 315,00", () => {
  const course = bySlug["iniciante-corte-e-escova-ou-quimica"];
  const plan = course.plans.find(
    (p) => p.duration === "3 meses" && p.workloadHours === 108 && p.installments === 4 && p.price === 315
  );
  assert.ok(plan);
  assert.equal(plan.paymentType, "cartão");
  assert.equal(plan.schedule, "3x por semana, 09h–12h ou 14h–17h");
});

check("VIP de Penteados/Avançado com 3 aulas das 9h30–16h30 e promoção de Penteados", () => {
  for (const slug of ["penteados", "penteados-avancado"]) {
    const vip = bySlug[slug].plans.find((p) => p.mode === "VIP");
    assert.ok(vip);
    assert.equal(vip.duration, "3 aulas");
    assert.equal(vip.schedule, "9h30–16h30");
    assert.equal(vip.workloadHours, null);
    assert.equal(vip.price, 334);
  }
  const turma = bySlug.penteados.plans.find((p) => p.mode === "Turma");
  assert.equal(turma.workloadHours, 33);
  assert.equal(turma.schedule, "10h–16h30");
  assert.equal(turma.price, 234);
  assert.match(turma.promo, /10% de desconto/);
  assert.match(turma.promo, /R\$ 631,00/);
  assert.equal(turma.installments, 3);
});

check("cursos sem preço no folheto têm lista de planos vazia", () => {
  assert.equal(bySlug["lash-lifting"].plans.length, 0);
});

check("preços e condições principais batem com o folheto", () => {
  const has = (slug, duration, workloadHours, installments, price, paymentType) =>
    assert.ok(
      bySlug[slug].plans.some(
        (p) =>
          p.duration === duration &&
          p.workloadHours === workloadHours &&
          p.installments === installments &&
          p.price === price &&
          p.paymentType === paymentType
      ),
      `plano divergente em ${slug}: ${duration}/${workloadHours}h/${installments}x/${price}`
    );
  has("cabeleireiro-feminino", "3 meses", 420, 3, 850, "mensal");
  has("cabeleireiro-feminino-e-barbeiro", "5 meses", 500, 5, 550, "mensal");
  has("barbeiro", "1 mês e 15 dias", 180, 3, 400, "cartão");
  has("barbeiro", "4 meses", 96, 4, 263, "mensal");
  has("manicure-e-pedicure", "5 meses", 180, 5, 160, "mensal");
  has("reciclagem-em-barbearia", "8 aulas", 48, 2, 260, "cartão");
  has("quimica-avancada", "4 aulas", 24, 3, 434, "cartão");
  has("curso-de-cachos", "1 aula", 6, 1, 120, "à vista");
  has("esmaltacao-em-gel", "1 aula", 7, 3, 200, "cartão");
  has("maquiagem", "VIP", 24, 4, 325, "cartão");
  has("depilacao-feminina", "4 aulas", 24, 2, 250, "cartão");
  has("alongamento-de-unhas", "8 aulas", 32, 5, 300, "cartão");
});

check("história, contato e unidades seguem o combinado", () => {
  const story = data.story.paragraphs.join(" ");
  assert.match(story, /1965/);
  assert.match(story, /45 mil/);
  assert.equal(data.story.award.year, 2015);
  assert.match(story, /São Paulo e em Santo André/);
  assert.doesNotMatch(story, /cinco unidades/i);
  const allText = JSON.stringify(data);
  assert.doesNotMatch(allText, /taxa zero de matrícula/i);
  assert.match(story, /José Teruya/);
  assert.match(story, /primeiro curso para cabeleireiro feminino e masculino/);
  assert.match(story, /autorização em nível técnico pelo Ministério da Educação/i);
  assert.match(story, /diploma reconhecido também pela Secretaria de Educação do Estado de São Paulo/i);
  assert.equal(data.school.whatsapp, "5511932806262");
  assert.equal(data.school.email, "escolateruya.centro@gmail.com");
  assert.ok(!data.school.hours.some((h) => /s[aá]bado/i.test(h.days)));
  assert.ok(data.school.hours.some((h) => h.days === "Segunda a sexta" && h.time === "09h–17h"));
  assert.equal(data.school.hoursNote, "Não abre aos sábados");
  assert.match(data.school.address.reference, /metrô República/);
  assert.equal(data.school.otherUnits.length, 2);
  assert.equal(data.school.copyright, "© 2026 Escola Teruya · Unidade Centro");
});

check("galeria tem as legendas corrigidas", () => {
  assert.equal(data.story.gallery.length, 4);
  const captions = data.story.gallery.map((g) => g.caption);
  assert.equal(
    captions[1],
    "Entrega do prêmio à Escola Teruya, em 2015."
  );
  assert.doesNotMatch(captions[1], /Paris/);
  assert.equal(captions[0], "O fundador José Teruya anota orientações durante uma aula prática.");
  assert.equal(captions[2], "Demonstração de corte em modelo durante uma aula.");
  assert.equal(captions[3], "Finalização de penteado em modelo durante uma demonstração.");
});

check("páginas geradas refletem as regras do folheto", () => {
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
  assert.ok(!/Turma<span class="mode turma">Turma<\/span>/.test(penteado));
  assert.ok(!/VIP<span class="mode vip">VIP<\/span>/.test(penteado));

  const compartilhado = read("cursos/reciclagem-corte-escova-quimica-escovista/index.html");
  assert.ok(compartilhado.includes("Reciclagem de Corte e Escova"));
  assert.ok(compartilhado.includes("Química ou Escovista (iniciante ou reciclagem)"));
  assert.equal((compartilhado.match(/<tr data-reveal/g) || []).length, 5);

  const cachos = read("cursos/curso-de-cachos/index.html");
  assert.ok(cachos.includes("R$ 120,00"));
  assert.ok(cachos.includes("à vista"));

  for (const slug of ["lash-lifting"]) {
    const html = read(`cursos/${slug}/index.html`);
    assert.ok(html.includes("Valores sob consulta"));
    assert.ok(html.includes("Consultar valores"));
    assert.ok(!html.includes('class="plans"'));
    assert.ok(!html.includes("<table"));
  }
});

if (process.exitCode) {
  console.error("Conferência do folheto inicial falhou.");
  process.exit(1);
}
console.log(`${passed} conferências do folheto inicial passaram.`);
