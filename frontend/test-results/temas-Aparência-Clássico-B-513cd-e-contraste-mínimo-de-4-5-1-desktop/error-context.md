# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: temas.spec.ts >> Aparência >> Clássico Blue: paleta exata e contraste mínimo de 4.5:1
- Location: e2e\temas.spec.ts:32:5

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByRole('radio')
Expected: 14
Received: 12
Timeout:  10000ms

Call log:
  - Expect "toHaveCount" getByRole('radio') with timeout 10000ms
  - waiting for getByRole('radio')
    2 × locator resolved to 0 elements
      - unexpected value "0"
    21 × locator resolved to 12 elements
       - unexpected value "12"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Pular para o conteúdo" [ref=e4] [cursor=pointer]:
    - /url: "#conteudo"
  - complementary [ref=e5]:
    - generic [ref=e6]:
      - generic [ref=e7]: InvestHub+
      - generic [ref=e8]: v1.12.2
      - button "Recolher menu" [expanded] [ref=e9] [cursor=pointer]
    - navigation [ref=e13]:
      - link "Resumo" [ref=e14] [cursor=pointer]:
        - /url: /
      - link "Portfólio" [ref=e19] [cursor=pointer]:
        - /url: /portfolio
      - link "Rentabilidade" [ref=e24] [cursor=pointer]:
        - /url: /dashboard
      - link "Conciliação" [ref=e29] [cursor=pointer]:
        - /url: /conciliacao
      - link "Proventos" [ref=e34] [cursor=pointer]:
        - /url: /proventos
      - link "Aluguel (BTC)" [ref=e39] [cursor=pointer]:
        - /url: /aluguel
      - link "Renda fixa" [ref=e44] [cursor=pointer]:
        - /url: /renda-fixa
      - link "Operações" [ref=e48] [cursor=pointer]:
        - /url: /operacoes
      - link "Caixa" [ref=e52] [cursor=pointer]:
        - /url: /caixa
      - link "Relatórios" [ref=e57] [cursor=pointer]:
        - /url: /relatorios
      - link "Alocação" [ref=e62] [cursor=pointer]:
        - /url: /alocacao
      - link "Metas" [ref=e66] [cursor=pointer]:
        - /url: /metas
      - link "Radar" [ref=e72] [cursor=pointer]:
        - /url: /radar
      - link "Cripto" [ref=e76] [cursor=pointer]:
        - /url: /cripto
      - link "Status do ativo" [ref=e80] [cursor=pointer]:
        - /url: /status
      - link "Imposto de Renda" [ref=e85] [cursor=pointer]:
        - /url: /ir
      - link "Novo valuation" [ref=e89] [cursor=pointer]:
        - /url: /novo-valuation
      - link "Meus valuations" [ref=e94] [cursor=pointer]:
        - /url: /meus-valuations
    - link "Configurações" [ref=e98] [cursor=pointer]:
      - /url: /configuracoes
  - generic [ref=e103]:
    - banner [ref=e104]:
      - group [ref=e105]:
        - generic "Exportar tabelas desta página" [ref=e106] [cursor=pointer]: Exportar
      - button "1 alerta(s) não lido(s)" [ref=e111] [cursor=pointer]:
        - generic [ref=e115]: "1"
      - button "Ativar tema escuro" [ref=e116] [cursor=pointer]
      - button "Todos os investidores ▾" [ref=e120] [cursor=pointer]
    - main [ref=e124]:
      - generic [ref=e125]:
        - heading "Configurações" [level=1] [ref=e126]
        - generic [ref=e127]:
          - navigation "Seções de configurações" [ref=e128]:
            - generic [ref=e129]:
              - heading "Aparência" [level=2] [ref=e130]
              - button "Aparência" [ref=e131] [cursor=pointer]
            - generic [ref=e132]:
              - heading "Investimentos" [level=2] [ref=e133]
              - button "Investidores" [ref=e134] [cursor=pointer]
              - button "Corretoras" [ref=e135] [cursor=pointer]
              - button "Carteiras" [ref=e136] [cursor=pointer]
              - button "Estratégias & Books" [ref=e137] [cursor=pointer]
              - button "Metas ARCA e KRAKEN" [ref=e138] [cursor=pointer]
              - button "Ativos personalizados" [ref=e139] [cursor=pointer]
              - button "Classes dos ativos" [ref=e140] [cursor=pointer]
            - generic [ref=e141]:
              - heading "Dados" [level=2] [ref=e142]
              - button "Importações" [ref=e143] [cursor=pointer]
              - button "Qualidade dos dados" [ref=e144] [cursor=pointer]
            - generic [ref=e145]:
              - heading "Fiscal" [level=2] [ref=e146]
              - button "Imposto de renda" [ref=e147] [cursor=pointer]
            - generic [ref=e148]:
              - heading "Sistema" [level=2] [ref=e149]
              - button "Parâmetros" [ref=e150] [cursor=pointer]
              - button "Atualizações" [ref=e151] [cursor=pointer]
              - button "Backup" [ref=e152] [cursor=pointer]
          - generic [ref=e154]:
            - heading "Personalização de temas" [level=2] [ref=e155]
            - paragraph [ref=e156]: Escolha um tema para aplicá-lo em toda a aplicação. Use o botão de sol ou lua no topo para alternar entre o tema claro e o escuro.
            - group "Tema claro padrão" [ref=e157]:
              - generic [ref=e159]:
                - generic [ref=e160] [cursor=pointer]:
                  - generic [ref=e161]:
                    - radio "Clássico Blue" [checked] [ref=e162]
                    - text: Clássico Blue
                  - generic [ref=e182]: Selecionado
                - generic [ref=e184] [cursor=pointer]:
                  - radio "Arctic" [ref=e185]
                  - text: Arctic
                - generic [ref=e207] [cursor=pointer]:
                  - radio "Lavender" [ref=e208]
                  - text: Lavender
                - generic [ref=e230] [cursor=pointer]:
                  - radio "Silver" [ref=e231]
                  - text: Silver
                - generic [ref=e253] [cursor=pointer]:
                  - radio "Ivory" [ref=e254]
                  - text: Ivory
                - generic [ref=e276] [cursor=pointer]:
                  - radio "Original claro" [ref=e277]
                  - text: Original claro
            - group "Tema escuro padrão" [ref=e298]:
              - generic [ref=e300]:
                - generic [ref=e301] [cursor=pointer]:
                  - generic [ref=e302]:
                    - radio "Midnight" [checked] [ref=e303]
                    - text: Midnight
                  - generic [ref=e323]: Selecionado
                - generic [ref=e325] [cursor=pointer]:
                  - radio "Graphite" [ref=e326]
                  - text: Graphite
                - generic [ref=e348] [cursor=pointer]:
                  - radio "Deep Navy" [ref=e349]
                  - text: Deep Navy
                - generic [ref=e371] [cursor=pointer]:
                  - radio "Obsidian" [ref=e372]
                  - text: Obsidian
                - generic [ref=e394] [cursor=pointer]:
                  - radio "Slate" [ref=e395]
                  - text: Slate
                - generic [ref=e417] [cursor=pointer]:
                  - radio "Original escuro" [ref=e418]
                  - text: Original escuro
            - status
