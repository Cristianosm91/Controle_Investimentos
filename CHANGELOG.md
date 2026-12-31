# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue
`MAJOR.MINOR.CORREÇÃO`.

## [Não lançado]

## [1.14.0] - 2026-12-31

### Adicionado
- Guia de uso e orquestração dos cinco agentes Copilot aprovados em `docs/agentes.md`.
- Guia **Comece por aqui** no Resumo: acompanha as etapas iniciais (investidor, histórico, cotações e, opcionalmente, estratégias e backup), mostra o progresso, destaca a próxima etapa com atalho para a tela certa e pode ser ocultado. Substitui os avisos fixos de primeiro acesso.
- Seção **Configurações → Saúde dos dados**, que reúne em um painel as atualizações com falha, as cotações ausentes ou defasadas, as pendências nos lançamentos e a idade do último backup, com ações para tentar de novo, atualizar cotações e fazer backup.
- Na Conciliação, **Eventos corporativos (detecção assistida)** aponta possíveis desdobramentos e grupamentos ainda não lançados, a partir do histórico local (COTAHIST) ou do Yahoo Finance, e mostra a prévia da quantidade e do PM. Somente leitura: nenhum lançamento é alterado automaticamente.

### Alterado
- Restringe os perfis Copilot a `planejador`, `revisor`, `dominio-financeiro`, `testador` e `release-devops`, preservando este último e seu espelho. O validador rejeita perfis ausentes ou extras; avaliações fora do conjunto ficam identificadas como histórico.

### Desempenho
- A tela de Rentabilidade calcula a janela mensal com menos processamento e deixa de repetir uma requisição ao abrir.

## [1.13.1] - 2026-12-19

### Segurança
- Atualiza o React Router (`react-router-dom`) de 6.30.6 para 7.18.8, corrigindo vulnerabilidades conhecidas da linha 6.x, como a de lentidão por expressão regular (ReDoS, GHSA-x8j4-g9rr-8j87). A navegação e as telas não mudam.

## [1.13.0] - 2026-12-19

### Adicionado
- Dois temas novos com descrição na tela de escolha: **Clareza** (claro, para leitura prolongada) e **Noite de mercado** (escuro, com contraste suave).
- A calculadora do preço médio mostra a fórmula em blocos (custo total ÷ cotas = preço médio), um gráfico da evolução do PM com detalhes ao passar o mouse, a tabela agrupada por ano, a coluna de lucro realizado quando há vendas e a exportação dos passos em CSV.

### Alterado
- Em **Configurações → Aparência**, escolher um tema o aplica na hora e ativa o modo correspondente; a prévia separada e o botão **Salvar preferências** deixam de existir.
- No Portfólio, a aba Resumo passa a exibir o PM contábil, e a calculadora do preço médio abre por um ícone ao lado do PM; o atalho na coluna de resultado das posições encerradas deixa de existir.
- As telas são carregadas sob demanda e as respostas da API vão comprimidas, o banco SQLite usa o modo WAL (leituras não esperam gravações) e o capital investido do Portfólio é somado em uma única passada.

### Corrigido
- Os backups voltam a ser um arquivo único: deixam de sobrar arquivos `*.parcial-wal` e `*.parcial-shm` na pasta de backups e na pasta secundária a cada cópia gerada.
- Ao iniciar, o app também apaga os `*.parcial-wal`/`*.parcial-shm` deixados por versões anteriores e os temporários próprios interrompidos na pasta secundária, sem tocar em outros arquivos dessa pasta.

## [1.12.2] - 2026-12-11

### Corrigido
- Recupera os dez temas personalizáveis, mantendo as opções Original claro e Original escuro com suas cores históricas de textos, bordas, botões, navegação e gráficos.
- Isola os tokens originais para que a alternância não altere as cores dos temas novos. Os temas Original preservam também os contrastes históricos.

## [1.12.1] - 2026-12-11

### Corrigido
- Reverte o sistema de temas personalizáveis e restaura a interface anterior à versão 1.12.0.

## [1.11.2] - 2026-12-05

