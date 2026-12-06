import { expect, nomeFicticio, selecionarInvestidorNoTopo, semear, test } from "./apoio";

const ativoIds: number[] = [];
const operacaoIds: number[] = [];
const proventoIds: number[] = [];
let investidorId: number | undefined;

test.afterEach(async ({ request }) => {
  for (const id of operacaoIds.splice(0)) {
    const resposta = await request.delete(`/api/operacoes/${id}`);
    expect(resposta.status()).toBe(204);
  }
  for (const id of proventoIds.splice(0)) {
    const resposta = await request.delete(`/api/proventos/${id}`);
    expect(resposta.status()).toBe(204);
  }
  for (const id of ativoIds.splice(0)) {
    const resposta = await request.delete(`/api/ativos/${id}`);
    expect(resposta.status()).toBe(204);
  }
  if (investidorId !== undefined) {
    const resposta = await request.delete(`/api/investidores/${investidorId}`);
    expect(resposta.status()).toBe(204);
    investidorId = undefined;
  }
});

test("resumo filtra as classes selecionadas e limpar restaura todas", async ({ page, request }) => {
  const investidor = await semear.investidor(request, nomeFicticio("Resumo"));
  investidorId = investidor.id;
  for (const [classe, preco] of [["AÇÃO", 10], ["FII", 20], ["ETF", 40]] as const) {
    const ativo = await semear.ativo(request, undefined, { classe });
    ativoIds.push(ativo.id);
    const operacao = await semear.operacao(request, {
      investidor_id: investidor.id, ativo_id: ativo.id, data: "2026-03-12", evento: "C", quantidade: 1, preco,
    });
    operacaoIds.push(operacao.id);
  }

  await page.goto("/");
  await selecionarInvestidorNoTopo(page, investidor.nome);
  const patrimonio = page.locator(".card").filter({ hasText: "Patrimônio" });
  await expect(patrimonio).toContainText("70,00");
  await page.getByLabel("Classe de ativo: Todas").click();
  const classes = page.getByRole("group", { name: "Classe de ativo" });
  await expect(classes.getByRole("checkbox", { name: "Ações", exact: true })).not.toBeChecked();
  await expect(classes.getByRole("checkbox", { name: "FIIs", exact: true })).not.toBeChecked();
  await classes.getByRole("checkbox", { name: "Ações", exact: true }).check();
  await expect(patrimonio).toContainText("10,00");

  const respostaResumo = page.waitForResponse((resposta) => {
    const url = new URL(resposta.url());
    return url.pathname === "/api/rentabilidade/resumo" && url.searchParams.get("classes") === "AÇÃO,FII";
  });
  const respostaMensal = page.waitForResponse((resposta) => {
    const url = new URL(resposta.url());
    return url.pathname === "/api/rentabilidade/mensal" && url.searchParams.get("classes") === "AÇÃO,FII";
  });
  await classes.getByRole("checkbox", { name: "FIIs", exact: true }).check();
  const resumo = await respostaResumo;
  const mensal = await respostaMensal;
  expect(resumo.ok()).toBe(true);
  expect(mensal.ok()).toBe(true);
  expect((await resumo.json()).investido).toBeCloseTo(30);
  const meses = await mensal.json();
  expect(meses[meses.length - 1].investido).toBeCloseTo(30);
  await expect(patrimonio).toContainText("30,00");
  await expect(page.getByLabel("Classe de ativo: Ações, FIIs")).toBeVisible();

  await classes.getByRole("checkbox", { name: "ETFs", exact: true }).check();
  await expect(page.getByLabel("Classe de ativo: 3 classes selecionadas")).toBeVisible();
  await expect(patrimonio).toContainText("70,00");
  await classes.getByRole("button", { name: "Limpar filtro" }).click();
  await expect(page.getByLabel("Classe de ativo: Todas")).toBeVisible();
  await expect(patrimonio).toContainText("70,00");
  await classes.getByRole("checkbox", { name: "Ações", exact: true }).check();
  await expect(patrimonio).toContainText("10,00");
  await classes.getByRole("checkbox", { name: "Ações", exact: true }).uncheck();
  await expect(page.getByLabel("Classe de ativo: Todas")).toBeVisible();
  await expect(patrimonio).toContainText("70,00");
});

