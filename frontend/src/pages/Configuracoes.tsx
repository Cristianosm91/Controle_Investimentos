import { SeletorPesquisavel } from "../components/SeletorPesquisavel";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { AtivosPersonalizados } from "../components/config/AtivosPersonalizados";
import { Aparencia } from "../components/config/Aparencia";
import { useExclusaoEmLote } from "../components/ExclusaoEmLote";
import { BackupConfig } from "../components/config/Backup";
import { Carteiras } from "../components/config/Carteiras";
import { Corretoras } from "../components/config/Corretoras";
import { ClassesAtivos } from "../components/config/ClassesAtivos";
import { EstrategiasBooks } from "../components/config/EstrategiasBooks";
import { ExclusaoInvestidor } from "../components/config/ExclusaoInvestidor";
import { Importacoes } from "../components/config/Importacoes";
import { ImpostoRendaConfig } from "../components/config/ImpostoRenda";
import { MetasMetodologiasConfig } from "../components/config/MetasMetodologias";
import { Parametros } from "../components/config/Parametros";
import { QualidadeDados } from "../components/config/QualidadeDados";
import { SaudeDados } from "../components/config/SaudeDados";
import { PainelAtualizacoes } from "../components/PainelAtualizacoes";
import { useInvestidor } from "../InvestidorContext";
import type { Investidor } from "../tipos";

const SECOES = [
  { id: "aparencia", rotulo: "Aparência" },
  { id: "investidores", rotulo: "Investidores" },
  { id: "corretoras", rotulo: "Corretoras" },
  { id: "estrategias", rotulo: "Estratégias & Books" },
  { id: "metas-metodologias", rotulo: "Metas ARCA e KRAKEN" },
  { id: "carteiras", rotulo: "Carteiras" },
  { id: "ativos", rotulo: "Ativos personalizados" },
  { id: "classes-ativos", rotulo: "Classes dos ativos" },
  { id: "parametros", rotulo: "Parâmetros" },
  { id: "ir", rotulo: "Imposto de renda" },
  { id: "qualidade", rotulo: "Qualidade dos dados" },
  { id: "saude", rotulo: "Saúde dos dados" },
  { id: "importacoes", rotulo: "Importações" },
  { id: "atualizacoes", rotulo: "Atualizações" },
  { id: "backup", rotulo: "Backup" },
] as const;

type SecaoId = (typeof SECOES)[number]["id"];

const GRUPOS_SECOES: { titulo: string; secoes: readonly SecaoId[] }[] = [
  { titulo: "Aparência", secoes: ["aparencia"] },
  { titulo: "Investimentos", secoes: ["investidores", "corretoras", "carteiras", "estrategias", "metas-metodologias", "ativos", "classes-ativos"] },
  { titulo: "Dados", secoes: ["saude", "importacoes", "qualidade"] },
  { titulo: "Fiscal", secoes: ["ir"] },
  { titulo: "Sistema", secoes: ["parametros", "atualizacoes", "backup"] },
];

interface FormInvestidor {
  id?: number;
  nome: string;
  cpf: string;
  grupo_id: string;
  cor: string;
  ativo: boolean;
}

const VAZIO: FormInvestidor = { nome: "", cpf: "", grupo_id: "", cor: "#2563eb", ativo: true };