### Corrigido
- A prévia de operações diferencia o valor bruto, as taxas e o IRRF, descontando-os nas vendas; a tabela identifica o valor bruto.
- A TIR e a conta do dinheiro descontam taxas nas amortizações e restituições de capital.
- O formulário de edição não abre automaticamente o seletor de investidor e alinha os campos com texto de ajuda.
- Os filtros de multisseleção exibem caixas compactas e nomes legíveis para as classes, esclarecendo quando nenhuma classe selecionada significa todas.

## [1.11.1] - 2026-11-30

### Alterado
- Todos os cards de uma grade têm a mesma largura e a mesma altura; o último card ocupa as colunas que sobram na última linha (o Portfólio mantém o layout fixo).
- Ícones de traço substituem os emojis do seletor de investidores e dos alertas, e o menu **Exportar** ganha ícone de download.
- Barras de rolagem finas, sem setas e com cores por tema; blocos expansíveis usam seta no mesmo padrão dos ícones.
- O cabeçalho mostra uma borda sutil quando a página está rolada, e o contorno de foco dos botões do topo aparece só na navegação pelo teclado.
- No Resumo, a base do retorno simples (aportado/investido) é escolhida por um alternador no título do card, e as tabelas de maiores altas e baixas usam as mesmas larguras de coluna.
- Em Rentabilidade e Proventos, os filtros ficam agrupados à direita das abas ou, sem espaço, juntos na linha de baixo.
- As exposições ARCA e KRAKEN acompanham as colunas dos cards do Portfólio, e listas de exposição largas se dividem em até 2 colunas.
- No celular, os indicadores ficam em 2 colunas, **Exportar** vira só ícone e as seções de Configurações viram uma faixa com rolagem horizontal que centraliza a seção ativa.

### Corrigido
- Textos com quantidade de meses usam singular e plural ("1 mês", "12 meses") em vez de "mês(es)", inclusive na explicação da rentabilidade.
- Os nomes das categorias de exposição não somem mais em painéis estreitos.

## [1.11.0] - 2026-11-30

### Adicionado
- Renda fixa: **Nova aplicação** em um passo, com abas para Tesouro Direto, título novo (CDB, LCI, LCA, poupança, previdência…) e aporte em título existente; o ativo é criado junto com a primeira aplicação.
- Tesouro Direto pelo preço oficial do Tesouro Transparente: catálogo de títulos, PU e taxa da data, quantidade em frações de 0,01 título e cotação diária pelo PU de venda (tarefa **Tesouro Direto** em Atualizações, com cache e PU manual quando a fonte estiver indisponível).
- Quantidade de títulos/cotas e PU calculados na aplicação são editáveis para bater com a nota ou o extrato.
- **Resgatar** na linha do título: prévia por valor, quantidade ou total com PU/cota da data, IR e IOF por aplicação (PEPS); quantidade, preço, IR, IOF e taxas podem ser conferidos e editados antes de confirmar.
- **Conferir** compara a quantidade com o extrato e corrige quantidade e preço de aplicações e resgates, sem deixar a posição negativa e com registro no histórico de alterações.
- **Atualizar saldos** grava de uma vez o saldo dos títulos sem preço oficial (tudo ou nada).
- Pendências de títulos vencidos com posição aberta e de juros semestrais do Tesouro ainda não lançados, com valores sugeridos editáveis; novo provento **Juros de renda fixa (cupom)**, tratado como tributação exclusiva na DIRPF.
- Modelos prontos de aplicação (CDB liquidez diária, pós-fixado, prefixado, IPCA+, LCI/LCA, poupança, previdência) e campo de liquidez diária nos títulos.
- Extrato de Movimentação da B3 importa aplicações, resgates e juros do Tesouro Direto.

### Alterado
- O Tesouro Prefixado projeta R$ 1.000 por título no vencimento.
- O formulário de operações sugere o PU de compra ou de venda conforme o evento quando o ativo é um título do Tesouro.

### Corrigido
- Após um resgate parcial, cada aplicação restante mantém o próprio custo no IR/IOF estimado, em vez do custo médio da posição.

## [1.10.4] - 2026-11-30