test("filtro de classes usa rótulo legível e cabe em tela estreita", async ({ page, request }) => {
  const investidor = await semear.investidor(request, nomeFicticio("Classes"));
  investidorId = investidor.id;
  const ativo = await semear.ativo(request, undefined, { classe: "ETF_US", mercado: "NASDAQ", moeda: "USD" });
  ativoIds.push(ativo.id);
  const operacao = await semear.operacao(request, {
    investidor_id: investidor.id, ativo_id: ativo.id, data: "2026-03-12", evento: "C",
    quantidade: 1, preco: 10, moeda: "USD", cambio: 5,
  });
  operacaoIds.push(operacao.id);
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/operacoes");
  const controle = page.getByLabel("Classe de ativo: Todas");
  await controle.focus();
  await page.keyboard.press("Enter");
  const classes = page.getByRole("group", { name: "Classe de ativo" });
  await expect(classes.getByRole("checkbox", { name: "ETFs dos EUA" })).toBeVisible();
  await expect(classes.getByText("Nenhuma classe selecionada: todas incluídas.")).toBeVisible();
  const caixa = await classes.boundingBox();
  expect(caixa).not.toBeNull();
  expect(caixa!.x).toBeGreaterThanOrEqual(0);
  expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(360);
  await page.keyboard.press("Escape");
  await expect(controle).toBeFocused();
});

