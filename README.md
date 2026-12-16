# Escola Teruya — Unidade Centro

Site estático do site da Escola Teruya, Unidade Centro (Av. Rio Branco, 99 — Campos Elíseos, São Paulo). Feito para o GitHub Pages, sem Wix, sem backend e sem cookies/analytics.

- **Endereço oficial:** `https://escola-teruya.github.io` (ou `https://escola-teruya.github.io/escola-teruya` se o repositório se chamar `escola-teruya`).
- **Publicação proibida no perfil pessoal:** o site nunca deve ser publicado em `rafaelt0.github.io`. O build e o workflow do GitHub Actions bloqueiam isso.
- **Fonte única de dados:** `data/site.json`.
- **Site gerado:** `dist/` (criado pelo build, não versionado).

## Rodar localmente

Requer Node.js 20 ou mais novo. Não há dependências para instalar.

```bash
npm run dev
```

O comando gera `dist/` e serve em `http://localhost:47820/`. Para abrir no celular conectado ao mesmo Wi‑Fi, use `http://<IP-do-computador>:47820/` (o servidor escuta em `0.0.0.0`). Para usar outra porta: `PORT=8080 npm run dev`.

Outros comandos:

```bash
npm run build   # gera dist/ com SITE_URL=https://escola-teruya.github.io
npm test            # build + testes de estrutura, HTML, links, imagens, SEO e trava de domínio
npm run test:conteudo  # conferência histórica do folheto inicial (25 cursos e preços de 2026)
```

Para testar um subcaminho de projeto:

```bash
SITE_URL="https://escola-teruya.github.io/escola-teruya" npm run build
```

## Como atualizar o site

Todo o conteúdo fica em **`data/site.json`**. Edite o arquivo, rode `npm test` para conferir e envie para o GitHub; o workflow `.github/workflows/deploy.yml` gera e publica o site sozinho.

### Preços e planos de um curso

Em `data/site.json`, procure o curso em `courses` pelo `slug`. Cada plano em `plans` tem:

```json
{
  "duration": "3 meses",
  "workloadHours": 420,
  "schedule": "Seg. a sex., 09h–17h",
  "installments": 3,
  "price": 850,
  "paymentType": "mensal"
}
```

- `workloadHours`: use `null` quando o folheto não informar carga horária (aparece “Consulte”).
- `installments`: número de parcelas. Se for `1`, o site mostra o valor à vista.
- `paymentType`: `"cartão"` (mostra “no cartão”), `"mensal"` (“mensalidade”) ou `"à vista"`.
- `mode`: opcional (`"Turma"` ou `"VIP"`), aparece como etiqueta ao lado da duração.
- `promo`: opcional, texto da promoção exibido junto ao valor.
- Curso sem preço no folheto: deixe `"plans": []` e o site mostra “Consulte valores” com botão de WhatsApp.

O folheto impresso é a fonte oficial dos valores. A transcrição usada na montagem inicial não é versionada no repositório. Quando a escola mudar preços ou cursos, atualize o JSON e rode `npm test`; os testes padrão não fixam preços nem a lista de cursos, então o deploy automático continua funcionando só com a edição de `data/site.json`. O comando opcional `npm run test:conteudo` confere o retrato do folheto inicial de 2026 e serve como referência histórica.

### Adicionar ou trocar curso

1. Copie um bloco de curso em `courses` e ajuste `slug` (só letras minúsculas, números e hífen), `name`, `areas`, `summary`, `photo`, `photoAlt`, `plans`, `subjects`, `materials` e `options`.
2. `areas` aceita: `cabelo`, `barbearia`, `quimica`, `unhas`, `olhar`, `maquiagem`, `depilacao` (mais de uma separada por vírgula).
3. Se o curso for destaque na página inicial, coloque o slug em `featuredSlugs`.
4. Rode `npm test`.

### Textos, contato e horários

- Dados da escola (WhatsApp, e-mail, endereço, horários, redes, portal, aviso de preços): objeto `school`.
- O objeto `story` reúne história, galeria, premiação (`award`) e reportagem (`video`). A imagem com `award: true` aparece na seção do prêmio. O campo `award.original` aponta para o arquivo de acervo sem tratamento.
- Textos da abertura e fotos do carrossel: `hero`; prova de tradição: `proof`; Instagram: `instagramSection`.
- Outras unidades: `school.otherUnits`.
- Na página inicial do celular, o WhatsApp fica na navegação superior. Nas demais páginas, a barra fixa exibe o botão de WhatsApp (e opcionalmente um botão Ligar caso `school.phones` tenha telefones cadastrados).

### Fotos e logo

- Logo: `assets/teruya-logo.png` (versão horizontal com fundo transparente).
- Fotos dos cursos e abertura: `assets/img/cursos/`.
- Fotos da história (prêmio e salão) e capa do vídeo: `assets/img/escola/`.
- Fotos da seção Instagram: `assets/img/insta/`.
- Imagem de compartilhamento (1200×630): `assets/img/og-escola-teruya.jpg`.

Para trocar uma foto, substitua o arquivo mantendo o mesmo nome ou atualize o caminho no JSON. Prefira JPEG de até ~1400 px de largura (hero) e ~900 px (cartões). O crédito e a origem de cada imagem devem ser atualizados em `CREDITS.md`.

Nas imagens ilustrativas, enquadre de perto a técnica, as mãos ou as ferramentas. Para mostrar as instalações, use fotos reais da escola.

A seção “A Teruya no Instagram” usa publicações reais com crédito e link para o original. Cada item de `instagramSection.items` tem `image`, `alt`, `caption`, `author` e `url`. Os recortes ilustrativos `nb-*.jpg` ficam reservados às categorias de cursos.

## Publicação no GitHub Pages

O deploy é feito por GitHub Actions (`.github/workflows/deploy.yml`) e só roda na organização **`Escola-Teruya`**.

1. Crie a organização gratuita `Escola-Teruya` em <https://github.com/account/organizations/new?plan=free>.
2. Crie o repositório `Escola-Teruya/escola-teruya.github.io` (ou `Escola-Teruya/escola-teruya` para subcaminho).
3. Envie o código para a branch `main`.
4. Em **Settings → Pages**, escolha **GitHub Actions** como fonte.
5. Faça push na `main` ou rode o workflow manualmente. O `SITE_URL` é calculado pelo nome do repositório: `https://escola-teruya.github.io` para o repositório `escola-teruya.github.io` e `https://escola-teruya.github.io/<repositório>` nos demais casos, então funciona tanto na raiz quanto em subcaminho.

O workflow executa os testes antes do build final e recusa qualquer repositório cujo dono não seja `Escola-Teruya`.

## Estrutura

```text
data/site.json              conteúdo editável (cursos, preços, textos, contato)
assets/                     logo, favicons, CSS, JS e imagens locais
scripts/build.mjs           gerador estático (Node puro, sem dependências)
scripts/lib/                validação do JSON, templates HTML e utilitários
scripts/serve.mjs           servidor local de dist/
tests/                      testes de dados e do site gerado
.github/workflows/deploy.yml
```

O site gerado tem: página inicial, catálogo em `/cursos/`, uma página própria em `/cursos/<slug>/` para cada curso, `404.html`, `sitemap.xml`, `robots.txt` e metadados Open Graph/Twitter + JSON-LD em todas as páginas.
