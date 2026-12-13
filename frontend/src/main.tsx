import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Layout, PAGINAS } from "./components/Layout";
import { LimiteErro } from "./components/LimiteErro";
import { ProvedorInvestidor } from "./InvestidorContext";
import "./estilo.css";

const Alocacao = lazy(() => import("./pages/Alocacao").then((m) => ({ default: m.Alocacao })));
const Aluguel = lazy(() => import("./pages/Aluguel").then((m) => ({ default: m.Aluguel })));
const Caixa = lazy(() => import("./pages/Caixa").then((m) => ({ default: m.Caixa })));
const Conciliacao = lazy(() => import("./pages/Conciliacao").then((m) => ({ default: m.Conciliacao })));
const Configuracoes = lazy(() => import("./pages/Configuracoes").then((m) => ({ default: m.Configuracoes })));
const Cripto = lazy(() => import("./pages/Cripto").then((m) => ({ default: m.Cripto })));
const EmConstrucao = lazy(() => import("./pages/EmConstrucao").then((m) => ({ default: m.EmConstrucao })));
const ImpostoRenda = lazy(() => import("./pages/ImpostoRenda").then((m) => ({ default: m.ImpostoRenda })));
const Metas = lazy(() => import("./pages/Metas").then((m) => ({ default: m.Metas })));
const Operacoes = lazy(() => import("./pages/Operacoes").then((m) => ({ default: m.Operacoes })));
const Portfolio = lazy(() => import("./pages/Portfolio").then((m) => ({ default: m.Portfolio })));
const Proventos = lazy(() => import("./pages/Proventos").then((m) => ({ default: m.Proventos })));
const Radar = lazy(() => import("./pages/Radar").then((m) => ({ default: m.Radar })));
const RendaFixa = lazy(() => import("./pages/RendaFixa").then((m) => ({ default: m.RendaFixa })));
const Rentabilidade = lazy(() => import("./pages/Rentabilidade").then((m) => ({ default: m.Rentabilidade })));
const Relatorios = lazy(() => import("./pages/Relatorios").then((m) => ({ default: m.Relatorios })));
const Resumo = lazy(() => import("./pages/Resumo").then((m) => ({ default: m.Resumo })));
const StatusAtivo = lazy(() => import("./pages/StatusAtivo").then((m) => ({ default: m.StatusAtivo })));
const Valuation = lazy(() => import("./pages/Valuation").then((m) => ({ default: m.Valuation })));
const ValuationsSalvos = lazy(() => import("./pages/ValuationsSalvos").then((m) => ({ default: m.ValuationsSalvos })));

const cliente = new QueryClient({
  defaultOptions: { queries: { staleTime: 2 * 60_000, refetchOnWindowFocus: false, retry: 1 } },
});

const prontas: Record<string, JSX.Element> = {
  "/": <Resumo />,
  "/portfolio": <Portfolio />,
  "/dashboard": <Rentabilidade />,
  "/conciliacao": <Conciliacao />,
  "/operacoes": <Operacoes />,
  "/proventos": <Proventos />,
  "/aluguel": <Aluguel />,
  "/renda-fixa": <RendaFixa />,
  "/caixa": <Caixa />,
  "/relatorios": <Relatorios />,
  "/alocacao": <Alocacao />,
  "/metas": <Metas />,
  "/radar": <Radar />,
  "/ir": <ImpostoRenda />,
  "/status": <StatusAtivo />,
  "/novo-valuation": <Valuation />,
  "/meus-valuations": <ValuationsSalvos />,
  "/cripto": <Cripto />,
};

function RedirecionarValuation({ destino }: { destino: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${destino}${search}${hash}`} replace />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LimiteErro>
      <QueryClientProvider client={cliente}>
        <ProvedorInvestidor>
          <BrowserRouter>
            <Suspense fallback={<div className="carregando">Carregando...</div>}>
              <Routes>
              <Route element={<Layout />}>
                <Route path="/valuation" element={<RedirecionarValuation destino="/novo-valuation" />} />
                <Route path="/valuations-salvos" element={<RedirecionarValuation destino="/meus-valuations" />} />
                {PAGINAS.map((p) => (
                  <Route
                    key={p.caminho}
                    path={p.caminho}
                    element={<LimiteErro key={p.caminho}>{prontas[p.caminho] ?? <EmConstrucao titulo={p.rotulo} />}</LimiteErro>}
                  />
                ))}
                <Route
                  path="/configuracoes"
                  element={
                    <LimiteErro key="/configuracoes">
                      <Configuracoes />
                    </LimiteErro>
                  }
                />
                <Route path="*" element={<EmConstrucao titulo="Página não encontrada" />} />
              </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ProvedorInvestidor>
      </QueryClientProvider>
    </LimiteErro>
  </StrictMode>,
);