```

# Test source

```ts
  1   | import AxeBuilder from "@axe-core/playwright";
  2   | import { expect, semear, test } from "./apoio";
  3   | 
  4   | const CHAVE = "investhub:aparencia";
  5   | const TEMAS = [
  6   |   { modo: "light", id: "clareza", nome: "Clareza", fundo: "#F6F8F6", painel: "#FFFFFF", menu: "#102A2A", texto: "#18312F", accent: "#007C72" },
  7   |   { modo: "light", id: "classicBlue", nome: "Clássico Blue", fundo: "#F5F7FB", painel: "#FFFFFF", menu: "#10182E", texto: "#18243A", accent: "#4263EB" },
  8   |   { modo: "light", id: "arctic", nome: "Arctic", fundo: "#EEF5FB", painel: "#FFFFFF", menu: "#173650", texto: "#1C364E", accent: "#1686BF" },
  9   |   { modo: "light", id: "lavender", nome: "Lavender", fundo: "#F7F5FC", painel: "#FFFFFF", menu: "#29223F", texto: "#302846", accent: "#8061CA" },
  10  |   { modo: "light", id: "silver", nome: "Silver", fundo: "#F0F2F5", painel: "#FFFFFF", menu: "#242B38", texto: "#252D3A", accent: "#536E9D" },
  11  |   { modo: "light", id: "ivory", nome: "Ivory", fundo: "#FAF8F5", painel: "#FFFDFB", menu: "#303147", texto: "#302E38", accent: "#6A6FBC" },
  12  |   { modo: "dark", id: "midnight", nome: "Midnight", fundo: "#0B1222", painel: "#162035", menu: "#080E1C", texto: "#EDF2FF", accent: "#6B8DFF" },
  13  |   { modo: "dark", id: "graphite", nome: "Graphite", fundo: "#191B20", painel: "#262930", menu: "#101217", texto: "#F0F2F7", accent: "#B09AF4" },
  14  |   { modo: "dark", id: "deepNavy", nome: "Deep Navy", fundo: "#0B1829", painel: "#14263C", menu: "#07111E", texto: "#E5F1FF", accent: "#52A7E6" },
  15  |   { modo: "dark", id: "obsidian", nome: "Obsidian", fundo: "#101116", painel: "#1C1F28", menu: "#090A10", texto: "#F2F0F7", accent: "#B18DF2" },
  16  |   { modo: "dark", id: "slate", nome: "Slate", fundo: "#202631", painel: "#2B3441", menu: "#141B25", texto: "#EDF2F8", accent: "#8AB4E8" },
  17  |   { modo: "light", id: "originalLight", nome: "Original claro", fundo: "#F8FAFC", painel: "#FFFFFF", menu: "#0F172A", texto: "#1E293B", accent: "#2563EB" },
  18  |   { modo: "dark", id: "noiteMercado", nome: "Noite de mercado", fundo: "#111A1A", painel: "#182626", menu: "#0B1414", texto: "#E9F2EF", accent: "#42C7B8" },
  19  |   { modo: "dark", id: "originalDark", nome: "Original escuro", fundo: "#0D1220", painel: "#151B2B", menu: "#0A0E19", texto: "#E6E9F2", accent: "#5B8DEF" },
  20  | ] as const;
  21  | 
  22  | function rgb(hex: string) {
  23  |   return `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
  24  | }
  25  | 
  26  | test.describe("Aparência", () => {
  27  |   test.beforeEach(async ({ page }) => {
  28  |     await page.emulateMedia({ colorScheme: "light" });
  29  |   });
  30  | 
  31  |   for (const tema of TEMAS) {
  32  |     test(`${tema.nome}: paleta exata${tema.id.startsWith("original") ? " historica" : " e contraste mínimo de 4.5:1"}`, async ({ page }) => {
  33  |       await page.goto("/configuracoes?secao=aparencia");
> 34  |       await expect(page.getByRole("radio")).toHaveCount(14);
      |                                             ^ Error: expect(locator).toHaveCount(expected) failed
  35  |       await page.getByRole("radio", { name: tema.nome, exact: true }).check();
  36  |       await expect(page.locator("html")).toHaveAttribute("data-theme", tema.id);
  37  |       await expect(page.locator("html")).toHaveCSS("background-color", rgb(tema.fundo));
  38  |       await expect(page.locator(".configuracoes-nav")).toHaveCSS("background-color", rgb(tema.painel));
  39  |       await expect(page.locator(".menu")).toHaveCSS("background-color", rgb(tema.menu));
  40  |       await expect(page.locator("html")).toHaveCSS("color", rgb(tema.texto));
  41  |       expect(await page.locator("html").evaluate((el) => getComputedStyle(el).getPropertyValue("--accent-primary").trim())).toBe(tema.accent);
  42  | 
  43  |       // Os originais preservam os contrastes historicos por escolha explicita.
  44  |       if (tema.id.startsWith("original")) return;
  45  | 
  46  |       const contrastes = await page.evaluate(() => {
  47  |         function resolver(nome: string) {
  48  |           const el = document.createElement("span");
  49  |           el.style.color = `var(${nome})`;
  50  |           document.body.append(el);
  51  |           const cor = getComputedStyle(el).color;
  52  |           el.remove();
  53  |           return cor;
  54  |         }
  55  |         function luminancia(cor: string) {
  56  |           const c = cor.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((n) => n / 255)
  57  |             .map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
  58  |           return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  59  |         }
  60  |         const pares = [
  61  |           ...["--background", "--surface", "--surface-secondary", "--table-hover", "--accent-subtle"]
  62  |             .flatMap((fundo) => ["--text-primary", "--text-secondary", "--text-muted", "--accent-text"].map((texto) => [texto, fundo])),
  63  |           ["--button-text", "--button-background"], ["--button-text", "--button-hover"],
  64  |           ["--sidebar-text", "--sidebar-background"], ["--sidebar-text", "--sidebar-selected"],
  65  |           ["--sidebar-accent", "--sidebar-background"],
  66  |           ["--badge-text", "--text-secondary"], ["--badge-text", "--negative"],
  67  |           ["--positive", "--surface"], ["--negative", "--negative-bg"], ["--warning", "--warning-bg"],
  68  |         ];
  69  |         return pares.map(([texto, fundo]) => {
  70  |           const a = luminancia(resolver(texto)), b = luminancia(resolver(fundo));
  71  |           return { texto, fundo, contraste: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
  72  |         });
  73  |       });
  74  |       expect(contrastes.filter((p) => p.contraste < 4.5), "tokens sem contraste suficiente").toEqual([]);
  75  |       const axe = await new AxeBuilder({ page }).include(".configuracoes-conteudo")
  76  |         .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  77  |       expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
  78  |         .map((v) => ({ regra: v.id, alvos: v.nodes.map((n) => n.target) }))).toEqual([]);
  79  |     });
  80  |   }
  81  | 
  82  |   test("originais preservam cores anteriores e nao contaminam os temas novos", async ({ page }) => {
  83  |     await page.goto("/configuracoes?secao=aparencia");
  84  |     await page.getByRole("radio", { name: "Original claro", exact: true }).check();
  85  |     await page.mouse.move(0, 0);
  86  |     const raiz = page.locator("html");
  87  |     const token = (nome: string) => raiz.evaluate((el, n) => getComputedStyle(el).getPropertyValue(n).trim(), nome);
  88  |     await expect(raiz).toHaveAttribute("data-theme", "originalLight");
  89  |     await expect(page.locator(".marca")).toHaveCSS("color", rgb("#FFFFFF"));
  90  |     await expect(page.locator(".menu-item.active")).toHaveCSS("color", rgb("#FFFFFF"));
  91  |     expect(await token("--button-background")).toBe("#2563EB");
  92  |     await expect(page.getByText("Escolha um tema para aplicá-lo")).toHaveCSS("color", rgb("#64748B"));
  93  |     await page.evaluate(() => {
  94  |       const amostra = document.createElement("section");
  95  |       amostra.id = "regressao-cores-originais";
  96  |       amostra.innerHTML = '<div class="aviso">Aviso</div><div class="erro">Erro</div><button class="secundario">Secundario</button><button class="perigo">Excluir</button><table class="tabela"><thead><tr><th>Ativo</th></tr></thead><tbody><tr><td>Exemplo</td></tr></tbody></table>';
  97  |       document.querySelector("main")!.append(amostra);
  98  |     });
  99  |     const amostra = page.locator("#regressao-cores-originais");
  100 |     await expect(amostra.locator(".aviso")).toHaveCSS("background-color", rgb("#EFF6FF"));
  101 |     await expect(amostra.locator(".erro")).toHaveCSS("background-color", rgb("#FEE2E2"));
  102 |     await expect(amostra.locator(".secundario")).toHaveCSS("border-top-color", rgb("#CBD5E1"));
  103 |     await expect(amostra.locator(".perigo")).toHaveCSS("background-color", rgb("#B91C1C"));
  104 |     await expect(amostra.locator(".tabela th")).toHaveCSS("background-color", rgb("#F1F5F9"));
  105 |     await expect(amostra.locator(".tabela td")).toHaveCSS("border-bottom-color", rgb("#EDF1F5"));
  106 |     expect(await token("--chart-gain")).toBe("#7DD3FC");
  107 |     expect(await token("--chart-series-6")).toBe("#EA580C");
  108 |     expect(await token("--benchmark-ibov")).toBe("#F59E0B");
  109 |     expect(await token("--chart-invested")).toBe("#94A3B8");
  110 |     expect(await token("--text-muted")).toBe("#94A3B8");
  111 |     await page.getByRole("radio", { name: "Original escuro", exact: true }).check();
  112 |     await expect(raiz).toHaveAttribute("data-theme", "originalDark");
  113 |     await expect(page.locator(".menu-item.active")).toHaveCSS("color", rgb("#E6E9F2"));
  114 |     expect(await token("--button-background")).toBe("#3B6FD8");
  115 |     expect(await token("--button-text")).toBe("#FFFFFF");
  116 |     await expect(amostra.locator(".tabela th")).toHaveCSS("background-color", rgb("#151B2B"));
  117 |     await expect(amostra.locator(".tabela td")).toHaveCSS("border-bottom-color", rgb("#232C42"));
  118 |     expect(await token("--positive")).toBe("#4CC38A");
  119 |     expect(await token("--negative")).toBe("#D65A62");
  120 |     expect(await token("--border-color")).toBe("#232C42");
  121 |     expect(await token("--chart-series-1")).toBe("#7E9FD5");
  122 |     expect(await token("--text-muted")).toBe("#6F7A93");
  123 |     expect(await token("--badge-fundo")).toBe("#64748B");
  124 |     expect(await token("--badge-fundo-importante")).toBe("#B91C1C");
  125 |     expect(await token("--benchmark-ifix")).toBe("#8B5CF6");
  126 |     await page.reload();
  127 |     await expect(raiz).toHaveAttribute("data-theme", "originalDark");
  128 |     expect(await token("--button-background")).toBe("#3B6FD8");
  129 |     await page.getByRole("radio", { name: "Midnight", exact: true }).check();
  130 |     await page.mouse.move(0, 0);
  131 |     await expect(raiz).toHaveAttribute("data-theme", "midnight");
  132 |     expect(await token("--button-background")).toBe("#6B8DFF");
  133 |     expect(await token("--positive")).toBe("#72D6A1");
  134 |     expect(await token("--chart-series-1")).toBe("#6B8DFF");
```