function Investidores() {
  const { investidores, grupos, selecionados, setSelecionados } = useInvestidor();
  const cliente = useQueryClient();
  const [form, setForm] = useState<FormInvestidor>(VAZIO);
  const [novoGrupo, setNovoGrupo] = useState("");
  const [excluindoCompleto, setExcluindoCompleto] = useState<Investidor | null>(null);
  const [avisoExclusao, setAvisoExclusao] = useState<string | null>(null);
  const recarregar = () => {
    cliente.invalidateQueries({ queryKey: ["investidores"] });
    cliente.invalidateQueries({ queryKey: ["grupos"] });
  };

  const salvar = useMutation({
    mutationFn: (f: FormInvestidor) => {
      const corpo = { nome: f.nome, cpf: f.cpf || null, grupo_id: f.grupo_id ? Number(f.grupo_id) : null, cor: f.cor, ativo: f.ativo };
      return f.id ? api.put(`/investidores/${f.id}`, corpo) : api.post("/investidores", corpo);
    },
    onSuccess: () => {
      setForm(VAZIO);
      recarregar();
    },
  });
  const excluir = useMutation({ mutationFn: (id: number) => api.del(`/investidores/${id}`), onSuccess: recarregar });
  const criarGrupo = useMutation({
    mutationFn: (nome: string) => api.post("/grupos", { nome }),
    onSuccess: () => {
      setNovoGrupo("");
      recarregar();
    },
  });
  const excluirGrupo = useMutation({ mutationFn: (id: number) => api.del(`/grupos/${id}`), onSuccess: recarregar });
  const selecaoInvestidores = useExclusaoEmLote({
    itens: investidores,
    chave: (i) => i.id,
    remover: (id) => api.del(`/investidores/${id}`),
    titulo: "investidores",
    consulta: "investidores",
    aposExcluir: recarregar,
  });
  const selecaoGrupos = useExclusaoEmLote({
    itens: grupos,
    chave: (g) => g.id,
    remover: (id) => api.del(`/grupos/${id}`),
    titulo: "grupos",
    consulta: "grupos",
    aposExcluir: recarregar,
  });

  const editar = (i: Investidor) =>
    setForm({ id: i.id, nome: i.nome, cpf: "", grupo_id: i.grupo_id ? String(i.grupo_id) : "", cor: i.cor, ativo: i.ativo });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    salvar.mutate(form);
  };

  const erro = salvar.error ?? excluir.error ?? criarGrupo.error ?? excluirGrupo.error;

  return (
    <>
      <h2>Investidores</h2>
      <p className="sutil">
        Cada investidor tem posições, preço médio e IR próprios (por CPF). O seletor no topo filtra todas as páginas.
      </p>
      {erro && <div className="erro">{(erro as Error).message}</div>}
      {avisoExclusao && (
        <div className="aviso" role="status">
          {avisoExclusao}
        </div>
      )}
      {excluindoCompleto && (
        <ExclusaoInvestidor
          investidor={excluindoCompleto}
          aoFechar={() => setExcluindoCompleto(null)}
          aoExcluir={(resultado) => {
            const removido = excluindoCompleto;
            setExcluindoCompleto(null);
            if (form.id === removido.id) setForm(VAZIO);
            setSelecionados(selecionados.filter((id) => id !== removido.id));
            setAvisoExclusao(
              `${removido.nome} foi excluído com todos os dados. Backup criado antes da exclusão: ${resultado.backup}`,
            );
            // A prévia do investidor removido responderia 404: descarta antes de recarregar o restante.
            cliente.removeQueries({ queryKey: ["investidor-exclusao", removido.id] });
            cliente.invalidateQueries();
          }}
        />
      )}
      {selecaoInvestidores.acoes}

      <div className="tabela-container">
        <table className="tabela compacta">
          <thead>
            <tr>
              <th />
              <th>Nome</th>
              <th>CPF</th>
              <th>Grupo</th>
              <th>Situação</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {investidores.map((i) => (
              <tr key={i.id}>
                <td>{selecaoInvestidores.checkbox(i.id)}</td>
                <td>
                  <span className="bolinha" style={{ background: i.cor }} /> {i.nome}
                </td>
                <td>{i.cpf_mascarado ?? "—"}</td>
                <td>{grupos.find((g) => g.id === i.grupo_id)?.nome ?? "—"}</td>
                <td>{i.ativo ? "Ativo" : "Inativo"}</td>
                <td className="num">
                  <button className="link" onClick={() => editar(i)}>
                    Editar
                  </button>
                  <button
                    className="link perigo"
                    onClick={() => confirm(`Excluir ${i.nome}?`) && excluir.mutate(i.id)}
                  >
                    Excluir
                  </button>
                  <button
                    className="link perigo"
                    title="Exclui o investidor e todos os lançamentos e dados vinculados, após criar um backup"
                    onClick={() => {
                      setAvisoExclusao(null);
                      setExcluindoCompleto(i);
                    }}
                  >
                    Excluir com todos os dados
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form className="formulario" onSubmit={enviar}>
        <h3>{form.id ? "Editar investidor" : "Novo investidor"}</h3>
        <label>
          Nome
          <input required maxLength={80} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
        </label>
        <label>
          CPF {form.id && <small className="sutil">(em branco = manter)</small>}
          <input inputMode="numeric" maxLength={14} value={form.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} />
        </label>
        <label>
          Grupo
          <SeletorPesquisavel value={form.grupo_id} onChange={(e) => setForm({ ...form, grupo_id: e.target.value })}>
            <option value="">—</option>
            {grupos.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nome}
              </option>
            ))}
          </SeletorPesquisavel>
        </label>
        <label>
          Cor
          <input type="color" value={form.cor} onChange={(e) => setForm({ ...form, cor: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} />
          Ativo
        </label>
        <div className="acoes">
          <button type="submit" disabled={salvar.isPending}>
            Salvar
          </button>
          {form.id && (
            <button type="button" className="secundario" onClick={() => setForm(VAZIO)}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <h2>Grupos</h2>
      <p className="sutil">Agrupam investidores (ex.: Família) para seleção rápida no topo.</p>
      {selecaoGrupos.acoes}
      <div className="etiquetas">
        {grupos.map((g) => (
          <span key={g.id} className="etiqueta">
            {selecaoGrupos.checkbox(g.id)}
            {g.nome}
            <button
              className="link perigo"
              onClick={() => confirm(`Excluir o grupo ${g.nome}?`) && excluirGrupo.mutate(g.id)}
              aria-label={`Excluir ${g.nome}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <form
        className="linha-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (novoGrupo.trim()) criarGrupo.mutate(novoGrupo.trim());
        }}
      >
        <input
          placeholder="Novo grupo"
          aria-label="Nome do novo grupo"
          maxLength={60}
          value={novoGrupo}
          onChange={(e) => setNovoGrupo(e.target.value)}
        />
        <button type="submit">Adicionar</button>
      </form>
    </>
  );
}

export function Configuracoes() {
  const [params, setParams] = useSearchParams();
  const inicial = SECOES.find((s) => s.id === params.get("secao"))?.id ?? "investidores";
  const [secao, setSecao] = useState<SecaoId>(inicial);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => setSecao(inicial), [inicial]);

  // No celular as seções viram uma faixa com rolagem horizontal: centraliza a seção ativa.
  useEffect(() => {
    const faixa = nav.current;
    const ativo = faixa?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!faixa || !ativo || faixa.scrollWidth <= faixa.clientWidth) return;
    const caixaFaixa = faixa.getBoundingClientRect();
    const caixaAtivo = ativo.getBoundingClientRect();
    faixa.scrollLeft += caixaAtivo.left - caixaFaixa.left - (caixaFaixa.width - caixaAtivo.width) / 2;
  }, [secao]);
  const conteudo: Record<SecaoId, JSX.Element> = {
    aparencia: <Aparencia />,
    investidores: <Investidores />,
    corretoras: <Corretoras />,
    estrategias: <EstrategiasBooks />,
    "metas-metodologias": <MetasMetodologiasConfig />,
    carteiras: <Carteiras />,
    ativos: <AtivosPersonalizados />,
    "classes-ativos": <ClassesAtivos />,
    parametros: <Parametros />,
    ir: <ImpostoRendaConfig />,
    qualidade: <QualidadeDados />,
    saude: <SaudeDados />,
    importacoes: <Importacoes />,
    atualizacoes: <PainelAtualizacoes />,
    backup: <BackupConfig />,
  };

  return (
    <section>
      <h1>Configurações</h1>
      <div className="configuracoes-layout">
        <nav className="configuracoes-nav" aria-label="Seções de configurações" ref={nav}>
          {GRUPOS_SECOES.map((grupo) => (
            <section key={grupo.titulo} className="configuracoes-grupo">
              <h2>{grupo.titulo}</h2>
              {grupo.secoes.map((id) => {
                const s = SECOES.find((item) => item.id === id)!;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={s.id === secao ? "configuracoes-item ativo" : "configuracoes-item"}
                    aria-current={s.id === secao ? "page" : undefined}
                    onClick={() => {
                      setSecao(s.id);
                      const novos = new URLSearchParams(params);
                      novos.set("secao", s.id);
                      setParams(novos);
                    }}
                  >
                    {s.rotulo}
                  </button>
                );
              })}
            </section>
          ))}
        </nav>
        <div className="configuracoes-conteudo">{conteudo[secao]}</div>
      </div>
    </section>
  );
}
