# Estados e componentes

## Os 5 estados obrigatórios

Todo componente que exibe dado define os cinco. Escreva na especificação o que cada um mostra.

| Estado | Mostrar | Evitar | Acessibilidade |
|---|---|---|---|
| **Vazio** | Título curto + uma frase do porquê + próxima ação. Duas variantes: *sem dados ainda* (ação: criar/importar) e *filtro sem resultado* (ação: limpar filtros) | Ilustração decorativa, "Nada por aqui 😅", vazio sem ação | Texto real no DOM; foco na ação principal quando o vazio substitui a lista |
| **Carregando** | Esqueleto com o formato do conteúdo (mesmas colunas e alturas); aparece após ~300 ms; progresso real em operações longas | Spinner de tela cheia, layout que pula quando o dado chega | `aria-busy="true"` na região; texto `role="status"` oculto visualmente ("Carregando operações…") |
| **Erro** | O que falhou, o que isso afeta, botão "Tentar novamente"; dados anteriores continuam visíveis com selo "desatualizado há X"; detalhe técnico em `<details>` | "Algo deu errado", culpar o usuário, apagar a tabela ao falhar | `role="alert"` para erro novo; ID de correlação copiável |
| **Sem permissão** | O que falta, quem pode liberar, como solicitar. Mantém o contexto da página | Esconder o recurso sem explicação, reutilizar a tela de "não encontrado" | Não usar `role="alert"` (não é falha transitória); texto claro no título |
| **Overflow** | Texto: truncar com reticências + completo no DOM e em `title`/painel; ou quebrar linha onde a leitura exigir (descrição). Número: `white-space: nowrap`, coluna com largura mínima, rolagem horizontal no contêiner; abreviar (mil, mi) só com valor completo acessível | Cortar dígitos, deixar o número quebrar em duas linhas, rolagem da página inteira | Contêiner rolável com `tabindex="0"`, `role="region"` e nome acessível |

**Estados extras quando couber:** parcial (algumas fontes falharam), desatualizado (cotação antiga), offline, somente leitura, selecionado em lote, validação de campo.

**Valores especiais:** zero (`0,00`), ausente (`—`, nunca `0`), negativo (sinal `−` explícito, cor é reforço), muito grande, data inválida.

## Tabela de dados

- `<table>` com `<caption>` (pode ser `sr-only`), `<th scope="col">`, `<th scope="row">` quando a primeira coluna identifica a linha.
- Cabeçalho fixo (`position: sticky`), linha de 28–36 px, padding de 6×12 px, `line-height` 1.3.
- Numéricas à direita com `tabular-nums`; texto à esquerda; datas em formato único.
- Ordenação: `aria-sort` no `<th>` ativo; botão dentro do cabeçalho.
- Ações por linha: no máximo 1–2 visíveis, o resto em menu. Ação destrutiva nunca é a primeira.
- Totais em `<tfoot>`. Paginação ou rolagem virtual para volume alto; mostrar "1–50 de 1.284".
- Mobile: priorize colunas (ocultar as secundárias) ou troque por lista de linhas com título + 2 valores.

## Formulário longo

- Uma coluna; rótulo acima do campo, sempre visível (placeholder não substitui rótulo).
- Agrupe por relação (`<fieldset>`/`<legend>`); ordem segue a ordem mental da tarefa.
- Valide ao sair do campo e ao enviar; erro junto do campo com `aria-describedby` e resumo no topo ao enviar.
- Ações no rodapé fixo: primária à esquerda do bloco ("Salvar"), secundária ("Cancelar") em estilo mais leve.
- Preserve o que o usuário digitou ao falhar; avise antes de sair com alterações não salvas.
- Campo monetário/numérico: `inputmode="decimal"`, máscara que não atrapalha a digitação, aceite vírgula.

## Painel de métricas (KPI)

- A métrica principal é maior e fica primeiro; as demais são menores. Larguras refletem importância.
- Cada métrica: rótulo, valor (`tabular-nums`), comparação ou variação com sinal e período.
- Sem ícone decorativo, sem cartão por métrica quando uma linha com divisórias resolve.
- Estados: valor ausente (`—` + motivo), carregando (esqueleto do número), desatualizado (hora da última leitura).

## Log / dado técnico

- Fonte monoespaçada, altura de linha fixa, timestamp com `tabular-nums`, nível com texto + símbolo.
- Filtro por nível e busca; copiar linha; quebra de linha opcional; "seguir fim" ligável.
- Rolagem virtual a partir de milhares de linhas; mostrar contagem filtrada × total.
- Nunca exibir segredo ou dado pessoal sem mascarar.

## Diálogo de confirmação destrutiva

- Título com a ação e o objeto ("Excluir 3 operações?"); corpo com a consequência e se é reversível.
- Botão destrutivo com o verbo da ação, nunca "OK"; foco inicial no botão seguro ("Cancelar").
- Para ação irreversível e de grande impacto, exigir digitar o nome do objeto.
- `role="dialog"` + `aria-modal`, foco preso e devolvido ao fechar, `Esc` cancela.

## Barra de filtros

- Uma única barra acima da tabela; filtros mais usados à esquerda; "Limpar" visível quando há filtro ativo.
- Mostrar os filtros aplicados e a contagem de resultados; manter o estado na URL quando possível.
