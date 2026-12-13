import { useState } from "react";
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
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  function escolher(modo: Modo, id: string) {
    setMensagem("");
    setErro("");
    const nome = modo === "light" ? themes.light[id as TemaClaro].nome : themes.dark[id as TemaEscuro].nome;
    try {
      salvarAparencia({
        lightTheme: modo === "light" ? id as TemaClaro : preferencias.lightTheme,
        darkTheme: modo === "dark" ? id as TemaEscuro : preferencias.darkTheme,
        activeMode: modo,
      });
      setMensagem(`Tema ${nome} aplicado.`);
    } catch (falha) {
      console.warn("Não foi possível salvar as preferências de aparência.", falha);
      setErro("Não foi possível salvar. Permita o armazenamento local no navegador e tente novamente.");
    }
  }

  return (
    <section>
      <h2>Personalização de temas</h2>
      <p className="sutil">Escolha um tema para aplicá-lo em toda a aplicação. Use o botão de sol ou lua no topo para alternar entre o tema claro e o escuro.</p>
      {(["light", "dark"] as const).map((modo) => (
        <fieldset className="aparencia-campo" key={modo}>
          <legend>Tema {modo === "light" ? "claro" : "escuro"} padrão</legend>
          <div className="aparencia-temas">
            {Object.entries(themes[modo]).map(([id, paleta]) => {
              const marcado = id === (modo === "light" ? preferencias.lightTheme : preferencias.darkTheme);
              return (
                <label className="aparencia-opcao" key={id}>
                  <span className="aparencia-nome">
                    <input type="radio" name={`tema-${modo}`} aria-label={paleta.nome} value={id} checked={marcado} onChange={() => escolher(modo, id)} />
                    {paleta.nome}
                  </span>
                  <Miniatura modo={modo} paleta={paleta} />
                  {paleta.descricao && <span className="aparencia-descricao">{paleta.descricao}</span>}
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
      <p className="sutil" role="status">{mensagem}</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </section>
  );
}
