---
name: ux-produto-real
description: Orienta o design e a implementação de interfaces web/desktop com estética autêntica de produto real, sem os padrões genéricos de IA (gradientes roxo/azul/neon, glow, glassmorphism, cards gigantes com 3 bullets, hero vazio, sombras pesadas, raio arredondado uniforme). Exige contexto, restrições de domínio, tokens semânticos e estados (vazio, carregando, erro, sem permissão, overflow) antes de propor UI. Use SEMPRE que o pedido envolver criar, revisar, redesenhar ou auditar telas, dashboards, tabelas, formulários, logs, painéis, componentes React/HTML/CSS, protótipos, mockups ou landing pages, ou frases como "melhorar o visual", "deixar mais profissional", "sem cara de IA", mesmo sem citar UX ou design. Não define paleta de cores; usa a do projeto ou de outra skill.
---

# UX de produto real

Interface é ferramenta de trabalho. A estética vem de clareza, consistência e restrição, não de efeito. Esta skill define **como decidir e construir**; **não define paleta de cores**. Os valores de cor vêm do projeto ou de outra skill de paletas. Esta skill só exige que existam como papéis semânticos (tokens).

**Precedência:** convenções já existentes no projeto (tokens, componentes, tipografia) vencem qualquer regra daqui. Leia a UI e o código atuais antes de propor algo novo.

## Fluxo

1. **Ler o que existe**: telas, CSS/tokens, componentes, prints. Reaproveite o que já funciona.
2. **Reunir os 4 insumos** (próxima seção). Sem eles, não desenhe.
3. **Entregar na ordem fixa** de "Formato de saída".
4. **Auditar antes de entregar**: rode `scripts/auditar_ui.py` e percorra `references/checklist-auditoria.md`.

## Insumos exigidos antes de propor UI

| # | Insumo | O que precisa estar claro |
|---|---|---|
| 1 | **Contexto e tarefa principal** | Quem usa, o que resolve **em 5 segundos** ao abrir a tela, qual decisão ou ação vem depois. Se não couber em uma frase, a tela ainda não está definida. |
| 2 | **Restrições de domínio** | Mobile × desktop (e DPI/escala), tipo de dado (financeiro, logs, formulário longo), volume de linhas, frequência de uso, idioma e formatos (pt-BR), stack, acessibilidade. |
| 3 | **Tokens mínimos** | Papéis: superfície, texto, borda, ação primária, feedback/erro. Use os do projeto; se não houver, crie os **nomes** com `references/tokens.css` e deixe os valores para a paleta. |
| 4 | **Estados obrigatórios** | Para todo componente que mostra dado: **vazio**, **carregando**, **erro**, **sem permissão** e **overflow** de texto/número. "Não se aplica" exige justificativa de uma linha. |

**Se faltar insumo:** infira do código, dos prints e do pedido, e declare as suposições em uma linha. Pergunte (uma mensagem, no máximo 3 perguntas) só quando uma suposição errada custar retrabalho grande.

## Regras anti-"cara de IA" (obrigatórias)

Proibido **por padrão**. A exceção existe só quando o pedido ou o design system do projeto a exige de forma explícita.

| Proibido por padrão | Use no lugar | Exceção aceitável |
|---|---|---|
| Gradiente roxo/azul/neon (fundo, botão, texto) | Fundo sólido; ênfase por peso, tamanho e posição | Escala contínua em gráfico; gradiente definido na marca |
| "Glow" em botão, borda ou input | Anel de foco sólido de 2px com offset (é função, não enfeite) | Nenhuma |
| Glassmorphism exagerado | Superfícies opacas; sobreposição com borda de 1px e sombra curta | Blur leve em barra fixa sobre conteúdo rolante, com contraste verificado |
| Card gigante com 3 bullets e ícone decorativo | Tabela, lista, par chave-valor; ícone só se carrega significado | Grade de recursos em página de marketing com texto específico |
| Hero vazio com ilustração abstrata | A primeira dobra mostra o produto, o dado ou a ação | Landing com captura ou demo real do produto |
| Sombras difusas pesadas | Sem sombra nas superfícies da página; sombra curta só em menu e diálogo | Nenhuma |
| Raio uniforme em tudo | Raio por papel (ver Tokens): controle < painel < sobreposição; pílula só em tag/status | Nenhuma |

Sinais extras de template: emoji como ícone, saudação genérica ("Bem-vindo de volta! 🚀"), numeração 01/02/03 em conteúdo sem sequência, rótulo em caixa-alta espaçado acima de todo título, círculo colorido atrás de cada ícone, borda lateral colorida em todo card, animação de entrada em tudo, cards de largura igual para conteúdos de pesos diferentes.

## O que fazer em vez disso

- **Separar por espaço antes de borda, borda antes de fundo, fundo antes de sombra.** Nessa ordem de preferência.
- **Superfícies neutras e opacas**, borda de 1px sutil, contraste intencional entre texto, superfície e borda.
- **Cor de destaque reservada** para ação primária, estado selecionado/foco e status. Uma ação primária por tela. Status nunca depende só de cor: use texto ou símbolo junto.
- **Ícone** só quando acelera o reconhecimento ou carrega significado; ambíguo leva rótulo.
- **Movimento** só para mudança de estado (100–150 ms), sempre com `prefers-reduced-motion`.
- **Texto específico**: botão começa com verbo ("Salvar alterações", não "Enviar"); erro diz o que houve, o impacto e o que fazer.

## Tipografia

