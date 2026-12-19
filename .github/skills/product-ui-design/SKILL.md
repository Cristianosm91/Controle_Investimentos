---
name: product-ui-design
description: 'Use ao projetar, implementar, refatorar ou revisar interfaces de produto web e mobile, design systems ou conversões de Figma para código. Abrange hierarquia visual, tokens, tipografia, responsividade, padrões React/Expo, estados e acabamento visual. Para auditorias WCAG completas, use `web-ux-acessibilidade`; para UI desktop Python e titlebar, use `desktop-app-ux`.'
---

# Product UI Design

Skill única para decisões visuais e de interação em interfaces web e mobile. Prioriza
clareza, consistência e restrições reais do produto, evitando padrões genéricos de IA.
Auditoria WCAG especializada continua em `web-ux-acessibilidade`; UI desktop Python,
titlebar, ícone e DPI continuam em `desktop-app-ux`.

## Fluxo

1. **Ler o que existe**: telas, componentes, tokens, tipografia, prints e convenções.
   O design system e os padrões existentes do projeto prevalecem sobre estas orientações.
2. **Entender a tarefa**: usuário, ação/decisão principal, plataforma, stack, conteúdo,
   densidade, idioma, responsividade e acessibilidade.
3. **Definir um contrato de design**: hierarquia, layout, tokens e estados necessários.
   Reutilize valores existentes; não invente uma paleta se o produto já tiver uma.
4. **Implementar ou revisar** com justificativas funcionais para as decisões relevantes.
5. **Verificar** em renderização real quando disponível, executar
   `scripts/auditar_ui.py <pasta>` e percorrer `references/checklist-auditoria.md`.
   Diferencie verificações executadas das limitações do ambiente.

Se faltarem dados, infira pelo código, prints e pedido e declare as suposições. Pergunte
somente quando uma suposição errada puder causar retrabalho significativo.

## Princípios de design

### Sistema visual

- Reutilize tokens, componentes e tipografia já existentes. Se faltarem tokens, defina
  papéis semânticos — superfície, texto, borda, ação e feedback — sem escolher cores
  arbitrárias nem inserir valores hex diretamente nos componentes.
- Use uma escala curta e consistente de tipografia e espaçamento; mantenha hierarquia
  legível e alinhamento numérico para dados comparáveis.
- Reserve cor de destaque para ação primária, foco, seleção e status. Status não depende
  somente de cor.
- Consulte `references/design-system-and-tokens.md` e `references/tokens.css` quando
  precisar especificar tokens, escala tipográfica ou hierarquia.

### Evitar padrões genéricos

Evite por padrão gradientes neon, glow decorativo, glassmorphism exagerado, sombras
difusas pesadas, cards idênticos para qualquer conteúdo, heros vazios, ícones decorativos,
rótulos em caixa-alta repetidos, sequências numéricas falsas e animações de entrada em
toda a tela. Prefira hierarquia por espaço, tipografia, alinhamento e contraste funcional.
Exceções devem vir do pedido, da marca ou do design system existente.

### Layout e conteúdo

- Organize por frequência e consequência da tarefa, não por simetria. A informação e a
  ação principal devem aparecer antes de detalhes raros.
- Para dashboards e dados operacionais, priorize leitura rápida, comparação, filtros
  claros e tabelas/listas em vez de cards decorativos.
- Em formulários longos, agrupe campos relacionados, rotule cada controle e mantenha
  ações importantes fáceis de localizar.
- Use texto específico e acionável. Erros explicam o que ocorreu e como prosseguir;
  ações começam com verbos.
- Para valores, datas e números, use os formatadores existentes e padrões de locale do
  produto. Em aplicações pt-BR, prefira `Intl.NumberFormat("pt-BR")` e
  `Intl.DateTimeFormat` quando apropriado.

### Responsividade e estados

Projete para o conteúdo real e para os breakpoints do produto. Verifique pelo menos mobile,
tablet e desktop quando aplicável; confira overflow, zoom e alvos de toque. Em mobile,
prefira alvos de toque de pelo menos 44 px e adapte tabelas largas para rolagem ou layouts
por prioridade.

Componentes que apresentam dados devem considerar:

- **Populado**: hierarquia clara e ação principal evidente.
- **Vazio**: diferencie ausência de dados de resultado vazio por filtro; ofereça próxima
  ação.
- **Carregando**: use skeleton com formato próximo ao conteúdo, sem deslocamento de layout;
  em carregamentos breves, não mostre antes de cerca de 300 ms.
- **Erro**: explique falha, impacto e recuperação; preserve dados anteriores quando seguro
  e identifique-os como desatualizados.
- **Sem permissão**: informe o que falta e como solicitar acesso.
- **Overflow**: texto pode ser expandido ou acessado por inteiro; não trunque números sem
  alternativa que permita ler o valor completo.

Consulte `references/estados-e-componentes.md` para especificações detalhadas.

### Acessibilidade e movimento

Use HTML semântico e controles nativos, rótulos associados, foco visível, operação por
teclado, contraste WCAG AA e `prefers-reduced-motion`. Animações devem comunicar mudança
de estado, não decorar a tela. Gráficos e status precisam de alternativa textual.
Para revisão aprofundada de WCAG 2.2 AA, testes com teclado/zoom ou auditoria formal,
encaminhe para `web-ux-acessibilidade`.

## Padrões de implementação

- Use a stack e os componentes existentes; não adicione dependências quando HTML/CSS e
  recursos já disponíveis forem suficientes.
- Em React, prefira componentes composáveis, estado próximo do uso e props tipadas;
  evite componentes monolíticos controlados por muitas flags booleanas.
- Em Expo/React Native, respeite convenções nativas, safe areas, controles de plataforma
  e alvos de toque.
- Em Figma-to-code, extraia medidas e tokens do design, mapeie componentes existentes e
  preserve a intenção responsiva em vez de copiar dimensões fixas cegamente.
- Reutilize a família de ícones existente. Não desenhe SVGs manualmente nem instale
  bibliotecas sem necessidade; consulte `references/figma-and-icons.md` se for preciso
  pesquisar ícones.
- Consulte `references/react-and-expo-patterns.md` para padrões específicos de composição
  web e mobile.

## Formato de entrega

Em revisões, apresente diagnóstico curto, achados priorizados e propostas com justificativa
funcional. Em implementação, entregue o código na stack do projeto e resuma as decisões
visuais que afetam uso ou consistência. Sempre feche com o que foi verificado e o que não
foi possível verificar.

Referências:

- `references/design-system-and-tokens.md`: tokens, tipografia e hierarquia.
- `references/react-and-expo-patterns.md`: composição React e padrões Expo.
- `references/figma-and-icons.md`: Figma-to-code e iconografia.
- `references/anti-slop-and-audit.md`: checklist de acabamento visual e acessibilidade.
- `references/checklist-auditoria.md`: checklist de revisão e auditor estático.
- `references/exemplo-tabela-operacional.html`: exemplo de interface operacional.
- `references/estados-e-componentes.md`: estados e padrões de componentes.
- `references/tokens.css`: estrutura inicial de tokens semânticos.