### Corrigido
- Tabelas de Configurações (Imposto de renda, Atualizações, Estratégias e Backup), do Imposto de Renda e da agenda de proventos rolam dentro do próprio bloco em vez de alargar a página em telas estreitas.
- Em Operações no celular, as colunas de investidor e corretora deixam de quebrar no meio das palavras, e a paginação passa para a linha de baixo em vez de ser cortada.
- Os rótulos de mês dos gráficos deixam de se sobrepor em telas pequenas e médias.
- Os filtros de multisseleção perto da borda direita abrem a lista para a esquerda, sem sair da tela.
- Em tablets e janelas até 960px com o menu expandido, o submenu de Configurações fica acima do conteúdo, que deixa de ser espremido.
- Em telas baixas (notebooks de 768px ou escala de 150–175%), o menu lateral fica mais compacto e mostra todas as páginas.
- Os menus de investidores e de alertas do topo cabem na tela (com rolagem quando há muitos investidores), e o seletor de investidores não quebra mais em duas linhas no celular.

## [1.10.3] - 2026-11-29

### Alterado
- As exposições ARCA e KRAKEN alinham suas bases com o cartão principal, e os gráficos deixam de usar tons rosas na paleta clara.

## [1.10.2] - 2026-11-29

### Alterado
- O Resumo ajusta o posicionamento da evolução patrimonial, da rentabilidade e da renda passiva, mantendo os mesmos dados e controles existentes.

## [1.10.1] - 2026-11-29

### Corrigido
- A seleção de período no Resumo usa abas horizontais no mesmo padrão da evolução patrimonial, com a opção ativa sublinhada.

## [1.10.0] - 2026-11-29

### Alterado
- O Resumo posiciona os filtros de classe de ativo e período no cabeçalho e exibe cotações até a data de referência.
- Patrimônio, lucro aberto e lucro total aparecem no primeiro bloco; evolução patrimonial, rentabilidade e renda passiva ficam em seções consecutivas.
- A evolução patrimonial mantém o resumo do período e permite alternar entre barras e linhas, sem agrupamento por ano.
- As maiores altas e maiores baixas permanecem como estão, assim como a tabela de referências, o gráfico de proventos e os detalhes das rentabilidades.

## [1.9.0] - 2026-11-29

### Alterado
- Filtro de classe de ativo no Resumo, Operações, Proventos e Rentabilidade: sem seleção exibe todas as classes; marcar opções restringe os resultados e **Limpar filtro** restaura todas.

## [1.8.1] - 2026-11-29

### Alterado
- O botão de tema exibe apenas o ícone de sol ou lua, mantendo o nome acessível.

## [1.8.0] - 2026-11-29

### Adicionado
- Resumo: opção de visualizar a evolução do patrimônio em linhas ou barras.
- Aparência: permite alternar entre temas claro e escuro, salvando a preferência no navegador.

### Alterado
- Qualidade das cotações movida para Configurações → Dados → Qualidade dos dados.
- Cards de retorno simples, TWR e TIR em sequência, com acesso às explicações e comparação das bases do retorno simples.
- Portfólio: ordenação inicial por classe também ao trocar de visão.
- O botão e a janela de importação passam a usar o nome **Importar extrato**, pois aceitam modelos personalizados além dos arquivos da B3.
- Cripto: as variações de 24 horas, 7 dias e 30 dias passam a ocupar colunas separadas.
- Portfólio: ativos encerrados passam a exibir também a data de início da posição.
- Configurações → Classes dos ativos: setor e subsetor podem ser mantidos manualmente; o tipo de FII também aproveita o segmento dos fundamentos do Fundamentus quando disponível e pode ser sobrescrito.
- Rentabilidade: exibe retorno simples e TIR anualizada, permite escolher a métrica comparada às referências e alterna o mapa mensal entre TWR, retorno simples e TIR mensal equivalente.
- Períodos: filtros de Rentabilidade, evolução patrimonial, listas e relatórios oferecem atalhos anual, 6/12 meses, 2/3/5 anos e desde o início. Cripto mantém seus períodos próprios de 7/30/90 dias, limitados ao histórico disponível de 90 dias.
- Portfólio: adiciona investido e lucro aberto ao Resumo; separa PM contábil, real e ajustado e custo contábil e real em Rentabilidade; mostra proventos e aluguel totais e dos últimos 12 meses, sem PM, na aba Proventos.
- Proventos: mantém a matriz atual e acrescenta tabelas por classe/ano e mercado/ano, com colunas mensais e total para todos os anos disponíveis.
- Metas: alinha verticalmente os campos de data-alvo, aporte mensal e rentabilidade real no formulário.
- Radar: separa em linhas distintas a explicação das métricas de longo prazo e o link para Atualizações.
- Status do ativo: permite filtrar ativos no lucro ou prejuízo pelo resultado total, incluindo resultado aberto, trades, proventos e aluguel.
- Seletores de opções: permitem digitar para filtrar resultados e confirmar a escolha com teclado ou mouse.

