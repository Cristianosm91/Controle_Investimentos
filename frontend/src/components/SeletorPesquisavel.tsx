import { Children, Fragment, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface OpcaoProps {
  value?: string | number;
  label?: string;
  disabled?: boolean;
  children?: ReactNode;
}

interface Opcao {
  valor: string;
  rotulo: string;
  desabilitada: boolean;
}

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "list" | "value" | "onChange" | "defaultValue" | "name"> {
  value?: string | number | null;
  name?: string;
  onChange?: (evento: { target: { value: string } }) => void;
  children: ReactNode;
}

const ERRO_OPCAO = "Selecione uma opção da lista.";

function textoDoNo(no: ReactNode): string {
  if (typeof no === "string" || typeof no === "number") return String(no);
  if (Array.isArray(no)) return no.map(textoDoNo).join("");
  if (isValidElement<OpcaoProps>(no)) return textoDoNo(no.props.children);
  return "";
}

function extrairOpcoes(children: ReactNode, grupo?: string): Opcao[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<OpcaoProps>(child)) return [];
    if (child.type === Fragment) return extrairOpcoes(child.props.children, grupo);
    if (child.type === "optgroup") return extrairOpcoes(child.props.children, child.props.label);
    if (child.type !== "option") return [];

    const texto = child.props.label ?? textoDoNo(child.props.children);
    return [{
      valor: String(child.props.value ?? texto),
      rotulo: grupo ? `${grupo} — ${texto}` : texto,
      desabilitada: child.props.disabled ?? false,
    }];
  });
}

