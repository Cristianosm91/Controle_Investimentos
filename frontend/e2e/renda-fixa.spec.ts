import { expect, selecionarOpcaoPesquisavel, semear, test, tickerFicticio } from "./apoio";

test.describe("Renda fixa", () => {
  test("aplicar em CDB pelo modelo, conferir a quantidade e resgatar com IR editado", async ({ page, request }) => {
    const investidor = await semear.investidor(request);
    const ticker = tickerFicticio();

    await page.goto("/renda-fixa");
    await page.getByRole("button", { name: "Nova aplicação" }).click();
    const nova = page.getByRole("dialog", { name: "Nova aplicação em renda fixa" });
    await nova.getByRole("tab", { name: "CDB, LCI, LCA e outros" }).click();
    await nova.getByRole("button", { name: "CDB prefixado" }).click();
    await nova.getByRole("textbox", { name: /Emissor/ }).fill("Banco E2E");
    await nova.getByRole("textbox", { name: /Código/ }).fill(ticker);
    await selecionarOpcaoPesquisavel(page, nova.getByRole("combobox", { name: "Investidor" }), String(investidor.id));
    await nova.getByRole("textbox", { name: "Data da aplicação" }).fill("02/01/2025");
    await nova.getByRole("spinbutton", { name: "Valor aplicado (R$)" }).fill("1000");
    await nova.getByRole("button", { name: "Confirmar aplicação" }).click();
    await expect(nova).toHaveCount(0);

    const linha = page.getByRole("row", { name: new RegExp(`^${ticker}`) });
    await expect(linha).toContainText("1.000 cota(s)");
    await expect(linha).toContainText("Prefixado 12,00% a.a.");

    await linha.getByRole("button", { name: "Conferir" }).click();
    const conferir = page.getByRole("dialog", { name: `Conferir ${ticker}` });
    await conferir.getByRole("spinbutton", { name: /Quantidade no seu extrato/ }).fill("1000");
    await expect(conferir.getByText(/diferença para o extrato: nenhuma/)).toBeVisible();
    await conferir.getByRole("button", { name: "Fechar", exact: true }).last().click();

    await linha.getByRole("button", { name: "Resgatar" }).click();
    const resgate = page.getByRole("dialog", { name: `Resgatar ${ticker}` });
    await resgate.getByRole("spinbutton", { name: /Quantidade de cotas/ }).fill("400");
    const ir = resgate.getByRole("spinbutton", { name: "IR retido (R$)" });
    await expect(ir).not.toHaveValue("");
    await ir.fill("12.34");
    await expect(resgate.getByText("editado por você")).toBeVisible();
    await resgate.getByRole("button", { name: "Confirmar resgate" }).click();
    await expect(resgate).toHaveCount(0);
    await expect(linha).toContainText("600 cota(s)");

    const operacoes = await (await request.get(`/api/operacoes?investidores=${investidor.id}`)).json();
    const venda = operacoes.itens.find((o: { evento: string }) => o.evento === "V");
    expect(venda).toMatchObject({ quantidade: -400, irrf: 12.34 });
  });
});
