import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { validateSiteData } from "../scripts/lib/schema.mjs";

const data = JSON.parse(fs.readFileSync("data/site.json", "utf8"));

test("data/site.json segue o esquema e tem cursos únicos com imagens locais existentes", () => {
  assert.equal(validateSiteData(data, process.cwd()), true);
  assert.ok(data.courses.length > 0);
  assert.equal(new Set(data.courses.map((c) => c.slug)).size, data.courses.length);
});

test("cursos fora do escopo do site não podem ser adicionados", () => {
  const names = data.courses.map((c) => c.name.toLowerCase()).join(" | ");
  assert.doesNotMatch(names, /alongamento afro/);
  assert.doesNotMatch(names, /micropigmenta/);
  assert.doesNotMatch(names, /aperfeiçoamento manicure/);
  assert.doesNotMatch(names, /microblading/);
  assert.doesNotMatch(names, /auto[- ]?maquiagem/);
  assert.ok(!data.school.hours.some((h) => /s[aá]bado/i.test(h.days)));
});

test("todas as imagens de produção são locais e existem no repositório", () => {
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