function normalizar(texto: string): string {
  return texto.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

export function SeletorPesquisavel({ children, value, name, onChange, onBlur, className, required, disabled, form, ...props }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const opcoes = useMemo(() => extrairOpcoes(children), [children]);
  const rotulos = useMemo(() => {
    const contagem = new Map<string, number>();
    for (const opcao of opcoes) contagem.set(opcao.rotulo, (contagem.get(opcao.rotulo) ?? 0) + 1);
    return opcoes.map((opcao, indice) => ({
      ...opcao,
      texto: contagem.get(opcao.rotulo)! > 1 ? `${opcao.rotulo} (${opcao.valor || indice + 1})` : opcao.rotulo,
    }));
  }, [opcoes]);
  const valor = String(value ?? "");
  const selecionada = rotulos.find((opcao) => opcao.valor === valor);
  const [texto, setTexto] = useState(selecionada?.texto ?? "");
  const [aberto, setAberto] = useState(false);
  const [digitando, setDigitando] = useState(false);
  const [indiceAtivo, setIndiceAtivo] = useState(-1);
  const [posicao, setPosicao] = useState<{ left: number; top: number; width: number; maxHeight: number }>();
  const busca = digitando ? normalizar(texto.trim()) : "";
  const filtradas = rotulos.filter((opcao) => !opcao.desabilitada && (!busca || normalizar(opcao.texto).includes(busca)));

  useLayoutEffect(() => {
    if (!digitando) setTexto(selecionada?.texto ?? "");
    input.current?.setCustomValidity(required && (!selecionada || selecionada.valor === "") ? ERRO_OPCAO : "");
  }, [digitando, required, selecionada?.texto, selecionada?.valor]);

  useEffect(() => {
    setIndiceAtivo(-1);
  }, [texto]);

  useEffect(() => {
    if (!aberto || !input.current) return;
    const posicionar = () => {
      const retangulo = input.current?.getBoundingClientRect();
      if (!retangulo) return;
      const abaixo = window.innerHeight - retangulo.bottom - 8;
      const acima = retangulo.top - 8;
      const maxHeight = Math.max(80, Math.min(280, Math.max(abaixo, acima)));
      const abrirAbaixo = abaixo >= Math.min(180, acima);
      setPosicao({
        left: retangulo.left,
        top: abrirAbaixo ? retangulo.bottom + 4 : Math.max(4, retangulo.top - maxHeight - 4),
        width: retangulo.width,
        maxHeight,
      });
    };
    posicionar();
    window.addEventListener("resize", posicionar);
    window.addEventListener("scroll", posicionar, true);
    return () => {
      window.removeEventListener("resize", posicionar);
      window.removeEventListener("scroll", posicionar, true);
    };
  }, [aberto, filtradas.length]);

  const escolher = (opcao: Opcao & { texto: string }) => {
    setTexto(opcao.texto);
    setAberto(false);
    setDigitando(false);
    setIndiceAtivo(-1);
    input.current?.setCustomValidity(required && opcao.valor === "" ? ERRO_OPCAO : "");
    onChange?.({ target: { value: opcao.valor } });
  };

  const alterarTexto = (novoTexto: string) => {
    setTexto(novoTexto);
    setAberto(true);
    setDigitando(true);
    const mantendoSelecao = novoTexto === selecionada?.texto;
    input.current?.setCustomValidity(!mantendoSelecao || (required && (!selecionada || selecionada.valor === ""))
      ? ERRO_OPCAO
      : "");
  };

  const perderFoco = (evento: FocusEvent<HTMLInputElement>) => {
    if (texto !== selecionada?.texto) {
      setTexto(selecionada?.texto ?? "");
      input.current?.setCustomValidity(required && (!selecionada || selecionada.valor === "") ? ERRO_OPCAO : "");
    }
    setAberto(false);
    setDigitando(false);
    onBlur?.(evento);
  };

  const navegar = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
      evento.preventDefault();
      setAberto(true);
      if (filtradas.length) {
        setIndiceAtivo((atual) => evento.key === "ArrowDown"
          ? (atual + 1) % filtradas.length
          : (atual <= 0 ? filtradas.length - 1 : atual - 1));
      }
    } else if (evento.key === "Enter" && aberto && filtradas.length) {
      evento.preventDefault();
      escolher(filtradas[indiceAtivo >= 0 ? indiceAtivo : 0]);
    } else if (evento.key === "Escape") {
      setTexto(selecionada?.texto ?? "");
      input.current?.setCustomValidity(required && (!selecionada || selecionada.valor === "") ? ERRO_OPCAO : "");
      setAberto(false);
      setDigitando(false);
      setIndiceAtivo(-1);
    }
  };

  return (
    <div className="seletor-pesquisavel-conteiner">
      <input
        {...props}
        ref={input}
        type="text"
        value={texto}
        required={required}
        disabled={disabled}
        form={form}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={`${id}-opcoes`}
        aria-activedescendant={aberto && indiceAtivo >= 0 ? `${id}-opcao-${indiceAtivo}` : undefined}
        className={["seletor-pesquisavel", className].filter(Boolean).join(" ")}
        onFocus={(evento) => {
          setAberto(true);
          evento.currentTarget.select();
        }}
        onClick={(evento) => {
          setAberto(true);
          evento.currentTarget.select();
        }}
        onChange={(evento) => alterarTexto(evento.target.value)}
        onKeyDown={navegar}
        onBlur={perderFoco}
      />
      {name && <input type="hidden" name={name} value={selecionada?.valor ?? ""} disabled={disabled} form={form} />}
      {aberto && !disabled && posicao && createPortal(
        <div
          id={`${id}-opcoes`}
          className="seletor-pesquisavel-lista"
          role="listbox"
          style={{ left: posicao.left, top: posicao.top, width: posicao.width, maxHeight: posicao.maxHeight }}
        >
          {filtradas.length ? filtradas.map((opcao, indice) => (
            <div
              key={`${opcao.valor}-${opcao.texto}`}
              id={`${id}-opcao-${indice}`}
              className="seletor-pesquisavel-opcao"
              role="option"
              aria-selected={indice === indiceAtivo}
              data-value={opcao.valor}
              data-label={opcao.texto}
              data-option-label={opcao.rotulo}
              onMouseDown={(evento) => evento.preventDefault()}
              onClick={() => escolher(opcao)}
            >
              {opcao.texto}
            </div>
          )) : <div className="seletor-pesquisavel-vazio" role="option" aria-disabled="true">Nenhuma opção encontrada</div>}
        </div>,
        document.body,
      )}
    </div>
  );
}
