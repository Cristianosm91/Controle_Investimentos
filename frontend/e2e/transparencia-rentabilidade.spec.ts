import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, selecionarInvestidorNoTopo, selecionarOpcaoPesquisavel, semear, test } from "./apoio";

const violacoesGraves = async (page: Page, seletor: string) =>
  (await new AxeBuilder({ page }).include(seletor).analyze()).violations.filter(
    (item) => item.impact === "serious" || item.impact === "critical",
  );

test("portfólio mostra a conta do preço médio, a calculadora passo a passo e as posições encerradas", async ({ page, request }) => {
  const investidor = await semear.investidor(request);
  const aberto = await semear.ativo(request);
  const encerrado = await semear.ativo(request);
  for (const [ativo, data, evento, quantidade, preco] of [
    [aberto, "2025-01-02", "C", 100, 10],
    [aberto, "2025-02-03", "C", 100, 20],
    [encerrado, "2025-01-02", "C", 10, 10],
    [encerrado, "2025-03-03", "V", 10, 15],
  ] as const) {
    await semear.operacao(request, { investidor_id: investidor.id, ativo_id: ativo.id, data, evento, quantidade, preco });
  }

  await page.goto("/portfolio");
  const visoes = page.getByRole("group", { name: "Visões do portfólio" });
  await visoes.getByRole("button", { name: "Rentabilidade" }).click();
  await expect(page.getByRole("columnheader", { name: "Classe" })).toHaveAttribute("aria-sort", "ascending");
  const linha = page.getByRole("row").filter({ hasText: aberto.ticker });

  const pm = linha.getByRole("button", { name: "Preço médio contábil R$ 15,00 (ver a conta)" });
  await pm.focus();
  await expect(page.getByRole("tooltip")).toContainText("R$ 3.000,00 ÷ 200 = R$ 15,00");
  await page.keyboard.press("Escape");
  await expect(linha.getByText(/real R\$\s15,00/)).toBeVisible();

  await linha.getByRole("button", { name: `Como chegamos no preço médio de ${aberto.ticker}` }).click();
  const dialogo = page.getByRole("dialog", { name: `Como chegamos no preço médio de ${aberto.ticker}` });
  await expect(dialogo).toContainText("Preço médio de R$ 15,00: R$ 3.000,00 de custo ÷ 200 cotas.");
  const passos = dialogo.getByRole("region", { name: `Passo a passo do preço médio de ${aberto.ticker}` }).getByRole("row");
  await expect(passos).toHaveCount(3);
  await expect(passos.nth(2)).toContainText("Compra a R$ 20,00");
  await expect(passos.nth(2)).toContainText("R$ 15,00");
  expect(await violacoesGraves(page, ".modal")).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialogo).toHaveCount(0);

  await visoes.getByRole("button", { name: /^Encerradas/ }).click();
  await expect(page.getByRole("columnheader", { name: "Classe" })).toHaveAttribute("aria-sort", "ascending");
  const linhaEncerrada = page.getByRole("row").filter({ hasText: encerrado.ticker });
  await expect(linhaEncerrada).toContainText("02/01/2025");
  await expect(linhaEncerrada).toContainText("03/03/2025");
  await expect(linhaEncerrada.getByRole("button", { name: "Resultado total R$ 50,00 (ver a conta)" })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: aberto.ticker })).toHaveCount(0);
});