## [1.7.1] - 2026-11-28

### Alterado
- Processo de release: todo merge na `main` atualiza a versão e o CHANGELOG e cria a tag `vX.Y.Z` no mesmo ciclo; a skill `git-workflow` e os guias de Git foram ajustados e não preveem mais pacote piloto/final.

### Removido
- Skill de geração de executável, que não faz parte da distribuição desta aplicação.

## [1.7.0] - 2026-11-28

### Adicionado
- Calculadora do preço médio no Portfólio ("ver cálculo"): cotas, custo e PM depois de cada operação, pelo mesmo cálculo da carteira.
- Três leituras do preço médio na coluna PM: contábil (IR), real (só o dinheiro desembolsado) e com renda (descontando proventos e aluguel).
- Dicas com a conta e os números ao passar o mouse em PM, capital investido, valor de mercado, lucro aberto, YoC e nos cards do Resumo.
- Aba **Encerradas** no Portfólio, com início, encerramento, swing trade, day trade, proventos, aluguel e resultado total.
- Rentabilidade: risco no período (volatilidade anualizada, índice de Sharpe contra o CDI, drawdown máximo e queda desde o topo) e o painel "Entender a rentabilidade do período".
- Resumo: retorno simples (sobre o aportado ou o investido), TWR desde o início, "Entender as rentabilidades" (retorno simples × TWR × TIR, conta do dinheiro e explicação por regras fixas, sem enviar dados para fora) e evolução do patrimônio em barras (investido + ganho de capital) com resumo do período.
- Bandas de rebalanceamento por book e por meta ARCA/KRAKEN, com situação abaixo/dentro/acima na Alocação, opção do simulador "Só books fora da banda" e alerta de alocação pela banda do book.
- Exposição real do ativo (classe usada na alocação, sem afetar IR) e tipo de FII (tijolo, papel, híbrido…), informado ou inferido do setor/subsetor; novos agrupamentos e gráficos de exposição.
- API: `GET /api/rentabilidade/analise` e `GET /api/posicoes/{ativo_id}/preco-medio`.
- Migração `b3e5f7a9c1d2` (só colunas anuláveis; o downgrade é bloqueado se houver bandas ou classificações preenchidas).
- Metas individuais por categoria em ARCA e KRAKEN, configuráveis por investidor e exibidas ao lado da exposição atual.
- Exposições ARCA e KRAKEN no Portfólio, com filtros de investidor e classe.
- Resumo da qualidade das cotações, comparativo detalhado de divergências antes da importação, histórico local de alterações financeiras e agenda apenas de eventos futuros cadastrados.
- Rentabilidade: exibe os componentes mensais já existentes sem criar nova fórmula de atribuição de retorno; o câmbio aplicado pode ser conferido nos relatórios.
- Resumo orienta o primeiro cadastro e a primeira importação quando não há investidores ou posições.
- Operações de cripto preservam moeda e valores originais em BRL, USD, EUR ou GBP; câmbio PTAX histórico para USD, taxas em moeda separada e preferência de exibição por moeda.
- Trocas vinculadas entre criptomoedas gravam as duas pernas com o câmbio e os metadados históricos da operação.

### Alterado
- Textos de ajuda do YoC e do lucro aberto no Portfólio passam a citar o capital investido, que é a base usada no cálculo.
- README atualizado para refletir a navegação responsiva, o menu lateral recolhível, o drawer
  em telas menores, os filtros de múltipla seleção e o comportamento real de falha na compilação.

## [1.6.1] - 2026-11-20

### Alterado
- Melhora os rótulos, o alinhamento e a responsividade dos filtros de operações, proventos e rentabilidade.
- Aprimora o contraste dos estados de interação e a navegação por teclado no seletor de investidores.