- **Escala fixa e curta** (ex.: 12 / 13 / 14 / 16 / 18 / 22 / 28 px). Corpo operacional 13–14 px; leitura longa 16–18 px.
- **`font-variant-numeric: tabular-nums`** em valores, métricas, datas, horas, IDs numéricos e qualquer coluna numérica. Números alinhados à direita; unidade e moeda consistentes na coluna.
- **Line-height enxuto** em tabelas, controles e rótulos (1.25–1.4); 1.5–1.6 só em texto corrido.
- **Pesos**: 400 para corpo, 500–600 para ênfase e títulos. Sem 800/900.
- **Sem tracking artificial**: `letter-spacing` zero, salvo micro-rótulos curtos e raros.
- **Uma família de UI**, uma monoespaçada para logs, IDs e código. Formate com `Intl.NumberFormat("pt-BR")` e `Intl.DateTimeFormat`.

## Layout por tipo de produto

| Tipo | Densidade e leitura | Padrões |
|---|---|---|
| **Operacional / dashboard** | Alta. Linha de tabela de 28–36 px, controles de 32 px, base 13–14 px. Leitura rápida e comparação | Tabela com cabeçalho fixo, filtros em barra única, totais visíveis, o dado antes da moldura |
| **Formulário longo** | Média. Uma coluna, rótulo acima | Agrupar por relação, validar ao sair do campo, ações fixas no rodapé, salvar rascunho |
| **Logs / dados técnicos** | Alta, monoespaçada | Altura de linha fixa, filtro e busca, copiar linha, timestamp tabular, rolagem virtual |
| **Editorial / landing** | Baixa. Ritmo tipográfico e respiro real | Medida de 60–75 caracteres, base 16–18 px, espaçamento generoso, uma chamada principal |
| **Mobile** | Média. Alvo de toque ≥ 44 px | Colunas por prioridade ou lista em vez de tabela larga; ação principal ao alcance do polegar |
| **Desktop (janela própria)** | Conforme DPI | Testar 100–175 % de escala; nada cortado em janela reduzida |

**Simetria:** quebre a grade quando ajudar a leitura. Exemplos: coluna principal 2:1 com lateral, métrica principal maior que as secundárias, blocos de pesos diferentes com larguras diferentes. Grade uniforme só para itens de mesmo peso.

## Hierarquia funcional

Ordene por **frequência e consequência da tarefa**, não por simetria. A informação do teste dos 5 segundos vem primeiro, a ação primária fica visível sem rolar, o secundário usa estilo de menor peso (texto ou borda), detalhes raros ficam em divulgação progressiva (expandir, painel lateral). Cada decisão de layout precisa de **justificativa funcional**.

## Estados obrigatórios

Resumo; as especificações completas estão em `references/estados-e-componentes.md`.

- **Vazio:** distinga "ainda não há dados" de "o filtro não retornou nada". Explique e ofereça a próxima ação.
- **Carregando:** esqueleto com o formato do conteúdo, sem deslocar o layout; `aria-busy`; só aparece após ~300 ms.
- **Erro:** o que falhou, o que isso afeta, ação de tentar de novo; mantenha dados antigos visíveis, marcados como desatualizados.
- **Sem permissão:** diga o que falta, quem pode liberar e como pedir. Não confunda com "não encontrado".
- **Overflow:** texto longo trunca com acesso ao completo; número **nunca** é truncado (alargue, abrevie com valor completo acessível, ou role).

## Acessibilidade mínima

HTML semântico (`table` com `caption` e `th scope`, `button` para ações, `label` em todo campo), foco visível, navegação por teclado, contraste AA (4,5:1 texto, 3:1 componentes), alvo de toque adequado, `lang="pt-BR"`, `aria-live`/`role="alert"` para feedback dinâmico, `prefers-reduced-motion`, região rolável com `tabindex="0"` e nome acessível.

## Implementação

- Sem dependência nova quando CSS e HTML resolvem. Use a stack e a biblioteca de componentes que o projeto já tem.
- Cores só via variáveis de token; nada de hex solto nos componentes.
- CSS enxuto: escala de espaçamento em múltiplos de 4 px, raio e tipografia por token.
- React/TS: componentes pequenos, props tipadas, estados como parte da API do componente (`status: "vazio" | "carregando" | "erro" | "sem-permissao" | "ok"`), sem `style` inline exceto valores dinâmicos.

## Formato de saída

Entregue sempre nesta ordem:

1. **Diagnóstico**: 3–6 linhas. Qual é o problema de UX, para quem, e o que o usuário não consegue fazer ou entender hoje.
2. **Decisões de layout e hierarquia**: cada decisão com justificativa funcional, não estética.
3. **Especificação de componentes e tokens**: papéis de token usados, tamanhos, raios, densidade e os 5 estados de cada componente.
4. **Código** limpo e acessível, na stack pedida.

Feche com 2–3 linhas de **verificação**: o que o auditor apontou e foi corrigido, e o que **não** foi verificado (ex.: renderização real, leitor de tela, contraste com a paleta final).

## Referências (leia quando for preciso)

- `references/estados-e-componentes.md`: especificação dos 5 estados e de tabela, formulário, métrica, log e diálogo destrutivo.
- `references/tokens.css`: esqueleto de tokens semânticos (sem paleta). Copie e preencha.
- `references/exemplo-tabela-operacional.html`: exemplo de referência com tabela densa e todos os estados.
- `references/checklist-auditoria.md`: checklist final.
- `scripts/auditar_ui.py`: auditor estático (`python scripts/auditar_ui.py <pasta> [--strict] [--json]`).