test("resumo explica as rentabilidades e a rentabilidade mostra o risco do período", async ({ page, request }) => {
  const investidor = await semear.investidor(request);
  const ativo = await semear.ativo(request);
  await semear.operacao(request, { investidor_id: investidor.id, ativo_id: ativo.id, data: "2025-01-02", evento: "C", quantidade: 10, preco: 10 });
  await semear.provento(request, { investidor_id: investidor.id, ativo_id: ativo.id, data_pagamento: "2025-02-10", valor: 5 });

  await page.goto("/");
  await expect(page.locator(".card").filter({ hasText: "Retorno simples" })).toBeVisible();
  const cards = page.locator(".cards > .card");
  const titulos = await cards.allTextContents();
  const simples = titulos.findIndex((texto) => texto.includes("Retorno simples"));
  expect(titulos[simples + 1]).toContain("TWR desde o início");
  expect(titulos[simples + 2]).toContain("TIR");
  for (const nome of ["Entender retorno simples", "Entender TWR"]) {
    await page.getByRole("button", { name: nome, exact: true }).click();
    await expect(page.getByRole("dialog", { name: /Entender as rentabilidades/ })).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await expect(page.getByRole("heading", { name: "Qualidade das cotações" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Evolução do patrimônio/ })).toBeVisible();
  for (const rotulo of ["Anual", "6 meses", "12 meses", "2 anos", "3 anos", "5 anos", "Desde o início"]) {
    await expect(page.getByRole("button", { name: rotulo, exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Desde o início", exact: true }).click();
  await expect(page.locator(".evolucao-resumo")).toContainText("Patrimônio atual");
  await selecionarOpcaoPesquisavel(page, page.getByLabel("Visualização"), "linhas");
  const evolucao = page.locator(".painel").filter({ has: page.getByRole("heading", { name: /Evolução do patrimônio/ }) });
  await evolucao.getByText("Ver dados do gráfico").click();
  await expect(evolucao.getByRole("columnheader", { name: "Patrimônio" })).toBeVisible();
  await selecionarOpcaoPesquisavel(page, page.getByLabel("Visualização"), "barras");

  await page.getByRole("button", { name: "Entender as rentabilidades" }).click();
  const dialogo = page.getByRole("dialog", { name: /Entender as rentabilidades/ });
  await expect(dialogo.getByRole("heading", { name: "A conta do dinheiro" })).toBeVisible();
  await expect(dialogo.getByRole("rowheader", { name: /Resultado em reais/ })).toBeVisible();
  await expect(dialogo.locator(".entender-explicacao li").first()).toBeVisible();
  expect(await violacoesGraves(page, ".modal")).toEqual([]);
  await page.keyboard.press("Escape");

  await page.goto("/configuracoes?secao=qualidade");
  await expect(page.getByRole("heading", { name: "Qualidade das cotações" })).toBeVisible();

  await page.goto("/dashboard");
  for (const rotulo of ["Anual", "6 meses", "12 meses", "2 anos", "3 anos", "5 anos", "Desde o início"]) {
    await expect(page.getByRole("button", { name: rotulo, exact: true })).toBeVisible();
  }
  await expect(page.locator(".card").filter({ hasText: "Retorno simples no período" })).toBeVisible();
  await expect(page.locator(".card").filter({ hasText: "TWR no período" })).toBeVisible();
  await expect(page.locator(".card").filter({ hasText: "TIR a.a. no período" })).toBeVisible();
  await selecionarOpcaoPesquisavel(page, page.getByLabel("Indicador do gráfico de rentabilidade"), "retorno_simples");
  await expect(page.getByRole("heading", { name: /Retorno simples acumulado × referências/ })).toBeVisible();
  await selecionarOpcaoPesquisavel(page, page.getByLabel("Indicador do gráfico de rentabilidade"), "tir_am");
  await expect(page.getByRole("heading", { name: /TIR anualizada × referências/ })).toBeVisible();
  await selecionarOpcaoPesquisavel(page, page.getByLabel("Indicador mensal de rentabilidade"), "retorno_simples");
  await expect(page.getByRole("heading", { name: "Retorno simples mensal" })).toBeVisible();
  await selecionarOpcaoPesquisavel(page, page.getByLabel("Indicador mensal de rentabilidade"), "tir_am");
  await expect(page.getByRole("heading", { name: "TIR mensal equivalente" })).toBeVisible();
  await page.getByRole("button", { name: "Desde o início" }).click();
  await expect(page.getByRole("heading", { name: "Risco no período" })).toBeVisible();
  for (const indicador of ["Volatilidade a.a.", "Índice de Sharpe", "Drawdown máximo"]) {
    await expect(page.locator(".card").filter({ hasText: indicador })).toBeVisible();
  }
  await page.getByText("Entender a rentabilidade do período").click();
  await expect(page.locator("details.entender-periodo").getByRole("heading", { name: "A conta do dinheiro" })).toBeVisible();
});

test("linha de patrimônio usa cor diferente de verde", async ({ page, request }) => {
  const investidor = await semear.investidor(request);
  const ativo = await semear.ativo(request);
  await semear.operacao(request, {
    investidor_id: investidor.id, ativo_id: ativo.id, data: "2026-03-02", evento: "C", quantidade: 10, preco: 10,
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Evolução do patrimônio/ })).toBeVisible();
  await page.getByRole("group", { name: "Tipo de gráfico" }).getByRole("button", { name: "Linhas" }).click();
  const evolucao = page.locator(".painel").filter({ has: page.getByRole("heading", { name: /Evolução do patrimônio/ }) });
  await expect(evolucao.locator('svg[role="img"] path').nth(1)).toHaveCSS("stroke", "rgb(124, 58, 237)");
});

test("filtros de datas oferecem períodos padrão em listas e relatórios", async ({ page }) => {
  await page.goto("/operacoes");
  const filtroOperacoes = page.getByLabel("Período rápido");
  await expect(filtroOperacoes).toHaveValue("Desde o início");
  await selecionarOpcaoPesquisavel(page, filtroOperacoes, "6m");
  await expect(page.getByLabel("Data inicial")).toHaveValue(/\d{2}\/\d{2}\/\d{4}/);
  await expect(page.getByLabel("Data final")).toHaveValue(/\d{2}\/\d{2}\/\d{4}/);

  await page.goto("/relatorios");
  const filtroRelatorios = page.getByLabel("Período rápido");
  await selecionarOpcaoPesquisavel(page, filtroRelatorios, "5a");
  await expect(page.getByLabel("Data inicial")).toHaveValue(/\d{2}\/\d{2}\/\d{4}/);
  await expect(page.getByLabel("Data final")).toHaveValue(/\d{2}\/\d{2}\/\d{4}/);
});

test("Proventos mostra matrizes anuais por classe e mercado com os doze meses", async ({ page, request }) => {
  const investidor = await semear.investidor(request);
  const fii = await semear.ativo(request, undefined, { classe: "FII", mercado: "BVMF" });
  const americano = await semear.ativo(request, undefined, { mercado: "NASDAQ" });
  const hoje = new Date();
  const pagamentoAtual = hoje.toISOString().slice(0, 10);
  const pagamentoAntigo = `${hoje.getFullYear() - 1}-03-15`;
  await semear.provento(request, {
    investidor_id: investidor.id, ativo_id: fii.id, data_pagamento: pagamentoAntigo, valor: 5,
  });
  await semear.provento(request, {
    investidor_id: investidor.id, ativo_id: fii.id, data_pagamento: pagamentoAtual, valor: 10,
  });
  await semear.provento(request, {
    investidor_id: investidor.id, ativo_id: americano.id, data_pagamento: pagamentoAtual, valor: 7,
  });

  await page.goto("/proventos");
  await selecionarInvestidorNoTopo(page, investidor.nome);
  const mercados = page.getByRole("group", { name: "Mercados" });
  await page.getByText("Todos os mercados", { exact: true }).click();
  await mercados.getByRole("button", { name: "Limpar seleção" }).click();
  await mercados.getByRole("checkbox", { name: "Brasil" }).check();
  await page.getByRole("button", { name: "Matriz mensal" }).click();

  const porClasse = page.getByRole("table", { name: "Proventos por classe · todos os anos" });
  const porMercado = page.getByRole("table", { name: "Proventos por mercado · todos os anos" });
  const meses = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  for (const tabela of [porClasse, porMercado]) {
    await expect(tabela).toBeVisible();
    for (const mes of meses) {
      await expect(tabela.getByRole("columnheader", { name: mes, exact: true })).toBeVisible();
    }
  }
  await expect(porClasse.getByRole("row", { name: new RegExp(`FII · ${hoje.getFullYear() - 1}`) })).toBeVisible();
  await expect(porClasse.getByRole("row", { name: new RegExp(`FII · ${hoje.getFullYear()}`) })).toBeVisible();
  await expect(porClasse.getByRole("row", { name: new RegExp(`AÇÃO · ${hoje.getFullYear()}`) })).toHaveCount(0);
  await expect(porMercado.getByRole("row", { name: new RegExp(`Brasil · ${hoje.getFullYear() - 1}`) })).toBeVisible();
  await expect(porMercado.getByRole("row", { name: new RegExp(`EUA · ${hoje.getFullYear()}`) })).toHaveCount(0);
});

test("alocação mostra a banda do book e permite simular só os books fora dela", async ({ page, request }) => {
  const estrategia = await request.post("/api/estrategias", { data: { nome: `Estratégia E2E ${Date.now()}`, peso: 1 } });
  expect(estrategia.ok()).toBe(true);
  const estrategiaId = (await estrategia.json()).id as number;
  const book = await request.post("/api/books", {
    data: {
      estrategia_id: estrategiaId, nome: `Book E2E ${Date.now()}`, peso: 1, classes: [],
      banda_inferior: 0.05, banda_superior: 0.1,
    },
  });
  expect(book.ok()).toBe(true);
  const { id: bookId, nome: nomeBook } = (await book.json()) as { id: number; nome: string };

  try {
    await page.goto("/alocacao");
    const painel = page.locator(".painel").filter({ has: page.getByRole("heading", { name: "Por book", exact: true }) });
    await expect(painel.getByRole("columnheader", { name: /Banda/ })).toBeVisible();
    const linha = painel.getByRole("row").filter({ hasText: nomeBook });
    await expect(linha).toContainText("−5 p.p. / +10 p.p.");
    await expect(linha).toContainText("Abaixo da banda");
    const opcao = page.getByRole("checkbox", { name: /Só books fora da banda/ });
    await opcao.check();
    await expect(opcao).toBeChecked();
  } finally {
    // O banco E2E é compartilhado: a estratégia criada aqui não pode afetar os outros testes de alocação.
    await request.delete(`/api/books/${bookId}`);
    await request.delete(`/api/estrategias/${estrategiaId}`);
  }
});