## [1.6.0] - 2026-11-15

### Adicionado
- Reconhecimento da restituição de capital (`R.CAP`) na importação de operações e no cálculo do custo e da rentabilidade.
- Refinamento visual e de UX nas páginas, componentes, navegação e tabelas do InvestHub+.

### Corrigido
- Evita coordenadas SVG inválidas nos gráficos quando os valores são constantes.

## [1.5.0] - 2026-11-14

### Adicionado
- Correção explícita de moeda na edição do ativo: confirmação, backup verificado e PTAX histórica para operações/proventos, sem converter preços ou valores e sem alterar movimentos de caixa não vinculados.
- Apuração de IR: lucro líquido após IRRF conciliado com a carteira, separado da base fiscal; valores retidos, compensados e acumulados, com ajuda “?” sobre o dedo-duro.
- CDI diário oficial (SGS 12), capitalização por data publicada e taxa adicional em base 252; migração de cache sem alterar lançamentos existentes.
- Correção datada de saldo bruto em ativos automáticos, preservada nas atualizações e usada como referência para os próximos rendimentos.
- Ajuda contextual em quadros, gráficos e indicadores de Resumo, Portfólio, Rentabilidade, Proventos, Aluguel, Caixa, Cripto, Metas, Alocação, Radar, Renda fixa, Status do ativo, Imposto de Renda e Valuation; acessível também por foco no teclado.
- Configurações → Corretoras: edição e união manual com transferência de lançamentos, preservação de apelidos e proteção contra CNPJs conflitantes.
- Qualidade dos dados: avisos globais de possíveis duplicidades de corretoras, com acesso ao cadastro.
- Configurações → Investidores: **Excluir com todos os dados**, com contagem do que será apagado, confirmação digitando o nome e backup verificado obrigatório antes da exclusão (`GET /api/investidores/{id}/exclusao`, `DELETE /api/investidores/{id}/completo`).
- Backup automático verificado antes de aplicar migrações pendentes no `iniciar.bat`.
- Cópia opcional de cada backup para outra pasta (`INVESTHUB_BACKUP_COPIA_DIR`).
- Log em arquivo com rotação (`investhub.log`, 5 MB × 5) e identificador de requisição (`X-Request-ID`).
- Status das atualizações com o estado **Concluída com falhas** quando alguma fonte falha ou responde vazio.
- Portfólio e Resumo: selo "Cotação de dd/mm" e aviso de ativos com cotação desatualizada.
- Gráficos com descrição acessível e tabela "Ver dados do gráfico"; link "Pular para o conteúdo", título da aba por página e tela de erro com "Recarregar" no lugar de página em branco.
- Testes de limites do IR (R$ 20 mil, R$ 35 mil, DARF mínimo, virada 2023→2024), testes de migração (modelos × schema e ida e volta) e build da interface no `lint.bat`.
- Suíte E2E com Playwright (`e2e.bat`): smoke de todas as rotas, fluxos críticos e acessibilidade com axe-core, em banco descartável com dados fictícios. Novas dependências de desenvolvimento: `@playwright/test`, `@axe-core/playwright` e `@types/node`.

### Alterado
- CDI não usa mais pró-rata mensal/calendário 365 para o saldo efetivo; ausência de histórico é informada e o rendimento para no vencimento cadastrado. A projeção futura continua explicitamente estimada; demais indexadores e fórmula de rentabilidade mensal foram preservados.
- Importações reconhecem nomes anteriores das corretoras unificadas e recusam nomes ambíguos. A migração de apelidos não admite downgrade automático; faça backup antes de atualizar.
- Confirmação antes de excluir um grupo de investidores e de remover um ativo do Radar.
- Erros inesperados da API retornam JSON com mensagem amigável e `erro_id`; mensagens de status das atualizações não exibem detalhes técnicos (SQL, URLs, pastas).
- Acessibilidade: diálogos com foco preso e devolvido ao fechar, cabeçalhos ordenáveis do Portfólio operáveis pelo teclado, campos sem rótulo corrigidos e menu recolhido fora da navegação por Tab.

