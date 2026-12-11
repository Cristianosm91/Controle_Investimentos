import { useEffect, useState, type FormEvent } from "react";
import { estiloTema, salvarAparencia, themes, useAparencia, type Modo, type Paleta, type TemaClaro, type TemaEscuro } from "../../temas";

function Miniatura({ modo, paleta }: { modo: Modo; paleta: Paleta }) {
  return (
    <div className="aparencia-miniatura" style={estiloTema(paleta, modo)} aria-hidden="true">
      <div className="aparencia-mini-menu"><i /><i /><i /><i /></div>
      <div className="aparencia-mini-conteudo">
        <div className="aparencia-mini-topo" />
        <div className="aparencia-mini-cards"><i /><i /><i /></div>
        <div className="aparencia-mini-grafico" />
      </div>
    </div>
  );
}

export function Aparencia() {
  const { preferencias } = useAparencia();
  const [claro, setClaro] = useState(preferencias.lightTheme);
  const [escuro, setEscuro] = useState(preferencias.darkTheme);
  const [previa, setPrevia] = useState<Modo>(preferencias.activeMode);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    setClaro(preferencias.lightTheme);
    setEscuro(preferencias.darkTheme);
  }, [preferencias.lightTheme, preferencias.darkTheme]);

  function salvar(e: FormEvent) {
    e.preventDefault();
    setMensagem("");
    setErro("");
    try {
      salvarAparencia({ lightTheme: claro, darkTheme: escuro, activeMode: preferencias.activeMode });
      setMensagem("Preferências de aparência salvas.");
    } catch (falha) {
      console.warn("Não foi possível salvar as preferências de aparência.", falha);
      setErro("Não foi possível salvar. Permita o armazenamento local no navegador e tente novamente.");
    }
  }

  const paletaPrevia = previa === "light" ? themes.light[claro] : themes.dark[escuro];
  return (
    <form onSubmit={salvar}>
      <h2>Personalização de temas</h2>
      <p className="sutil">Escolha os temas utilizados nos modos claro e escuro da aplicação.</p>
      {(["light", "dark"] as const).map((modo) => (
        <fieldset className="aparencia-campo" key={modo}>
          <legend>Tema {modo === "light" ? "claro" : "escuro"} padrão</legend>
          <div className="aparencia-temas">
            {Object.entries(themes[modo]).map(([id, paleta]) => {
              const marcado = id === (modo === "light" ? claro : escuro);
              return (
                <label className="aparencia-opcao" key={id}>
                  <span className="aparencia-nome">
                    <input type="radio" name={`tema-${modo}`} aria-label={paleta.nome} value={id} checked={marcado} onChange={() => {
                      if (modo === "light") setClaro(id as TemaClaro);
                      else setEscuro(id as TemaEscuro);
                      setPrevia(modo);
                      setMensagem("");
                    }} />
                    {paleta.nome}
                  </span>
                  <Miniatura modo={modo} paleta={paleta} />
                  <span className="aparencia-paleta" aria-hidden="true">
                    {[paleta.background, paleta.surface, paleta.sidebar, paleta.text, paleta.accent].map((cor, i) => <span key={i} style={{ background: cor }} />)}
                  </span>
                  <span className="aparencia-selecionado">{marcado ? "Selecionado" : "\u00a0"}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="aparencia-previa" aria-label="Pré-visualização do tema">
        <h3>Pré-visualização: {paletaPrevia.nome}</h3>
        <Miniatura modo={previa} paleta={paletaPrevia} />
        <p className="sutil">A prévia não altera a aplicação. Salve para aplicar o tema do modo ativo.</p>
      </div>
      <div className="acoes">
        <button type="submit">Salvar preferências</button>
        <span className="sutil" role="status">{mensagem}</span>
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </form>
  );
}