test("filtros multisseleção combinam mercado, classe e ativos e persistem nas abas de proventos", async ({
  page,
  request,
}) => {
  const investidor = await semear.investidor(request, nomeFicticio("Filtros"));
  investidorId = investidor.id;
  const brasileiros = [];
  for (let indice = 0; indice < 9; indice += 1) {
    brasileiros.push(await semear.ativo(request));
    ativoIds.push(brasileiros[brasileiros.length - 1].id);
  }
  const americano = await semear.ativo(request, undefined, { mercado: "NASDAQ" });
  ativoIds.push(americano.id);
  const cripto = await semear.ativo(request, undefined, {
    classe: "CRIPTO",
    mercado: null,
    moeda: "EUR",
    coingecko_id: `btc-${Date.now().toString(36)}`,
  });
  ativoIds.push(cripto.id);
  const ativos = [...brasileiros, americano, cripto];
  for (const ativo of ativos) {
    const operacao = await semear.operacao(request, {
      investidor_id: investidor.id,
      ativo_id: ativo.id,
      data: "2026-03-12",
      evento: "C",
      quantidade: 1,
      preco: 10,
      ...(ativo.id === cripto.id ? { moeda: "EUR", cambio: 1.1 } : {}),
    });
    operacaoIds.push(operacao.id);
    const provento = await semear.provento(request, {
      investidor_id: investidor.id,
      ativo_id: ativo.id,
      data_pagamento: "2026-03-20",
      valor: 1,
    });
    proventoIds.push(provento.id);
  }
  await page.goto("/operacoes");
  await selecionarInvestidorNoTopo(page, investidor.nome);

  const mercados = page.getByRole("group", { name: "Mercados" });
  await page.getByText("Todos os mercados", { exact: true }).click();
  const checkboxMercado = mercados.getByRole("checkbox", { name: "Brasil" });
  const tamanho = await checkboxMercado.evaluate((elemento) => {
    const caixa = elemento.getBoundingClientRect();
    return { largura: caixa.width, altura: caixa.height };
  });
  expect(tamanho.largura).toBeLessThan(30);
  expect(tamanho.altura).toBeLessThan(30);
  await mercados.getByRole("button", { name: "Limpar seleção" }).click();
  const classes = page.getByRole("group", { name: "Classe de ativo" });
  await page.getByLabel("Classe de ativo: Todas").click();
  await expect(classes.getByText("Nenhuma opção disponível.")).toBeVisible();
  await expect(classes.getByText("Nenhuma opção encontrada.")).toHaveCount(0);
  await page.getByLabel("Mercados: Nenhum mercado").click();
  await mercados.getByRole("checkbox", { name: "Brasil" }).check();
  await expect(page.getByRole("row", { name: new RegExp(brasileiros[0].ticker) })).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(americano.ticker) })).toHaveCount(0);
  await expect(page.getByRole("row", { name: new RegExp(cripto.ticker) })).toHaveCount(0);

  await page.getByLabel("Classe de ativo: Todas").click();
  await classes.getByRole("checkbox", { name: "Ações" }).check();

  const ativosFiltro = page.getByRole("group", { name: "Ativos" });
  await page.getByText("Todos os ativos", { exact: true }).click();
  const busca = ativosFiltro.getByRole("searchbox", { name: "Pesquisar ativos" });
  await busca.fill("não existe");
  await expect(ativosFiltro.getByText("Nenhuma opção encontrada.")).toBeVisible();
  await busca.fill(brasileiros[0].ticker);
  await expect(ativosFiltro.getByRole("checkbox")).toHaveCount(1);
  await busca.fill("");
  await ativosFiltro.getByRole("button", { name: "Limpar seleção" }).click();
  await ativosFiltro.getByRole("checkbox", { name: brasileiros[0].ticker }).check();
  await ativosFiltro.getByRole("checkbox", { name: brasileiros[1].ticker }).check();
  await expect(page.getByRole("row", { name: new RegExp(brasileiros[0].ticker) })).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(brasileiros[2].ticker) })).toHaveCount(0);

  await page.getByLabel("Mercados: Brasil").click();
  await mercados.getByRole("checkbox", { name: "EUA" }).check();
  await page.getByLabel(`Ativos: ${brasileiros[0].ticker} + ${brasileiros[1].ticker}`).click();
  await ativosFiltro.getByRole("checkbox", { name: americano.ticker }).check();
  await expect(page.getByRole("row", { name: new RegExp(americano.ticker) })).toBeVisible();
  await page.getByLabel("Mercados: Brasil + EUA").click();
  await mercados.getByRole("checkbox", { name: "EUA" }).uncheck();
  await expect(page.getByRole("row", { name: new RegExp(americano.ticker) })).toHaveCount(0);
  await mercados.getByRole("checkbox", { name: "Brasil" }).uncheck();
  await expect(page.getByLabel("Classe de ativo: Todas")).toBeVisible();
  await page.getByLabel("Classe de ativo: Todas").click();
  await expect(classes.getByText("Nenhuma opção disponível.")).toBeVisible();

  await page.goto("/proventos");
  const filtrosProventos = page.getByRole("group", { name: "Mercados" });
  await page.getByText("Todos os mercados", { exact: true }).click();
  await filtrosProventos.getByRole("button", { name: "Limpar seleção" }).click();
  await filtrosProventos.getByRole("checkbox", { name: "Brasil" }).check();
  await expect(page.getByRole("row", { name: new RegExp(brasileiros[0].ticker) })).toBeVisible();
  await page.getByLabel("Classe de ativo: Todas").click();
  await page.getByRole("group", { name: "Classe de ativo" }).getByRole("checkbox", { name: "Ações" }).check();

  await page.getByRole("button", { name: "Matriz mensal" }).click();
  await expect(page.getByLabel("Mercados: Brasil")).toBeVisible();
  await expect(page.getByLabel("Classe de ativo: Ações")).toBeVisible();
  await page.getByRole("button", { name: "Agenda e projeção" }).click();
  await expect(page.getByLabel("Mercados: Brasil")).toBeVisible();
  await expect(page.getByLabel("Classe de ativo: Ações")).toBeVisible();
});