### Corrigido
- Backups passam a ser verificados com `integrity_check` após a criação; arquivo inválido é descartado sem acionar a retenção.
- Restauração: se a migração do backup restaurado falhar, o banco anterior é recolocado automaticamente.
- Câmbio gravado pelos jobs de cotações e cripto no mesmo minuto não gera mais erro de chave duplicada.
- Radar: o link "Atualizações" do texto de ajuda abre a seção correta de Configurações e é sublinhado (não depende só da cor).
- Qualidade de Dados: após corrigir uma operação, mantém na lista as demais operações ainda pendentes da mesma regra.

## [1.4.0] - 2026-11-08

### Adicionado
- Barra lateral recolhível com preferência persistida, identificação dos itens por tooltip e navegação em drawer em telas menores.
- Operações: criação conjunta das pernas de saída e entrada em trocas de ticker, com vínculo entre os lançamentos; operações de transferência existentes também podem ser vinculadas ou desvinculadas.
- Filtro por evento na listagem de operações e na API.
- Configurações → Classes dos ativos: opção de listar todos os ativos e buscar por ticker, incluindo cadastros sem posição aberta.
- Valuation: dicas explicativas para as premissas de cálculo.

### Alterado
- Cadastro rápido de ativos nos campos de ticker solicita classe, mercado e moeda explicitamente.

### Corrigido
- Operações: ações Editar/Excluir alinhadas com ou sem vínculo de transferência; textos longos não ampliam as colunas.
- Eventos compactos na tabela (Desd./Grup., Troca Ticker e Venda subscr.), com legenda no botão de ajuda do cabeçalho e nomes completos preservados na exportação.
- Filtro de operações contempla todos os eventos do cadastro de domínio.
- Valuation: unidades e campos das premissas alinhados mesmo quando os títulos ocupam mais de uma linha.

## [1.3.0] - 2026-11-07

### Adicionado
- Modelo personalizado de proventos com os tipos da planilha de referência e importação de IRRF, taxas, moeda, data-com e observação.
- Nomes explícitos para modelos personalizados e modelos da B3 na importação.
- Coluna opcional de classe no modelo personalizado de operações; arquivos antigos continuam aceitos e ativos já cadastrados preservam a classe.
- Configurações → Classes dos ativos: edição confirmada de classe e bolsa das posições abertas, preservando moeda e lançamentos.
- Botão para desfazer o lote recém-importado diretamente no resultado da importação.
- Operações e Proventos: filtro por corretora e seleção de intervalos com Shift, mantendo seleção individual e exclusão múltipla.
- Fundamentos básicos via Yahoo Finance para ações e outros ativos listados nos mercados dos EUA; a disponibilidade dos indicadores varia por ativo.

### Corrigido
- Fundamentos: resultado da atualização diferencia ativos fora dos mercados cobertos, tickers ausentes na fonte, falhas de consulta, classe incompatível e códigos históricos conhecidos; sugestões de ticker não alteram cadastros.
- Respostas vazias do Yahoo são sinalizadas como falhas de consulta; os dados disponíveis de outros ativos são preservados.
- Consulta SGS do Banco Central repete até três vezes em falhas transitórias de transporte, HTTP 429 ou 5xx.

### Alterado
- Versão do backend e metadados do frontend sincronizados em 1.3.0, consolidando também o modelo personalizado de proventos integrado após 1.2.1 sem incremento anterior.
- Documentação de importação, seleção, classificação, fontes de fundamentos e API atualizada. Integração SEC EDGAR permanece adiada.

### Limitações conhecidas
- O Yahoo Finance tem cobertura variável e termos de uso pessoal; FFO/AFFO de REITs e métricas próprias de ETFs não são calculados nem substituídos por indicadores de ações.
- A consulta real ao Yahoo neste ambiente retornou erros de certificado e HTTP 401; sucesso de coleta externa ainda não foi validado, embora os testes automatizados passem.

## [1.2.1] - 2026-11-02

### Corrigido
- Operações: exibe o IRRF como coluna própria ao lado das taxas.
- Planilha de operações: V.SUB aceita quantidade positiva ou negativa e sempre registra saída.

## [1.2.0] - 2026-11-02

