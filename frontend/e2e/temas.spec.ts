import AxeBuilder from "@axe-core/playwright";
import { expect, semear, test } from "./apoio";

const CHAVE = "investhub:aparencia";
const TEMAS = [
  { modo: "light", id: "classicBlue", nome: "Clássico Blue", fundo: "#F5F7FB", painel: "#FFFFFF", menu: "#10182E", texto: "#18243A", accent: "#4263EB" },
  { modo: "light", id: "arctic", nome: "Arctic", fundo: "#EEF5FB", painel: "#FFFFFF", menu: "#173650", texto: "#1C364E", accent: "#1686BF" },
  { modo: "light", id: "lavender", nome: "Lavender", fundo: "#F7F5FC", painel: "#FFFFFF", menu: "#29223F", texto: "#302846", accent: "#8061CA" },
  { modo: "light", id: "silver", nome: "Silver", fundo: "#F0F2F5", painel: "#FFFFFF", menu: "#242B38", texto: "#252D3A", accent: "#536E9D" },
  { modo: "light", id: "ivory", nome: "Ivory", fundo: "#FAF8F5", painel: "#FFFDFB", menu: "#303147", texto: "#302E38", accent: "#6A6FBC" },
  { modo: "dark", id: "midnight", nome: "Midnight", fundo: "#0B1222", painel: "#162035", menu: "#080E1C", texto: "#EDF2FF", accent: "#6B8DFF" },
  { modo: "dark", id: "graphite", nome: "Graphite", fundo: "#191B20", painel: "#262930", menu: "#101217", texto: "#F0F2F7", accent: "#B09AF4" },
  { modo: "dark", id: "deepNavy", nome: "Deep Navy", fundo: "#0B1829", painel: "#14263C", menu: "#07111E", texto: "#E5F1FF", accent: "#52A7E6" },
  { modo: "dark", id: "obsidian", nome: "Obsidian", fundo: "#101116", painel: "#1C1F28", menu: "#090A10", texto: "#F2F0F7", accent: "#B18DF2" },
  { modo: "dark", id: "slate", nome: "Slate", fundo: "#202631", painel: "#2B3441", menu: "#141B25", texto: "#EDF2F8", accent: "#8AB4E8" },
  { modo: "light", id: "originalLight", nome: "Original claro", fundo: "#F8FAFC", painel: "#FFFFFF", menu: "#0F172A", texto: "#1E293B", accent: "#2563EB" },
  { modo: "dark", id: "originalDark", nome: "Original escuro", fundo: "#0D1220", painel: "#151B2B", menu: "#0A0E19", texto: "#E6E9F2", accent: "#5B8DEF" },
] as const;

