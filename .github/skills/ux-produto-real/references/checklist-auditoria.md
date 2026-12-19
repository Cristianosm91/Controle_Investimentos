# Checklist de auditoria

Passe por ele antes de entregar. Marque o que foi **verificado de fato**; o resto vai em "não verificado".

## 1. Insumos
- [ ] A tarefa principal cabe em uma frase e aparece em destaque na tela (teste dos 5 segundos).
- [ ] Restrições de domínio declaradas (plataforma, volume, formatos, a11y).
- [ ] Tokens dos 5 papéis (superfície, texto, borda, ação, feedback) vindos do projeto ou de `tokens.css`.

## 2. Anti-"cara de IA"
- [ ] Sem gradiente roxo/azul/neon, sem glow, sem glassmorphism exagerado.
- [ ] Sem card gigante com 3 bullets, hero vazio ou ícone decorativo.
- [ ] Sombra só em sobreposições; sem sombra difusa pesada.
- [ ] Raio varia por papel (controle < painel < sobreposição); pílula só em tag/status.
- [ ] Cor de destaque só em ação primária, seleção/foco e status; uma ação primária por tela.
- [ ] Nenhum emoji como ícone; nenhum texto genérico de saudação.

## 3. Tipografia e números
- [ ] Escala curta e consistente; pesos de 400 a 600.
- [ ] `tabular-nums` em valores, métricas, datas e horas; colunas numéricas à direita.
- [ ] Line-height enxuto em tabelas e controles; sem `letter-spacing` artificial.
- [ ] Formatos pt-BR (`1.234,56`, `dd/mm/aaaa`) via `Intl`.
- [ ] Zero, ausente (`—`), negativo (sinal explícito) e valores enormes tratados.

## 4. Estados (por componente)
- [ ] Vazio (sem dados × filtro sem resultado) com próxima ação.
- [ ] Carregando com esqueleto do mesmo formato, sem salto de layout.
- [ ] Erro com causa, impacto e tentar de novo; dados antigos preservados e marcados.
- [ ] Sem permissão com explicação e caminho para pedir acesso.
- [ ] Overflow: texto truncado com acesso ao completo; número nunca truncado.

## 5. Acessibilidade
- [ ] HTML semântico; `table` com `caption` e `th scope`; `button` para ações.
- [ ] Todo campo com `label`; erro ligado por `aria-describedby`.
- [ ] Foco visível em todos os interativos; ordem de tab lógica; sem armadilha de foco.
- [ ] Contraste AA com a paleta final (texto 4,5:1; componentes 3:1).
- [ ] Status não depende só de cor.
- [ ] `prefers-reduced-motion` respeitado; região rolável com `tabindex="0"` e nome.
- [ ] Alvo de toque ≥ 44 px em mobile.

## 6. Código
- [ ] Sem dependência nova desnecessária.
- [ ] Cores só por variáveis de token; sem hex solto em componentes.
- [ ] Estados fazem parte da API do componente.
- [ ] `python scripts/auditar_ui.py <pasta>` sem alertas pendentes (ou cada alerta justificado).

## 7. Relato final
Declare: o que o auditor encontrou e corrigiu; o que **não** foi verificado (renderização real, leitor de tela, contraste com a paleta final, tela pequena, escala de DPI).

## Como ler o auditor
`auditar_ui.py` é uma checagem **estática e heurística**: acha padrões no texto de CSS/HTML/JSX/TSX/Vue/Svelte. Ele não renderiza a tela, não mede contraste e não conhece a paleta. Alerta `AVISO` pede correção ou justificativa; `INFO` pede conferência manual. Ausência de alertas não prova que a UI está boa.