### Adicionado
- Importação de planilha: correção e revalidação de várias linhas com erro diretamente na aplicação.
- Filtros de lançamentos por múltiplos ativos e opção de exibir todas as linhas na mesma página.
- Exemplos preenchidos de todos os eventos aceitos no modelo de operações, incluindo S/I positivo e negativo.

### Corrigido
- Planilha de operações aceita venda negativa, moedas USD/EUR, ticker de um caractere e S/I.
- Bonificação preserva o preço informado para calcular o PM sem aumentar o capital investido.

## [1.1.0] - 2026-11-02

### Adicionado
- Valuation: campo de ticker livre — qualquer ticker B3 digitado é cadastrado e já recebe cotação e fundamentos.
- Valuations salvos: nova tela com o último preço justo de cada ativo calculado e os dois cálculos anteriores
  (data, cotação no momento, diferença então e hoje, preço por modelo); "Calcular e salvar" registra o histórico.
- Portfólio: botão "🧮 Valuation" em cada posição abre a calculadora já com o ativo selecionado.
- Portfólio: seletor "Valuation" (oculto por padrão) mostra o preço justo salvo — mediana, um modelo ou todos —
  com a diferença para a cotação; clicar no valor ou em "▾ Modelos" abre todos os modelos do ativo.
- Portfólio: filtro de classes de ativo (exibir só uma ou algumas, ou excluir uma); cards, pesos e exposições
  passam a considerar apenas as classes visíveis.
- Portfólio: "Outros" nas exposições é clicável e mostra todos os itens ("Mostrar menos" recolhe).
- Gráficos e barras de exposição: dica flutuante acima do cursor com o valor exato do ponto/barra.
- Rentabilidade: aviso com botão "Carregar histórico de cotações" quando há meses sem cotação histórica.
- Importador da planilha: criptos do quadro `Histórico de rendimentos` (J:L) viram posições de abertura vinculadas
  ao CoinGecko (`--data-cripto`, `--somente-cripto`).
- Histórico de preços das criptos (Yahoo Finance) na carga complementar e na rotina diária, para a Rentabilidade.
- Modelos `.xlsx` para preencher e importar (B3 Negociação, Movimentação, Proventos recebidos e aluguel BTC),
  com instruções e exemplo, baixáveis nos modais de importação.
- Renda fixa: nova tela com valor líquido de IR regressivo e IOF por aplicação (PEPS), próximos vencimentos e
  projeção do valor líquido no vencimento; ativos personalizados ganham vencimento e marcação de isento de IR.
- Retorno real (TWR descontada a inflação/IPCA) no Resumo e na Rentabilidade (card e série "Carteira real").
- Proventos → Agenda e projeção: pagamentos lançados a receber e projeção dos próximos 12 meses pela quantidade
  atual, com yield on cost projetado e detalhe por ativo.
- Importações desfazíveis: cada arquivo importado (extrato B3 ou aluguel) vira um lote que pode ser desfeito em
  Configurações → Importações sem afetar outros lançamentos.
- Configurações → Qualidade dos dados: posição negativa, câmbio ausente no exterior, posição sem cotação ou com
  cotação antiga, ativo sem book/setor, renda fixa sem vencimento, lançamentos sem corretora e índices defasados.
- Portfólio: exposição e agrupamento por moeda; exposição por corretora.
- Alertas locais (sino no topo): DARF do mês anterior em aberto, renda fixa vencendo/vencida, preço-alvo do Radar
  atingido, books fora do alvo, proventos dos próximos 7 dias e erros de dados; limiares em Parâmetros.
- Radar: preço-alvo editável por ativo.
- Metas: objetivos de patrimônio ou de renda mensal com progresso, projeção em cenários (±2 p.p.), data estimada
  e aporte necessário, em valores de hoje.

### Corrigido
- Segurança: a API recusa `Host` desconhecido (400) e gravações cuja origem é outro site (403), impedindo que
  páginas abertas no navegador desfaçam importações, restaurem backups ou leiam dados via *DNS rebinding*.
- Segurança: uploads exigem `application/octet-stream` (415 caso contrário); respostas trazem `X-Frame-Options`,
  CSP `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` e `Cross-Origin-Resource-Policy`; planilhas que
  expandem além de 200 MB ou passam de 100 mil linhas são recusadas; backups com triggers ou views não são
  restaurados.