function rgb(hex: string) {
  return `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
}

test.describe("Aparência", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
  });

  for (const tema of TEMAS) {
    test(`${tema.nome}: paleta exata${tema.id.startsWith("original") ? " historica" : " e contraste mínimo de 4.5:1"}`, async ({ page }) => {
      await page.goto("/configuracoes?secao=aparencia");
      await expect(page.getByRole("radio")).toHaveCount(12);
      await page.getByRole("radio", { name: tema.nome, exact: true }).check();
      await page.getByRole("button", { name: "Salvar preferências" }).click();
      if (tema.modo === "dark") await page.getByRole("button", { name: "Ativar tema escuro" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", tema.id);
      await expect(page.locator("html")).toHaveCSS("background-color", rgb(tema.fundo));
      await expect(page.locator(".configuracoes-nav")).toHaveCSS("background-color", rgb(tema.painel));
      await expect(page.locator(".menu")).toHaveCSS("background-color", rgb(tema.menu));
      await expect(page.locator("html")).toHaveCSS("color", rgb(tema.texto));
      expect(await page.locator("html").evaluate((el) => getComputedStyle(el).getPropertyValue("--accent-primary").trim())).toBe(tema.accent);

      // Os originais preservam os contrastes historicos por escolha explicita.
      if (tema.id.startsWith("original")) return;

      const contrastes = await page.evaluate(() => {
        function resolver(nome: string) {
          const el = document.createElement("span");
          el.style.color = `var(${nome})`;
          document.body.append(el);
          const cor = getComputedStyle(el).color;
          el.remove();
          return cor;
        }
        function luminancia(cor: string) {
          const c = cor.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((n) => n / 255)
            .map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
          return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
        }
        const pares = [
          ...["--background", "--surface", "--surface-secondary", "--table-hover", "--accent-subtle"]
            .flatMap((fundo) => ["--text-primary", "--text-secondary", "--text-muted", "--accent-text"].map((texto) => [texto, fundo])),
          ["--button-text", "--button-background"], ["--button-text", "--button-hover"],
          ["--sidebar-text", "--sidebar-background"], ["--sidebar-text", "--sidebar-selected"],
          ["--sidebar-accent", "--sidebar-background"],
          ["--badge-text", "--text-secondary"], ["--badge-text", "--negative"],
          ["--positive", "--surface"], ["--negative", "--negative-bg"], ["--warning", "--warning-bg"],
        ];
        return pares.map(([texto, fundo]) => {
          const a = luminancia(resolver(texto)), b = luminancia(resolver(fundo));
          return { texto, fundo, contraste: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
        });
      });
      expect(contrastes.filter((p) => p.contraste < 4.5), "tokens sem contraste suficiente").toEqual([]);
      const axe = await new AxeBuilder({ page }).include(".configuracoes-conteudo")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => ({ regra: v.id, alvos: v.nodes.map((n) => n.target) }))).toEqual([]);
    });
  }

  test("originais preservam cores anteriores e nao contaminam os temas novos", async ({ page }) => {
    await page.goto("/configuracoes?secao=aparencia");
    const salvar = page.getByRole("button", { name: "Salvar preferências" });
    await page.getByRole("radio", { name: "Original claro", exact: true }).check();
    await page.getByRole("radio", { name: "Original escuro", exact: true }).check();
    await salvar.click();
    await page.mouse.move(0, 0);
    const raiz = page.locator("html");
    await expect(raiz).toHaveAttribute("data-theme", "originalLight");
    await expect(page.locator(".marca")).toHaveCSS("color", rgb("#FFFFFF"));
    await expect(page.locator(".menu-item.active")).toHaveCSS("color", rgb("#FFFFFF"));
    await expect(salvar).toHaveCSS("background-color", rgb("#2563EB"));
    await expect(page.locator("form > p.sutil")).toHaveCSS("color", rgb("#64748B"));
    await page.evaluate(() => {
      const amostra = document.createElement("section");
      amostra.id = "regressao-cores-originais";
      amostra.innerHTML = '<div class="aviso">Aviso</div><div class="erro">Erro</div><button class="secundario">Secundario</button><button class="perigo">Excluir</button><table class="tabela"><thead><tr><th>Ativo</th></tr></thead><tbody><tr><td>Exemplo</td></tr></tbody></table>';
      document.querySelector("main")!.append(amostra);
    });
    const amostra = page.locator("#regressao-cores-originais");
    await expect(amostra.locator(".aviso")).toHaveCSS("background-color", rgb("#EFF6FF"));
    await expect(amostra.locator(".erro")).toHaveCSS("background-color", rgb("#FEE2E2"));
    await expect(amostra.locator(".secundario")).toHaveCSS("border-top-color", rgb("#CBD5E1"));
    await expect(amostra.locator(".perigo")).toHaveCSS("background-color", rgb("#B91C1C"));
    await expect(amostra.locator(".tabela th")).toHaveCSS("background-color", rgb("#F1F5F9"));
    await expect(amostra.locator(".tabela td")).toHaveCSS("border-bottom-color", rgb("#EDF1F5"));
    const token = (nome: string) => raiz.evaluate((el, n) => getComputedStyle(el).getPropertyValue(n).trim(), nome);
    expect(await token("--chart-gain")).toBe("#7DD3FC");
    expect(await token("--chart-series-6")).toBe("#EA580C");
    expect(await token("--benchmark-ibov")).toBe("#F59E0B");
    expect(await token("--chart-invested")).toBe("#94A3B8");
    expect(await token("--text-muted")).toBe("#94A3B8");
    await page.getByRole("button", { name: "Ativar tema escuro" }).click();
    await expect(raiz).toHaveAttribute("data-theme", "originalDark");
    await expect(page.locator(".menu-item.active")).toHaveCSS("color", rgb("#E6E9F2"));
    await expect(salvar).toHaveCSS("background-color", rgb("#3B6FD8"));
    await expect(salvar).toHaveCSS("color", rgb("#FFFFFF"));
    await expect(amostra.locator(".tabela th")).toHaveCSS("background-color", rgb("#151B2B"));
    await expect(amostra.locator(".tabela td")).toHaveCSS("border-bottom-color", rgb("#232C42"));
    expect(await token("--positive")).toBe("#4CC38A");
    expect(await token("--negative")).toBe("#D65A62");
    expect(await token("--border-color")).toBe("#232C42");
    expect(await token("--chart-series-1")).toBe("#7E9FD5");
    expect(await token("--text-muted")).toBe("#6F7A93");
    expect(await token("--badge-fundo")).toBe("#64748B");
    expect(await token("--badge-fundo-importante")).toBe("#B91C1C");
    expect(await token("--benchmark-ifix")).toBe("#8B5CF6");
    await page.reload();
    await expect(raiz).toHaveAttribute("data-theme", "originalDark");
    await expect(salvar).toHaveCSS("background-color", rgb("#3B6FD8"));
    await page.getByRole("radio", { name: "Midnight", exact: true }).check();
    await salvar.click();
    await page.mouse.move(0, 0);
    await expect(raiz).toHaveAttribute("data-theme", "midnight");
    await expect(salvar).toHaveCSS("background-color", rgb("#6B8DFF"));
    expect(await token("--positive")).toBe("#72D6A1");
    expect(await token("--chart-series-1")).toBe("#6B8DFF");
    expect(await token("--chart-gain")).toBe("#72D6A1");
    expect(await token("--benchmark-ibov")).toBe("#E7B767");
    await page.getByRole("button", { name: "Ativar tema claro" }).click();
    await page.getByRole("radio", { name: "Arctic", exact: true }).check();
    await salvar.click();
    await expect(raiz).toHaveAttribute("data-theme", "arctic");
    expect(await token("--chart-series-6")).toBe("#BD581E");
    await expect(page.getByRole("radio")).toHaveCount(12);
  });

  for (const par of [
    { claro: "Lavender", claroId: "lavender", escuro: "Graphite", escuroId: "graphite" },
    { claro: "Arctic", claroId: "arctic", escuro: "Deep Navy", escuroId: "deepNavy" },
  ]) {
    test(`${par.claro} ↔ ${par.escuro}: prévia, salvamento, navegação e reload @smoke`, async ({ page }) => {
      await page.goto("/configuracoes?secao=aparencia");
      await expect(page.getByRole("radio", { name: "Clássico Blue", exact: true })).toBeChecked();
      await expect(page.getByRole("radio", { name: "Midnight", exact: true })).toBeChecked();
      await page.getByRole("radio", { name: par.claro, exact: true }).check();
      await expect(page.getByRole("heading", { name: `Pré-visualização: ${par.claro}` })).toBeVisible();
      await page.getByRole("radio", { name: par.escuro, exact: true }).check();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "classicBlue");
      expect(await page.evaluate((chave) => localStorage.getItem(chave), CHAVE)).toBeNull();
      await page.getByRole("button", { name: "Salvar preferências" }).click();
      await expect(page.getByRole("status")).toContainText("Preferências de aparência salvas.");
      await expect(page.locator("html")).toHaveAttribute("data-theme", par.claroId);
      const topo = page.getByRole("banner");
      await expect(topo.locator(".tema-controle")).toHaveCount(1);
      await expect(topo.getByRole("radio")).toHaveCount(0);
      await topo.getByRole("button", { name: "Ativar tema escuro" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", par.escuroId);
      await page.getByRole("link", { name: "Portfólio", exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", par.escuroId);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", par.escuroId);
      expect(await page.evaluate((chave) => JSON.parse(localStorage.getItem(chave)!), CHAVE))
        .toEqual({ lightTheme: par.claroId, darkTheme: par.escuroId, activeMode: "dark" });
      await topo.getByRole("button", { name: "Ativar tema claro" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", par.claroId);
      await topo.getByRole("button", { name: "Ativar tema escuro" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", par.escuroId);
      await page.goto("/configuracoes?secao=aparencia");
      await expect(page.getByRole("radio", { name: par.claro, exact: true })).toBeChecked();
      await expect(page.getByRole("radio", { name: par.escuro, exact: true })).toBeChecked();
    });
  }

  test("restaura antes da primeira renderização e migra o modo legado", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("investhub:tema", "escuro");
      const observar = new MutationObserver(() => {
        const raiz = document.documentElement;
        if (document.getElementById("root")?.childElementCount) {
          raiz.dataset.temaPrimeiraRenderizacao = raiz.dataset.theme;
          observar.disconnect();
        }
      });
      observar.observe(document, { subtree: true, childList: true });
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-tema-primeira-renderizacao", "midnight");
    await expect(page.locator("html")).toHaveAttribute("data-aparencia-pronta", "true");
    await page.getByRole("button", { name: "Ativar tema claro" }).click();
    expect(await page.evaluate((chave) => JSON.parse(localStorage.getItem(chave)!), CHAVE))
      .toEqual({ lightTheme: "classicBlue", darkTheme: "midnight", activeMode: "light" });
  });

  test("preferências inválidas são sinalizadas e podem ser corrigidas", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("investhub:aparencia", '{"lightTheme":"graphite","darkTheme":"__proto__","activeMode":"dark"}');
    });
    await page.goto("/configuracoes?secao=aparencia");
    await expect(page.getByRole("alert")).toContainText("Não foi possível restaurar");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "classicBlue");
    await page.getByRole("button", { name: "Salvar preferências" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("falha de gravação não aplica o tema nem mostra sucesso", async ({ page }) => {
    await page.goto("/configuracoes?secao=aparencia");
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (chave, valor) {
        if (chave === "investhub:aparencia") throw new DOMException("Armazenamento bloqueado", "QuotaExceededError");
        return original.call(this, chave, valor);
      };
    });
    await page.getByRole("radio", { name: "Lavender", exact: true }).check();
    await page.getByRole("button", { name: "Salvar preferências" }).click();
    await expect(page.getByRole("alert")).toContainText("Não foi possível salvar");
    await expect(page.getByRole("status")).toBeEmpty();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "classicBlue");
    await page.getByRole("button", { name: "Ativar tema escuro" }).click();
    await expect(page.getByRole("alert").first()).toContainText("Não foi possível salvar o modo");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "classicBlue");
  });

  test("gráficos SVG atualizam a cor sem remount ou recarregamento", async ({ page, request }) => {
    const investidor = await semear.investidor(request);
    const ativo = await semear.ativo(request);
    await semear.operacao(request, { investidor_id: investidor.id, ativo_id: ativo.id, data: "2026-01-12", evento: "C", quantidade: 10, preco: 25 });
    await page.goto("/dashboard");
    const linha = page.locator('.grafico path[stroke="var(--primaria)"]').first();
    await expect(page.locator(".grafico svg").first()).toBeVisible();
    await expect(linha).toHaveCount(1);
    const antes = await linha.evaluate((el) => {
      el.setAttribute("data-teste-preservado", "true");
      return getComputedStyle(el).stroke;
    });
    await page.getByRole("button", { name: "Ativar tema escuro" }).click();
    await expect(linha).toHaveAttribute("data-teste-preservado", "true");
    expect(await linha.evaluate((el) => getComputedStyle(el).stroke)).not.toBe(antes);
  });

  test("seletores por teclado e miniaturas cabem no celular", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/configuracoes?secao=aparencia");
    const primeira = page.getByRole("radio", { name: "Clássico Blue", exact: true });
    await primeira.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Arctic", exact: true })).toBeChecked();
    await expect(page.getByRole("heading", { name: "Pré-visualização: Arctic" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("salva o tema escuro ativo imediatamente e sincroniza outra aba", async ({ page, context }) => {
    await page.goto("/configuracoes?secao=aparencia");
    const outra = await context.newPage();
    try {
      await outra.goto("/portfolio");
      await page.getByRole("button", { name: "Ativar tema escuro" }).click();
      await page.getByRole("radio", { name: "Obsidian", exact: true }).check();
      await page.getByRole("button", { name: "Salvar preferências" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "obsidian");
      await expect(outra.locator("html")).toHaveAttribute("data-theme", "obsidian");
      await page.getByRole("button", { name: "Ativar tema claro" }).click();
      await expect(outra.locator("html")).toHaveAttribute("data-theme", "classicBlue");
    } finally {
      await outra.close();
    }
  });

  test("Resumo mantém contraste com os temas claro e escuro, sem alterar controles", async ({ page, request }) => {
    const investidor = await semear.investidor(request);
    const ativo = await semear.ativo(request);
    await semear.operacao(request, { investidor_id: investidor.id, ativo_id: ativo.id, data: "2026-01-12", evento: "C", quantidade: 10, preco: 25 });
    await page.goto("/");
    await expect(page.locator(".alternador-compacto").first()).toBeVisible();
    for (const modo of ["light", "dark"]) {
      if (modo === "dark") await page.getByRole("button", { name: "Ativar tema escuro" }).click();
      const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(resultado.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => ({ regra: v.id, alvos: v.nodes.map((n) => n.target) })), modo).toEqual([]);
    }
  });

  test("todas as telas herdam o modo escuro salvo", async ({ page }) => {
    await page.goto("/configuracoes?secao=aparencia");
    await page.getByRole("radio", { name: "Slate", exact: true }).check();
    await page.getByRole("button", { name: "Salvar preferências" }).click();
    await page.getByRole("button", { name: "Ativar tema escuro" }).click();
    for (const caminho of ["/", "/portfolio", "/dashboard", "/conciliacao", "/proventos", "/aluguel",
      "/renda-fixa", "/operacoes", "/caixa", "/relatorios", "/alocacao", "/metas", "/radar",
      "/cripto", "/status", "/ir", "/novo-valuation", "/meus-valuations", "/configuracoes"]) {
      await page.goto(caminho);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "slate");
      await expect(page.locator("html")).toHaveCSS("background-color", "rgb(32, 38, 49)");
      await expect(page.getByRole("banner")).toHaveCSS("background-color", "rgb(32, 38, 49)");
    }
  });
});