- Dependências Python fixadas nas versões testadas; `pytest` e `ruff` passam para `backend/requirements-dev.txt`.
- "Carregar histórico de cotações" disparado duas vezes seguidas não roda mais duas cargas em paralelo.
- Uploads de extrato/aluguel/backup não bloqueiam mais as demais requisições durante consultas ao banco ou gravação
  do arquivo.
- Cópias "antes da restauração" limitadas às 10 mais recentes; restos `.parcial` de backups/envios interrompidos
  são removidos ao iniciar; o encerramento registra as tarefas que estavam em execução.
- Configurações → Parâmetros: valores padrão dos limiares de alerta (o build da interface falhava na checagem de
  tipos).
- Evolução patrimonial com Mercado igual ao Investido nos meses passados: sem histórico de cotações, o app agora
  carrega automaticamente na inicialização o histórico B3 (COTAHIST) e o complementar (exterior, PTAX, índices).
- Valuation: botão "Salvar premissas" usa a cor padrão da aplicação.
- `iniciar.bat` só abre o navegador quando a API responde (antes abria numa tela de erro por alguns segundos).
- `iniciar.bat` não aborta mais quando o Node.js está indisponível ou a compilação da interface falha: avisa e
  usa a interface já compilada em `frontend\dist`.

## [1.0.0] - 2026-10-31

Primeira versão estável: substitui a planilha de controle de investimentos (Fases 0 a 6).

### Adicionado
- Multi-investidor com grupos e seletor global; IR sempre por CPF.
- Resumo, Portfólio (agrupamentos por estratégia, book, carteira, classe e setor), Rentabilidade (TWR × IBOV, IFIX,
  CDI e IPCA; TIR/XIRR) e Alocação com simulador de aporte.
- Lançamento de operações, proventos e caixa, com eventos societários e câmbio pela PTAX.
- Cotações automáticas (Yahoo Finance), fechamento oficial da B3 (COTAHIST), índices do Banco Central e da B3.
- Configurações: estratégias e books, carteiras, ativos personalizados de renda fixa, parâmetros e regras fiscais.
- Imposto de Renda: apuração mensal, DARF 6015, prejuízo por grupo, exterior (Lei 14.754/2023) e relatório de apoio à
  DIRPF.
- Radar/watchlist, fundamentos (Fundamentus), Status do ativo, Valuation (7 modelos) e Cripto (CoinGecko → Kraken).
- Aluguel de ações (BTC): resumo por ativo e por mês e importação do extrato da corretora.
- Importação dos relatórios Negociação, Movimentação e Proventos recebidos da B3, com prévia e detecção de
  duplicidade.
- Exportação CSV/XLSX das tabelas de qualquer página.
- Backup automático diário, backup manual e restauração validada do banco.
- Importação idempotente da planilha original, com conciliação.
- Versão exibida no menu lateral e em `/api/saude`.

### Corrigido
- Migrações no SQLite falhavam ao recriar tabelas referenciadas por chaves estrangeiras.
- Arquivos da B3 com dimensão declarada como `A1` eram lidos só até a primeira linha.
- Quantidades em texto pt-BR com ponto de milhar (`1.350`) eram lidas como decimais.

[Não lançado]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.14.0...HEAD
[1.14.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.13.1...v1.14.0
[1.13.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.13.0...v1.13.1
[1.13.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.12.2...v1.13.0
[1.12.2]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.12.1...v1.12.2
[1.12.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.12.0...v1.12.1
[1.11.2]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.11.1...v1.11.2
[1.11.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.11.0...v1.11.1
[1.11.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.10.4...v1.11.0
[1.10.4]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.10.3...v1.10.4
[1.10.3]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.10.2...v1.10.3
[1.10.2]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.10.1...v1.10.2
[1.10.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.10.0...v1.10.1
[1.10.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.8.1...v1.9.0
[1.8.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.7.1...v1.8.0
[1.7.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.7.0...v1.7.1
[1.7.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.6.1...v1.7.0
[1.6.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/Cristianosm91/Controle_Investimentos/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Cristianosm91/Controle_Investimentos/releases/tag/v1.0.0
