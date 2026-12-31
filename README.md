<div align="center">

# InvestHub+

**Controle de investimentos pessoal e multi-investidor — carteira, proventos, rentabilidade e imposto de renda, rodando localmente no seu computador.**

![Versão](https://img.shields.io/badge/versão-1.14.0-2E7D32)
![Status](https://img.shields.io/badge/status-estável-2E7D32)
![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-local-003B57?logo=sqlite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-opcional-4169E1?logo=postgresql&logoColor=white)

[Primeiros passos](#primeiros-passos) ·
[Como usar](#como-usar) ·
[Funcionalidades](#funcionalidades) ·
[Regras de cálculo](#regras-de-cálculo) ·
[API](#api) ·
[Changelog](CHANGELOG.md)

</div>

---

## Apresentação

O **InvestHub+** é uma aplicação web **local** que substitui planilhas de controle de investimentos (Google Sheets/Excel). Ela reúne, em um só lugar, as operações, proventos, caixa e cotações de **um ou vários investidores** (família, cônjuge, filhos) e entrega, sem fórmulas manuais:

- **posição e preço médio** calculados conforme as regras da Receita Federal, inclusive em moeda estrangeira (PTAX);
- **rentabilidade** real da carteira (TWR e TIR) comparada a IBOV, IFIX, CDI e IPCA;
- **alocação-alvo** por estratégia, book e ativo, com simulador de aporte;
- **apuração mensal de IR**, DARF 6015 e relatório de apoio à **DIRPF**;
- ferramentas de análise: **Radar**, **Status do ativo**, **Valuation** e **Cripto**.

Tudo roda em `127.0.0.1`: os dados ficam no seu computador, e as únicas chamadas externas são consultas públicas de cotações, câmbio, índices, preços do Tesouro Direto, fundamentos e catálogo de criptos.

### Novidades da versão 1.14.0

O **Resumo** ganha o guia **Comece por aqui**, que mostra o progresso da configuração inicial (investidor, histórico, cotações, estratégias e backup), destaca a próxima etapa e leva direto à tela certa. Em **Configurações → Saúde dos dados**, um único painel reúne atualizações com falha, cotações ausentes ou defasadas, pendências nos lançamentos e a idade do último backup, com atalhos para corrigir. A **Conciliação** passa a apontar possíveis desdobramentos e grupamentos ainda não lançados, com prévia da quantidade e do PM, e a **Rentabilidade** abre mais rápido.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.13.1

Correção de segurança: a navegação entre telas passa a usar o React Router 7.18.8, que corrige vulnerabilidades conhecidas da versão 6, entre elas uma de lentidão por expressão regular (ReDoS). O uso do app não muda.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.13.0

Dois temas novos, **Clareza** (claro) e **Noite de mercado** (escuro), chegam com uma descrição na tela de escolha. Em **Configurações → Aparência**, o tema escolhido é aplicado na hora, sem precisar salvar. A calculadora do preço médio abre pelo ícone ao lado do PM contábil, que agora também aparece na aba Resumo do Portfólio. Ela mostra a fórmula, um gráfico da evolução do PM, a tabela agrupada por ano e a exportação em CSV. As telas abrem mais rápido e os backups voltam a ser um arquivo único.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.12.2

Os dez temas novos estão disponíveis junto dos dois temas Original, que preservam suas cores e contrastes históricos. Em **Configurações → Aparência**, escolha um tema para cada modo, confira a prévia e clique em **Salvar preferências**. O botão de sol/lua alterna entre os temas salvos, sem recarregar a página. As escolhas ficam no armazenamento local deste navegador; não há login na aplicação.

### Novidades da versão 1.12.1

A versão reverte o sistema de temas personalizáveis introduzido na 1.12.0 e restaura a interface anterior. O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.11.2

A prévia de operações distingue valores brutos, taxas e IRRF; as vendas descontam esses valores. A TIR e a conta do dinheiro descontam taxas nas amortizações e restituições. O formulário e os filtros de operações também ficaram mais claros e alinhados.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.11.1

A interface fica mais uniforme nos temas claro e escuro: cards de mesma largura e altura em todas as grades, ícones de traço no topo (investidores, alertas e exportar), barras de rolagem finas, blocos expansíveis com seta no padrão dos ícones e cabeçalho com borda sutil ao rolar. No celular, os indicadores ficam em 2 colunas, **Exportar** vira só ícone e as seções de Configurações viram uma faixa com rolagem horizontal. Textos com quantidade de meses passam a usar singular e plural corretos ("1 mês", "12 meses").
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.11.0

A renda fixa ficou mais simples: **Nova aplicação** cadastra Tesouro Direto (pelo preço oficial do Tesouro, com PU e quantidade de títulos sugeridos e editáveis), CDB, LCI/LCA, poupança ou previdência em um só passo, com modelos prontos. Cada título tem **Resgatar** (prévia de IR e IOF por aplicação, tudo editável antes de confirmar) e **Conferir** (compara a quantidade com o extrato e corrige o que divergir). Há também atualização de saldos em lote, pendências de vencimento e de juros semestrais e importação do Tesouro pelo extrato da B3.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.10.4

A interface corrige quebras de layout em celulares, tablets, notebooks e escalas de 150–175%: tabelas largas rolam dentro do próprio bloco, gráficos não sobrepõem rótulos, filtros e menus do topo não saem da tela e o menu lateral mostra todas as páginas em telas baixas.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.10.3

As exposições ARCA e KRAKEN alinham suas bases com o cartão principal e a paleta clara dos gráficos não usa mais tons rosas.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.10.2

O Resumo ajusta o posicionamento dos períodos na evolução patrimonial, da tabela de referências e dos cards e gráficos de renda passiva, preservando todas as informações e cores existentes.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.9.0

O filtro **Classe de ativo** exibe todas as classes por padrão; marque as desejadas para restringir os resultados ou use **Limpar filtro** para exibir todas novamente.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.8.1

O botão de alternância entre temas agora exibe apenas o ícone de sol ou lua, com nome acessível para leitores de tela.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.8.0

Resumo e Rentabilidade agora permitem analisar retorno simples, TWR e TIR, incluindo a escolha da métrica comparada às referências.
O Portfólio detalha custos, preços médios e recebimentos, enquanto Proventos ganha visões por classe e mercado.
Os seletores aceitam digitação para filtrar opções e a interface pode alternar entre temas claro e escuro.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.7.0

A versão torna os números da carteira mais transparentes. No Portfólio, o botão **ver cálculo** mostra, operação a
operação, como se chegou ao preço médio; a coluna PM traz o PM contábil (IR), o real e o com renda, e os principais
valores mostram a conta ao passar o mouse. Há uma aba de **posições encerradas**. O Resumo ganhou o retorno simples, a
TWR desde o início, o painel **Entender as rentabilidades** (retorno simples × TWR × TIR e a conta do dinheiro) e a
evolução do patrimônio em barras; a Rentabilidade mostra o **risco** do período (volatilidade, Sharpe e drawdown). A
Alocação passa a ter **bandas de rebalanceamento** e a classificação por **exposição real** e tipo de FII. A atualização
aplica uma migração de banco que só adiciona colunas; faça um backup antes de atualizar. O [CHANGELOG](CHANGELOG.md)
contém a relação completa.

### Novidades da versão 1.6.1

A versão melhora a clareza, o alinhamento, a responsividade e a acessibilidade dos filtros de
operações, proventos e rentabilidade. Os filtros de múltipla seleção permitem pesquisar opções,
selecionar todos ou limpar a seleção; menus abertos fecham com `Esc` ou ao clicar fora. A navegação
também preserva o menu lateral recolhido no desktop e usa um drawer sobreposto em telas menores.
O [CHANGELOG](CHANGELOG.md) contém a relação completa.

### Novidades da versão 1.6.0

A versão refina a experiência visual e inclui suporte à restituição de capital nas operações. O [CHANGELOG](CHANGELOG.md)
contém a relação completa.

### Novidades da versão 1.4.0

A barra lateral pode ser recolhida para ampliar a área de conteúdo, com preferência salva entre acessos e menu em drawer em telas menores.

Modelos personalizados de operações e proventos, classe opcional na planilha de operações, edição de classe e bolsa,
desfazer a importação recém-gravada, seleção com Shift e filtros por corretora. A coleta de fundamentos agora diferencia
os motivos de ausência e inclui indicadores básicos do Yahoo Finance para ativos dos EUA. A SEC EDGAR permanece
adiada; a coleta real do Yahoo neste ambiente teve erros de certificado/HTTP 401 e não foi validada com sucesso.
Detalhes e limitações estão no [CHANGELOG](CHANGELOG.md).

### Por que usar

| Na planilha | No InvestHub+ |
|---|---|
| Fórmulas frágeis, quebram ao inserir linhas | Regras de negócio testadas automaticamente |
| Cotação via `GOOGLEFINANCE`, sem histórico confiável | Yahoo Finance no pregão + fechamento oficial da B3 (COTAHIST) + PTAX/índices do Banco Central |
| Um arquivo por investidor | Multi-investidor com grupos e visão consolidada |
| Digitação manual do extrato | Importação dos relatórios da B3 e do extrato de aluguel, com detecção de duplicidade |
| IR calculado "na mão" | Apuração mensal por CPF, compensação de prejuízo por grupo, DARF e DIRPF |
| Backup depende de lembrar | Backup automático diário com restauração validada |

### Destaques

- 👨‍👩‍👧 **Multi-investidor** — seletor global: um investidor, um grupo ou todos consolidados.
- 🔄 **Cotações automáticas** — atualização a cada 15 min no pregão, fechamento oficial e histórico diário desde a primeira operação.
- 📈 **Rentabilidade de verdade** — TWR mensal, TIR/XIRR, retorno real (acima do IPCA), evolução patrimonial e mapa de calor.
- 🏛️ **Renda fixa simples** — Tesouro Direto pelo preço oficial, aplicação e resgate em um passo (com conferência e edição de quantidade, PU, IR e IOF), IR regressivo e IOF por aplicação, vencimentos e juros semestrais pendentes.
- 🎯 **Planejamento** — agenda e projeção de proventos, metas com cenários e alertas locais.
- 🧾 **IR completo** — Brasil (ações, BDR, ETF, opções, day trade, FII) e exterior (Lei 14.754/2023).
- 📥 **Importação** — planilha original (idempotente) e relatórios da Área do Investidor da B3, com lotes que podem ser desfeitos.
- 📤 **Exportação** — CSV e XLSX de qualquer tela, com tipos (moeda, %, data) preservados.
- 🔒 **Privado** — local, sem conta, sem nuvem obrigatória; CPF sempre mascarado.

---

## Sumário

- [Apresentação](#apresentação)
- [Primeiros passos](#primeiros-passos)
- [Como usar](#como-usar)
- [Telas da aplicação](#telas-da-aplicação)
- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Requisitos](#requisitos)
- [Instalação e execução](#instalação-e-execução)
- [Banco de dados: SQLite ou PostgreSQL](#banco-de-dados-sqlite-ou-postgresql)
- [Importando a planilha](#importando-a-planilha)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Regras de cálculo](#regras-de-cálculo)
- [API](#api)
- [Testes e qualidade](#testes-e-qualidade)
- [Perguntas frequentes](#perguntas-frequentes)
- [Versionamento e contribuição](#versionamento-e-contribuição)
- [Roadmap](#roadmap)
- [Privacidade e segurança](#privacidade-e-segurança)
- [Aviso legal](#aviso-legal)

---

## Primeiros passos

Pré-requisitos: **Windows**, **Python 3.12+** e **Node.js 20+** (detalhes em [Requisitos](#requisitos)).

```bat
git clone https://github.com/Cristianosm91/Controle_Investimentos.git
cd Controle_Investimentos
iniciar.bat
```

Pronto: o navegador abre em **http://127.0.0.1:8000**. Na primeira execução o `iniciar.bat` prepara o ambiente Python, as dependências e o banco de dados, e pergunta se você quer recompilar a interface ou usar o build existente. Para encerrar, pressione `Ctrl+C` no terminal ou rode `parar.bat`.

> Os dados ficam em `%LOCALAPPDATA%\InvestHub\investhub.db`, fora de pastas sincronizadas. Nada precisa ser configurado para começar.

---

## Como usar

Roteiro recomendado para quem está começando. A versão e a navegação ficam no menu lateral; o **seletor de investidor**, os **alertas** e o menu **Exportar** (CSV/XLSX) ficam no topo de todas as telas.

No **🏠 Resumo**, o guia **Comece por aqui** acompanha este roteiro: mostra quantas etapas já foram concluídas (investidor, histórico, cotações e, opcionalmente, estratégias e backup), destaca a próxima e leva direto à tela certa. O progresso é calculado a partir dos dados de todos os investidores, sem depender do seletor do topo. O guia some sozinho quando as etapas obrigatórias terminam; **Ocultar guia** o esconde antes disso, e a escolha fica salva neste navegador.

### 1. Cadastre os investidores

Em **⚙️ Configurações → Investidores**, cadastre cada pessoa (nome e CPF — exibido sempre mascarado). Se quiser ver patrimônios somados, crie um **grupo** (ex.: *Família*). O seletor no topo passa a filtrar todas as telas por investidor, grupo ou todos.

### 2. Traga o histórico

Escolha a forma que combina com você (é possível combinar as origens):

| Origem | Onde | Quando usar |
|---|---|---|
| **Planilha antiga** | Linha de comando ([Importando a planilha](#importando-a-planilha)) | Migração inicial a partir da planilha de controle |
| **Extratos** | Botão **Importar extrato** em *Operações* e *Proventos* | Relatórios da B3 (*Negociação*, *Movimentação* e *Proventos recebidos*) ou modelos personalizados de operações e proventos |
| **Modelos personalizados** | Links de download em *Operações* e *Proventos*; importação no mesmo diálogo de extratos | Planilhas do app, com classe opcional nas operações e campos de proventos |
| **Extrato de aluguel** | Botão de importação em *Aluguel (BTC)* | Extrato da conta da corretora (`.xlsx`/`.csv`) |
| **Digitação** | *Operações*, *Proventos* e *Caixa* | Lançamentos do dia a dia |

Todas as importações mostram uma **prévia** antes de gravar e marcam linhas *Já existe* ou *Verificar* — reimportar o mesmo arquivo não duplica nada.
Após gravar um lote no diálogo de extratos, **Desfazer esta importação** remove seus lançamentos mediante confirmação.
Ao fechar o diálogo, os lotes continuam disponíveis em **Configurações → Importações**. Desfazer não exclui os cadastros
de ativos ou corretoras criados durante a importação.

### 3. Carregue cotações e índices

Na primeira inicialização após importar, o app baixa sozinho o histórico da B3 (COTAHIST) e o complementar (exterior, criptos, PTAX e índices). Se algo ficar pendente, use **Configurações → Saúde dos dados**, **Configurações → Atualizações** ou o aviso **Carregar histórico de cotações** em *Rentabilidade*. Depois disso, os jobs automáticos mantêm tudo em dia.
Fundamentos têm atualização semanal às segundas-feiras, às 8h (horário de São Paulo), e execução manual em
**Configurações → Atualizações → Fundamentos B3 (Fundamentus) e ativos dos EUA (Yahoo Finance)**.

### 4. Organize a carteira

Em **Configurações**:

- **Estratégias & Books** — defina estratégias (ex.: *Dividendos*, *Crescimento*) e books, com o peso de cada um e o mapeamento classe → book (com exceções por ativo).
- **Carteiras** — peso-alvo, preço-teto e ranking dos ativos.
- **Corretoras** — visualize e edite os cadastros compartilhados. Para unir duplicatas, edite a corretora de origem,
  selecione a corretora que será mantida e confirme. Operações, proventos e caixa de todos os investidores passam
  para o destino; os nomes anteriores ficam como apelidos para as importações. A união não tem desfazer automático:
  faça backup antes. CNPJs diferentes impedem a união até correção manual.
- **Ativos personalizados** — edição dos títulos de renda fixa (rendimento automático por CDI, SELIC, IPCA, IGP-M, prefixado ou saldo manual, vencimento, isenção de IR e liquidez diária). Para cadastrar e aplicar em um passo, use **Renda fixa → Nova aplicação**.
- **Classes dos ativos** — lista as posições abertas do filtro de investidores por padrão; troque para **Todos os ativos** e busque pelo ticker para corrigir também ativos sem posição aberta. Classe, bolsa, moeda, setor e subsetor são editáveis. Setor e subsetor não são obtidos automaticamente pelas fontes atuais; preencha-os para habilitar a exposição setorial. O tipo do FII pode ser inferido desses campos ou do segmento disponível nos fundamentos e sobrescrito manualmente. A correção de moeda exige confirmação e backup quando há lançamentos: relabela todas as operações e proventos do ativo, de todos os investidores, sem converter preços, taxas, IRRF ou valores, e recalcula o câmbio pela PTAX de cada data (BRL = 1). Use apenas quando os números já foram informados na moeda correta e o cadastro estava errado: 3 BRL passa a ser 3 USD, não 3 ÷ PTAX. Sem PTAX ou backup, nada é alterado. Movimentos de Caixa não possuem vínculo com ativo e não são modificados. Para ativos internacionais, selecione a bolsa real (NASDAQ, NYSE, NYSEARCA, NYSEAMERICAN ou BATS); BVMF usa o sufixo `.SA` no Yahoo. Após salvar, execute as atualizações de cotações, histórico e fundamentos. O cadastro é compartilhado: a classe afeta o histórico, a alocação e a apuração fiscal de todos os investidores que usam esse ativo.
- **Parâmetros** e **Imposto de renda** — data de início do caixa automático, regras fiscais com vigência e prejuízo inicial.

Em **Qualidade dos dados**, possíveis duplicatas de corretoras são avisos globais, não uma união automática: são
comparados nomes sem diferença de acentos, maiúsculas e espaços extras, ou uma primeira palavra isolada contra um
nome completo, como `XP` e `XP Investimentos`. A comparação não identifica todas as duplicidades e pode sugerir
instituições distintas; confira antes de unir. Se uma importação encontrar um nome ambíguo, corrija os cadastros.
Antes de atualizar o schema, faça backup; a migração de apelidos não admite downgrade automático, pois isso descartaria
os nomes preservados. Para retornar à versão anterior, use um backup anterior compatível.

### 5. Acompanhe no dia a dia

No desktop, use o botão ao lado do nome **InvestHub+** para recolher ou expandir o menu lateral;
o estado fica salvo neste navegador. Em telas de até 720 px, use **Abrir menu** no topo para abrir
o drawer e feche-o pelo botão de fundo, por um item de navegação ou com `Esc`. O topo permanece
visível e reúne exportação, alertas e seleção de investidores; no celular, **Exportar** aparece só
como ícone para o seletor de investidores caber inteiro. Ao rolar a página, uma borda sutil separa o topo
do conteúdo.

Nos quadros e gráficos que exibem **?**, passe o mouse ou navegue até o botão pelo teclado para consultar
a origem e a forma de cálculo do indicador. Pressione Esc para fechar a explicação.

| Quero... | Vá em |
|---|---|
| Ver patrimônio, lucro, TIR e TWR do mês/ano | **🏠 Resumo** |
| Ver posições, PM, lucro e exposição por book/classe/setor/moeda/corretora | **💼 Portfólio** |
| Comparar com IBOV, IFIX, CDI e IPCA (e ver o retorno real) | **📈 Rentabilidade** |
| Acompanhar dividendos, a agenda e a projeção dos próximos 12 meses | **💰 Proventos** |
| Acompanhar o aluguel de ações | **🤝 Aluguel (BTC)** |
| Saber quanto vale minha renda fixa líquida de IR e quando vence | **🏛️ Renda fixa** |
| Aplicar ou resgatar Tesouro, CDB, LCI/LCA e conferir as quantidades com o extrato | **🏛️ Renda fixa** → *Nova aplicação*, *Resgatar* e *Conferir* |
| Saber quanto comprar de cada ativo no próximo aporte | **⚖️ Alocação** (simulador de aporte) |
| Acompanhar um objetivo (patrimônio ou renda) | **🎯 Metas** |
| Monitorar ativos que ainda não tenho (com preço-alvo) | **📡 Radar** |
| Analisar um ativo, carteira ou book em detalhe | **🔎 Status do ativo** · **🧮 Valuation** |
| Acompanhar criptomoedas | **🪙 Cripto** |
| Ver o que precisa de atenção (DARF, vencimentos, preço-alvo, desvios) | **🔔 Alertas** no topo |

### 6. Feche o mês do IR

Em **🧾 Imposto de Renda**, escolha o CPF e o ano: a tela mostra a apuração mês a mês, o DARF 6015 a recolher (com acúmulo abaixo de R$ 10) e permite registrar DARFs pagos. No início do ano, use o **relatório de apoio à DIRPF** (bens e direitos, rendimentos isentos e tributados, prejuízos a transportar), com exportação CSV e impressão/PDF.

### 7. Proteja e compartilhe os dados

- **Saúde dos dados** — painel único em **Configurações → Saúde dos dados** com quatro verificações: atualizações automáticas com falha ou parciais (com **Tentar de novo**), posições abertas sem cotação ou com cotação anterior ao último pregão esperado (com **Atualizar cotações**), pendências nos lançamentos e idade do último backup (atenção quando passa de 2 dias, com **Fazer backup agora**). Cada item mostra o estado em texto e ícone, o escopo (filtro do topo, todas as fontes ou banco inteiro) e o atalho para corrigir.
- **Backup** — automático todo dia (mantém os 10 mais recentes); manual, download e restauração em **Configurações → Backup**.
- **Importações** — cada arquivo importado pode ser desfeito em **Configurações → Importações**.
- **Qualidade dos dados** — pendências que distorcem posição, rentabilidade ou IR em **Configurações → Qualidade dos dados**.
- **Exportação** — botões **CSV** e **XLSX** no topo de qualquer tela exportam as tabelas visíveis.

---

## Telas da aplicação

| Menu | Rota | Resumo |
|---|---|---|
| 🏠 Resumo | `/` | Patrimônio, lucros, retorno simples, TWR e TIR (com "Entender as rentabilidades"), proventos/YoC 12m, TWR e retorno real × referências, evolução do patrimônio em barras ou linhas e maiores altas e baixas do dia |
| 💼 Portfólio | `/portfolio` | Posições, posições encerradas, calculadora do preço médio, agrupamentos com subtotais, gráficos de exposição (inclusive moeda, corretora, exposição real e tipo de FII), filtro de classes e colunas de valuation |
| 📈 Rentabilidade | `/dashboard` | TWR acumulado e real, risco (volatilidade, Sharpe, drawdown), conta do dinheiro do período, evolução patrimonial, resultado mensal e mapa de calor |
| 🔎 Conciliação | `/conciliacao` | Compara posição e custo informados pela corretora com os valores calculados pelo app em uma data, com histórico das operações consideradas |
| 💰 Proventos | `/proventos` | Lançamentos, matrizes ano × mês e ativo × mês, agenda e projeção de 12 meses |
| 🤝 Aluguel (BTC) | `/aluguel` | Remuneração por ativo e mês; importação do extrato |
| 🏛️ Renda fixa | `/renda-fixa` | Nova aplicação (Tesouro, CDB/LCI/LCA e aportes), resgate com prévia editável, conferência de quantidades, atualização de saldos em lote, pendências de vencimento e juros semestrais, valor líquido de IR/IOF por aplicação e projeção no vencimento |
| 🔁 Operações | `/operacoes` | Compras, vendas, day trade e eventos societários |
| 🏦 Caixa | `/caixa` | Aportes, saques e saldo por corretora e moeda |
| 📄 Relatórios | `/relatorios` | Relatórios de operações, proventos e caixa, com filtros, exportação Excel/PDF e histórico de alterações |
| ⚖️ Alocação | `/alocacao` | Alvo × atual com bandas de rebalanceamento e simulador de aporte |
| 🎯 Metas | `/metas` | Objetivos de patrimônio ou renda com projeção, cenários e aporte necessário |
| 📡 Radar | `/radar` | Watchlist com fundamentos, indicadores de preço e preço-alvo |
| 🪙 Cripto | `/cripto` | Catálogo CoinGecko, preços, histórico e monitor de vendas |
| 🔎 Status do ativo | `/status` | Drill-down por ativo, carteira ou book |
| 🧾 Imposto de Renda | `/ir` | Apuração mensal, DARFs, exterior e DIRPF |
| 🧮 Novo valuation | `/novo-valuation` | Sete modelos de preço justo com premissas editáveis; aceita qualquer ticker digitado |
| 🗂️ Meus valuations | `/meus-valuations` | Último preço justo de cada ativo calculado, mesmo fora da carteira, e os dois cálculos anteriores |
| ⚙️ Configurações | `/configuracoes` | Investidores, estratégias, carteiras, ativos, parâmetros, IR, saúde dos dados, qualidade dos dados, importações, atualizações e backup |

---

## Funcionalidades

| Área | O que faz |
|---|---|
| **Multi-investidor** | Cadastro de investidores (com CPF mascarado) e grupos (ex.: Família). Seletor global filtra todas as páginas: um investidor, um grupo ou todos consolidados. **Excluir com todos os dados** (Configurações → Investidores) apaga o investidor e seus lançamentos, proventos, caixa, DARFs, prejuízo inicial e metas exclusivas, depois de gerar um backup verificado (`…-antes-exclusao-investidor-manual.db`); exige digitar o nome para confirmar e é bloqueada quando não há backup disponível (PostgreSQL). Ativos, corretoras e grupos são preservados. |
| **Resumo** | Patrimônio, lucro aberto/total, **retorno simples** (sobre o aportado ou sobre o investido, escolha salva no navegador), **TWR desde o início** e TIR, com o painel **Entender as rentabilidades** (as três medidas lado a lado, a conta do dinheiro, o risco e uma explicação em texto gerada por regras fixas, sem enviar dados para fora). Proventos e YoC dos últimos 12 meses, rentabilidade (TWR) no mês/ano/12 meses/desde o início comparada a IBOV, IFIX, CDI e IPCA, retorno real (descontado o IPCA), **evolução do patrimônio** em barras ou linhas, com períodos anual, 6/12 meses, 2/3/5 anos ou desde o início e agrupamento mensal ou anual. A evolução traz o resumo do período (compras, vendas e amortizações, proventos, valorização e crescimento), orientação inicial e maiores altas e baixas do dia. A qualidade das cotações por origem/data/idade fica em Configurações → Dados → Qualidade dos dados. As dicas dos cards mostram a conta com os números. O filtro **Classe de ativo** exibe todas por padrão; marque uma ou várias para restringir os resultados e use **Limpar filtro** para exibir todas novamente. |
| **Rentabilidade** | Filtros de período: anual, 6 e 12 meses, 2, 3 e 5 anos ou desde o início. Retorno simples, TWR e TIR anualizada no período; gráfico de retorno acumulado comparado às referências com escolha entre as três métricas (TIR e referências anualizadas); retorno mensal e mapa de calor alternáveis entre TWR, retorno simples e TIR mensal equivalente. Também mostra retorno real, **risco no período** (volatilidade anualizada, índice de Sharpe contra o CDI, drawdown máximo com pico e vale, queda desde o topo), **Entender a rentabilidade do período** (conta do dinheiro e explicação), evolução patrimonial (mercado × investido) e componentes mensais registrados. Não atribui parcela de retorno ao câmbio nem altera TWR/TIR. |
| **Portfólio** | Posições abertas com abas Resumo, Rentabilidade, Proventos e Valuation, e aba **Encerradas** (posições já zeradas, com início, encerramento, swing trade, day trade, proventos, aluguel e resultado total). A aba Resumo inclui PM contábil, investido e lucro aberto. Rentabilidade separa PM **contábil** (usado no IR), **real** (só o dinheiro desembolsado) e **ajustado** (desconta proventos e aluguel), além de custo contábil e custo real (capital investido); o ícone de calculadora ao lado do PM contábil abre a calculadora do preço médio, com a fórmula, o gráfico da evolução do PM, cotas, custo e PM depois de cada operação (agrupados por ano) e exportação em CSV. A aba Proventos não mostra PM e separa os valores totais históricos e dos últimos 12 meses de proventos e aluguel. Tooltips mostram a conta dos PMs e custos. Tabela ordenável, agrupamento por estratégia, book, carteira, classe, exposição real, tipo de FII, setor ou moeda com subtotais, gráficos de exposição (book, classe, setor, moeda, ativo, corretora, exposição real, FIIs por tipo, ARCA e KRAKEN), visão consolidada ou separada por investidor e, opcionalmente, saldo em caixa somado ao patrimônio. Filtro de classes (só uma, algumas ou todas exceto uma). ARCA e KRAKEN usam as posições selecionadas, com custo quando falta cotação; incluem o caixa configurado apenas sem filtro de classes, ao contrário dos demais gráficos de posições, que não incluem caixa. A aba Valuation mostra os preços do último cálculo e a margem de segurança. |
| **Valuation** | Meus valuations lista os cálculos de todos os ativos, inclusive os que estão fora da carteira. Na aba Valuation do Portfólio, a margem é `(preço justo de referência − cotação atual) / preço justo de referência`: a referência pode ser um modelo ou a média aritmética dos modelos disponíveis (padrão). A média é calculada sem arredondamento intermediário; a margem é exibida com duas casas decimais. Sem cotação ou preço justo positivo, a margem fica indisponível. As rotas antigas `/valuation` e `/valuations-salvos` redirecionam para os novos endereços. |
| **Operações** | Lançamento, edição e exclusão pela interface; histórico com filtros por mercado, classe, ativo, evento, corretora e período (atalhos anual, 6/12 meses, 2/3/5 anos e desde o início, ou datas personalizadas). Os filtros de mercado, classe e ativo são multisseleção e oferecem pesquisa quando há muitas opções; a seleção pode ser individual ou por intervalo com Shift e a exclusão é múltipla. Trocas de ticker podem criar e vincular as pernas de saída/entrada em conjunto ou ser lançadas individualmente e vinculadas depois. Compra, venda, day trade e eventos societários; IRRF em coluna própria e valor bruto na tabela. A prévia de venda distingue bruto, valor após taxas e líquido após IRRF; na compra mostra o bruto e o total com taxas e IRRF. Em cripto a prévia é em USD e converte as taxas pela moeda própria. Eventos longos aparecem abreviados (Desd./Grup., Troca Ticker e Venda subscr.), com legenda no botão “?” do cabeçalho; a exportação mantém os nomes completos. Observações longas são truncadas visualmente e podem ser lidas ao passar o mouse. Câmbio preenchido automaticamente pela PTAX; em ativos personalizados, o preço vem da cota da data. |
| **Conciliação** | Compara, por investidor, ativo e data, quantidade e custo informados no extrato com o cálculo do app; mostra diferenças e as movimentações consideradas (inclui origem, taxas, IRRF e câmbio). É somente leitura e não altera lançamentos. |
| **Proventos** | Lançamento, edição e exclusão de dividendos, JCP, rendimentos, bonificações e amortizações, com IRRF e conversão cambial; filtros por ticker, classe, corretora e período (atalhos anual, 6/12 meses, 2/3/5 anos e desde o início, ou datas personalizadas), seleção com Shift e exclusão múltipla. Matriz mensal ano × mês e ativo × mês, além de tabelas agrupadas por classe/ano e mercado/ano, com todos os meses e total para todos os anos disponíveis. **Agenda e projeção**: pagamentos lançados a receber e projeção dos próximos 12 meses (valor por cota na data-com × quantidade atual), com YoC projetado por ativo. |
| **Renda fixa** | **Nova aplicação** em um passo: Tesouro Direto (título escolhido no catálogo oficial, PU e quantidade de títulos sugeridos e editáveis), título novo (CDB, LCI, LCA, poupança, previdência… com modelos prontos que preenchem indexador, isenção e liquidez) ou aporte em título existente. **Resgatar** por valor, por quantidade ou total, com prévia do PU/cota, IR e IOF por aplicação (PEPS), todos editáveis antes de confirmar. **Conferir** compara a quantidade com o extrato e corrige quantidade/preço de aplicações e resgates. **Atualizar saldos** grava de uma vez os saldos dos títulos sem preço oficial. **Pendências** sugerem o resgate de títulos vencidos e os juros semestrais do Tesouro ainda não lançados. Mostra valor bruto, IOF, IR, líquido hoje, próximos vencimentos e líquido projetado no vencimento. |
| **Metas** | Objetivos de patrimônio ou de renda mensal de proventos, por investidor ou grupo: progresso, projeção com aportes e rentabilidade real em três cenários, data estimada para atingir e aporte necessário para o prazo. |
| **Alertas** | Sino no topo, calculado localmente: DARF do mês anterior em aberto, renda fixa vencendo ou vencida, preço-alvo do Radar atingido, books fora do alvo, proventos dos próximos 7 dias e erros nos dados. Limiares em Configurações → Parâmetros. |
| **Aluguel (BTC)** | Remuneração bruta, taxa de intermediação, IRRF e líquido do aluguel de ações (doador) por ativo e por mês, com filtro de ano; lista e cadastro dos lançamentos com atalhos anual, 6/12 meses, 2/3/5 anos e desde o início, além de datas personalizadas; importação do extrato da conta da corretora (.xlsx/.csv) com prévia e detecção de duplicidade. |
| **Caixa** | Aportes, saques, créditos e débitos por investidor e corretora, com saldo por corretora e moeda e atalhos de período anual, 6/12 meses, 2/3/5 anos e desde o início nas datas da lista. A partir de uma data configurável, compras, vendas, amortizações e proventos líquidos movimentam o saldo automaticamente. |
| **Relatórios** | Montador de relatórios de operações, proventos ou caixa com filtros por período (atalhos anual, 6/12 meses, 2/3/5 anos e desde o início, ou datas personalizadas), evento, corretora e, quando aplicável, ativo/classe; exportação Excel/PDF e histórico local das alterações de lançamentos, com valores anteriores e novos. A prévia limita a exibição a 100 linhas; as exportações incluem o resultado completo (até 100.000 registros). |
| **Alocação** | Peso-alvo (estratégia × book × peso do ativo na carteira) × atual por estratégia, book e ativo; **bandas de rebalanceamento** por book e por meta ARCA/KRAKEN, com a situação abaixo/dentro/acima; simulador de aporte (só comprar ou rebalanceamento completo, respeitando o preço-teto, opcionalmente só nos books fora da banda) com valor e quantidade sugeridos. |
| **Radar** | Watchlist com cadastro de novos tickers B3 e acompanhamento de ativos existentes: cotação, preço-alvo com alerta, fundamentos B3 (Fundamentus) e indicadores básicos dos EUA (Yahoo Finance, cobertura variável e uso pessoal conforme os termos da fonte), variações de 1/7/14 dias, drawdown de 60 dias, faixa de 52 semanas, estimativa de Graham e YoC. |
| **Status do ativo** | Drill-down por ativo, carteira ou book: investido, mercado, lucro aberto, proventos 12 meses, YoC, trades swing/day trade, distribuição do resultado e linha do tempo de operações e proventos. No escopo por ativo, filtra posições no lucro ou prejuízo pelo resultado total (lucro aberto + trades + proventos + aluguel). |
| **Valuation** | Graham, Bazin, DCF (FCFE 5 anos), Gordon, P/L histórico e setorial e P/VP justificado, com premissas editáveis salvas por ativo; TIR/XIRR e TWR mensal do ativo. Não é recomendação de investimento. |
| **Imposto de Renda** | Apuração mensal por CPF (ações, BDR, ETF, opções, day trade, FII) com isenção de R$ 20 mil, compensação de prejuízo por grupo, abatimento de IRRF e DARF 6015 com acúmulo abaixo de R$ 10; registro de DARFs pagos; exterior (GCAP até 2023, anual pela Lei 14.754/2023 desde 2024); relatório de apoio à DIRPF com exportação CSV e impressão/PDF. |
| **Configurações** | Investidores, estratégias e books (com classe → book e exceções por ativo), carteiras (peso-alvo, preço-teto, ranking), ativos personalizados (renda fixa com rendimento por CDI/SELIC/IPCA/IGP-M/prefixado ou saldo manual, vencimento e isenção de IR), classes e bolsas das posições abertas, parâmetros (inclusive limiares dos alertas), imposto de renda (regras fiscais com vigência, prejuízo inicial), saúde dos dados (painel único de atualizações, cotações, pendências e backup), qualidade dos dados, importações (desfazer lote), status das atualizações e backup. |
| **Cotações** | Atualização automática no pregão (Yahoo Finance, B3 e EUA), fechamento oficial da B3 (COTAHIST) e câmbio pela PTAX do Banco Central. Histórico diário desde a primeira operação. Status das atualizações em Configurações, com três estados: **Concluída**, **Concluída com falhas** (alguma fonte falhou ou respondeu vazio; detalhes abaixo do status) e **Falhou**. No Portfólio e no Resumo, ativos com cotação automática anterior ao último pregão esperado (dia útil anterior; para cripto, mais de 1 dia) mostram o selo **"Cotação de dd/mm"** e um aviso com a quantidade de ativos desatualizados; feriados da bolsa não são considerados. |
| **Importação** | Importa a planilha de controle existente (`.xlsx`) de forma idempotente e concilia o resultado com os valores calculados pela própria planilha. Importa modelos personalizados de operações/proventos e relatórios **Negociação**, **Movimentação** e **Proventos recebidos** da B3, com prévia, comparação por ativo/data com lançamentos existentes e correção de linhas. Divergências são somente informativas; nada é ajustado automaticamente. O lote pode ser desfeito no diálogo ou em Configurações. |
| **Exportação** | Botões **CSV** e **XLSX** no topo de todas as páginas: exportam as tabelas visíveis (uma aba por tabela no XLSX, com moeda, percentual, número e data tipados); listas paginadas saem completas, com o filtro atual. |
| **Backup** | Backup automático diário (mantém os 10 mais recentes) e manual em `%LOCALAPPDATA%\InvestHub\backups`; todo backup é verificado com `PRAGMA integrity_check` (arquivo inválido é descartado, sem apagar backups válidos anteriores). Cópia opcional de cada backup para outra pasta/disco (`INVESTHUB_BACKUP_COPIA_DIR`). Download e restauração validada (cópia do banco atual antes de restaurar — mantidas as 10 mais recentes — e migração automática de backups antigos; se a migração do backup restaurado falhar, o banco anterior volta automaticamente). O `iniciar.bat` gera um backup verificado (`…-antes-migracao-manual.db`) antes de aplicar migrações pendentes. Backups manuais nunca são apagados automaticamente; dados excluídos continuam nos backups existentes. |
| **Cripto** | Busca no catálogo CoinGecko, vínculo por identificador canônico, preços USD/BRL, variações 24h/7d/30d, capitalização, histórico e posições. O gráfico mantém períodos próprios de 7/30/90 dias, limitado a 90 dias pela fonte disponível. Operações preservam valores em BRL/USD/EUR/GBP e taxas em moeda própria, com PTAX histórico e preferência local de exibição. CoinGecko principal; Kraken como fallback somente de preço para moedas com vínculo verificado. Monitor mensal de vendas/ganhos por investidor, sem calcular imposto ou DARF. |
| **Navegação e acessibilidade** | Menu lateral recolhível no desktop, com preferência persistida; drawer sobreposto em telas de até 720 px; foco devolvido ao controle ao fechar, navegação por teclado, link para pular ao conteúdo, título da aba por tela e explicações contextuais acessíveis por foco ou mouse. |

### Cripto: fontes e limites

- Adicione uma moeda em **Cripto**, ou vincule um ativo `CRIPTO` existente ao ID CoinGecko. Símbolos repetidos não são tratados como a mesma moeda.
- Novos ativos usam USD; o vínculo de ativos existentes preserva moeda e operações. Registre compras/vendas em **Operações** em BRL, USD, EUR ou GBP; os valores e a moeda original são preservados, assim como a moeda própria das taxas.
- O câmbio histórico usa a PTAX de venda da data, ou o último fechamento anterior quando não há boletim. A conversão para USD é `PTAX da moeda / PTAX do USD` (ambas em BRL); taxas manuais também ficam registradas. O câmbio atual é usado somente para valores de mercado atuais.
- Na tela **Cripto**, escolha BRL, USD, EUR ou GBP para exibir posição, custo e valor de mercado; a preferência fica salva neste navegador. Trocas vinculadas entre ativos cripto preservam o custo total e os metadados cambiais nas duas pernas.
- **Atualizar cripto** e o job próprio atualizam somente ativos cadastrados com cotação automática, inclusive nos fins de semana. Snapshots são persistidos; a tela informa data/fonte e sinaliza dados com mais de duas horas.
- Busca: cache de cinco minutos; gráfico USD: até 90 dias, cache de 15 minutos. Falhas de rede/rate limit são informadas; não é gerado histórico fictício. No fallback Kraken, capitalização e variações ficam indisponíveis. Moedas sem vínculo Kraken verificado não usam ticker como aproximação.
- **Histórico para a Rentabilidade:** os fechamentos diários das criptos com operação vêm do Yahoo Finance (`BTC-USD` etc.; `NANO` → `XNO-USD`, `SUI` → `SUI20947-USD`) junto com o histórico complementar — completo em **Configurações → Atualizações**, últimos 45 dias na rotina diária. Antes do lançamento de cada moeda não há preço, e o mês usa o custo.
- Valores monetários persistidos têm oito casas decimais; preços que arredondariam a zero não são gravados. Capitalização usa precisão ampliada.
- O monitor soma vendas brutas de todas as criptos **por investidor**, incluindo taxas no cálculo dos ganhos/perdas e custo histórico anterior ao ano. O limite de R$ 35 mil é apenas referência: **não confirma isenção**, não classifica custódia/regime fiscal e não altera P10. A apuração existente de exterior permanece independente; consulte orientação fiscal.
- Execute `python -m alembic upgrade head` antes de iniciar a versão com cripto.

### Extrato da B3: o que é importado

- **Negociação** → compras e vendas (mercado à vista, fracionário — o sufixo `F` é removido — e opções). Compra e venda do mesmo ativo no dia com quantidades iguais é marcada como day trade; quantidades diferentes ficam como *Verificar*. Termo, futuro e exercício de opções não são importados.
- **Movimentação** → dividendos, JCP (valor líquido creditado), rendimentos, amortizações (reduzem o custo) e desdobramentos. **Tesouro Direto** entra como aplicação (*Compra*), resgate (*Venda*, *Resgate*, *Vencimento*) ou juros semestrais, com o título identificado pelo nome e ano e o vencimento pelo catálogo oficial do Tesouro; IR/IOF retidos no resgate não vêm no relatório e podem ser ajustados depois. Liquidações, aluguel (BTC) e eventos que exigem dados ausentes no relatório (grupamento, bonificação, incorporação, subscrição, frações) aparecem como *Não importado*, com o motivo.
- O relatório é de um CPF: escolha o investidor. A B3 não informa corretagem/emolumentos — as taxas entram zeradas.
- **Proventos recebidos** → dividendos, JCP, rendimentos e reembolsos de proventos de ações emprestadas (gravados como *Reembolso de JSCP*, como na planilha — confira o tipo); o valor do relatório já é líquido.
- Duplicidade: a soma diária por ativo e evento é comparada com o que já existe (planilha, digitação ou importação anterior); igual = *Já existe*, diferente = *Verificar* (importa só se marcado). Reimportar o mesmo arquivo não duplica.
- Ativos e corretoras ausentes são cadastrados; a classe é deduzida do ticker/nome do produto — confira em Configurações.

### Modelos para preencher

Baixe os modelos personalizados nos links de *Operações* e *Proventos*, ou os modelos B3 no diálogo
**Importar extrato** aceita relatórios da B3 e modelos personalizados de operações e proventos. O modelo de aluguel fica em *Aluguel → Importar extrato da corretora*.
Cada `.xlsx` contém uma aba de dados e a aba **Instruções**, com significado das colunas e exemplos que não são importados automaticamente.

| Modelo | Identificador na API | Campos e comportamento |
|---|---|---|
| Operações personalizado | `planilha-operacoes` | `ativo`, `classe` opcional, `date`, `evento`, `qtd`, `preco`, `taxas`, `corretora`, `irrf`, `moeda`. Aceita os eventos documentados na aba Instruções. |
| Proventos personalizado | `proventos-planilha-personalizada` | `ativo`, `date`, `evento`, `valor`, `irrf`, `taxas`, `moeda`, `corretora`, `date_com`, `obs`. Tipos específicos são convertidos para os eventos documentados pelo app. |
| Relatórios B3 | `b3-negociacao`, `b3-movimentacao`, `b3-proventos` | Layout dos relatórios correspondentes; a prévia informa linhas não importáveis. |
| Extrato de aluguel | `aluguel` | Remuneração de aluguel, taxas e IRRF no layout reconhecido pelo importador. |

Download: `GET /api/modelos/{identificador}`. Importe operações/proventos personalizados pelo mesmo diálogo dos extratos.
Arquivos antigos de operações **sem a coluna classe continuam aceitos**. A classe explícita é aplicada somente a ativos novos;
sem ela, o importador usa a inferência existente. Use `STOCK`, `REIT` ou `ETF_US` e a moeda real para o exterior.
Isso não identifica automaticamente a bolsa: confira **Classes dos ativos** e selecione o mercado correto antes de atualizar.
A prévia permite editar campos de linhas rejeitadas e revalidar o arquivo.

### Seleção e exclusão de lançamentos

Em **Operações** e **Proventos**, filtre por corretora, ticker, classe e período antes de selecionar.
Clique nas caixas para alternar linhas individualmente (inclusive com Ctrl/Cmd); Shift+clique seleciona um intervalo
na página atual. A caixa do cabeçalho marca ou desmarca a página inteira. **Excluir selecionados** pede confirmação e
informa eventuais falhas por registro. Não confunda excluir lançamentos com desfazer um lote: a exclusão manual não tem desfazer.

### Fundamentos: fontes, cobertura e falhas

- **B3:** Fundamentus, tabelas de ações e FIIs/Fiagro; a classe cadastrada define a tabela esperada.
- **EUA:** Yahoo Finance via `yfinance` nos mercados NASDAQ, NYSE, NYSEARCA, NYSEAMERICAN e BATS.
  São gravados os indicadores disponíveis, como P/L, P/VP, DY, P/S, ROE, margens, liquidez corrente e valor de mercado.
  Não há assinatura ou chave de API paga; o uso dos dados deve respeitar os [termos do Yahoo](https://github.com/ranaroussi/yfinance#legal-stuff).
- A fonte e a data do snapshot são retornadas em `/api/fundamentos`. A data de referência do Yahoo é a data da coleta,
  **não a data do balanço**. Não há garantia de dados completos, atuais ou de acesso contínuo.
- FFO/AFFO de REITs e métricas específicas de ETFs não são calculados; campos ausentes ficam indisponíveis.
- O resultado da tarefa separa **sem dados na fonte**, **falhas de consulta**, **mercados não suportados**,
  **classe incompatível** quando detectável nas tabelas e **ticker histórico**.
- Para BRDT3 e VIIA3 ausentes na fonte, são sugeridos VBBR3 e BHIA3, respectivamente. O app não troca tickers,
  movimenta posições ou aplica eventos societários automaticamente; confira o histórico antes de qualquer correção manual.
- Respostas vazias do Yahoo são reportadas como falha. Neste ambiente, a consulta real apresentou erro de certificado e
  HTTP 401; não desative a verificação TLS para contornar isso. A integração foi validada por testes com respostas controladas.
- **SEC EDGAR:** integração adiada; não é usada como fallback nesta versão. Investidor10 também permanece indisponível.
- As consultas SGS repetem até três tentativas em falhas transitórias de transporte, HTTP 429 ou 5xx;
  erros persistentes continuam sendo informados pela tarefa.

---

## Arquitetura

```mermaid
flowchart LR
    UI[React + TypeScript<br/>Vite] -->|REST / JSON| API[FastAPI]
    API --> SVC[Serviços de cálculo<br/>posição · PM · lucro · TWR · TIR · IR]
    SVC --> DB[(SQLite local<br/>ou PostgreSQL)]
    API --> PROV[Provedores de dados]
    JOB[Jobs agendados<br/>APScheduler] --> PROV
    JOB --> BKP[Backup diário]
    PROV -.-> YF[Yahoo Finance]
    PROV -.-> BCB[Banco Central<br/>PTAX · SGS]
    PROV -.-> B3[B3<br/>COTAHIST · índices]
    PROV -.-> FUN[Fundamentus]
    PROV -.-> CG[CoinGecko · Kraken]
    PROV -.-> TD[Tesouro Transparente<br/>preços do Tesouro Direto]
```

- **Uma única porta:** o FastAPI serve a API em `/api` e a interface compilada em `/`.
- **Execução local:** escuta apenas em `127.0.0.1`; não há dependência de nuvem.
- **Cálculos puros:** regras de negócio isoladas em funções sem I/O, cobertas por testes.
- **Provedores plugáveis:** cada fonte de cotação implementa a mesma interface e é consultada em ordem de prioridade com fallback.
- **Migrações versionadas:** o esquema do banco evolui com Alembic, aplicado automaticamente pelo `iniciar.bat`.

---

## Tecnologias

| Camada | Stack |
|---|---|
| Backend | Python 3.12+, FastAPI, SQLAlchemy 2, Alembic, Pydantic 2 |
| Dados | SQLite (padrão) ou PostgreSQL, pandas, openpyxl |
| Cotações e fundamentos | yfinance (Yahoo Finance), httpx (BCB PTAX/SGS, B3 COTAHIST e índices, Fundamentus, CoinGecko/Kraken, Tesouro Transparente), APScheduler |
| Frontend | React 18, TypeScript, Vite, React Router, TanStack Query |
| Qualidade | pytest, ruff, `tsc` |

---

## Requisitos

- **Windows** (scripts `.bat`; o código em si é multiplataforma)
- **Python 3.12+**
- **Node.js 20+** (somente para compilar a interface)
- Acesso à internet para cotações

---

## Instalação e execução

### Modo rápido

```bat
git clone https://github.com/Cristianosm91/Controle_Investimentos.git
cd Controle_Investimentos
iniciar.bat
```

Ao executar o `iniciar.bat`, escolha uma das opções:

1. **Recompilar a interface e iniciar** — compila o frontend com as alterações atuais
   antes de abrir o aplicativo. Requer Node.js/npm.
2. **Iniciar sem recompilar** — usa a interface que já está em `frontend\dist`;
   essa opção não incorpora alterações recentes no frontend.

Na primeira execução, o script também cria o ambiente virtual Python (`.venv`) e
instala as dependências do backend. Se ainda não houver um build em
`frontend\dist\index.html`, será necessário escolher a opção de recompilação. Em
seguida, o script faz um backup verificado, aplica as migrações do banco e abre
`http://127.0.0.1:8000` no navegador. Se a recompilação falhar, o script não inicia
o aplicativo com um build possivelmente desatualizado.

O frontend usa o registro público do npm por padrão. O lockfile versionado deve conter
apenas endereços desse registro; configurações pessoais e `node_modules` permanecem
locais. Variáveis de ambiente e opções do npm podem sobrescrever a configuração do projeto.
Para verificar o lockfile, execute
`.\.venv\Scripts\python.exe -m pytest backend\tests\test_registro_npm.py`.

### Instalação manual

```powershell
# Backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head

# Frontend
cd ..\frontend
npm install
npm run build

# Executar
cd ..\backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Modo desenvolvimento

```bat
dev.bat
```

Sobe a API com *reload* em `:8000` e o Vite com *hot reload* em `http://127.0.0.1:5173` (proxy de `/api` para o backend).

### Parar o backend

No terminal em que a API está rodando, pressione `Ctrl+C` (parada normal). Como alternativa, execute `parar.bat`: ele localiza processos que executam `uvicorn app.main:app`, independentemente da porta, e pede confirmação antes de encerrar cada processo à força. Se houver mais de um processo Uvicorn com esse mesmo alvo, confira o PID antes de confirmar. O terminal aberto pelo `dev.bat` pode continuar aberto depois que a API parar.

### Atualizar para uma nova versão

```bat
git pull
iniciar.bat
```

O `iniciar.bat` instala as dependências na criação do ambiente (`.venv`), gera um backup verificado quando há migrações pendentes, aplica as migrações e recompila a interface. Se o backup falhar, o app não inicia. Recomenda-se também gerar um backup manual em **Configurações → Backup** antes de atualizar.

### Configuração

Copie `.env.example` para `.env` se quiser alterar o padrão:

| Variável | Padrão | Descrição |
|---|---|---|
| `INVESTHUB_DB_PATH` | `%LOCALAPPDATA%\InvestHub\investhub.db` | Caminho do banco SQLite |
| `INVESTHUB_DATABASE_URL` | *(vazio)* | URL de um PostgreSQL (local, Neon, Supabase, Aiven). Quando definida, substitui o SQLite |
| `INVESTHUB_JOBS_ATIVOS` | `true` | Liga as atualizações automáticas em segundo plano |
| `INVESTHUB_COTACOES_INTERVALO_MIN` | `15` | Intervalo das cotações no pregão (seg–sex, 10h–18h) |
| `INVESTHUB_COTAHIST_HORA` | `21` | Hora da busca do fechamento oficial da B3 (repete às 8h) |
| `INVESTHUB_PTAX_DIAS_UTEIS_ANTES` | `0` | Defasagem da PTAX sugerida nos lançamentos (0 = data do fato gerador) |
| `INVESTHUB_HOSTS_PERMITIDOS` | `["127.0.0.1", "localhost"]` | Hosts aceitos no cabeçalho `Host` e na origem de requisições de escrita (proteção contra sites maliciosos abertos no navegador) |
| `INVESTHUB_BACKUP_COPIA_DIR` | *(vazio)* | Pasta adicional (outro disco, pendrive ou pasta sincronizada) que recebe uma cópia verificada de cada backup; falha na cópia é registrada sem invalidar o backup principal |
| `INVESTHUB_LOG_DIR` | pasta do banco + `\logs` | Pasta do log `investhub.log` (rotação de 5 MB × 5 arquivos; caminhos com o usuário do Windows são mascarados). Lida só como variável de ambiente do sistema, não do `.env` |
| `INVESTHUB_LOG_LEVEL` | `INFO` | Nível do log (`DEBUG`, `INFO`, `WARNING`, `ERROR`). Lida só como variável de ambiente do sistema |

> O banco fica propositalmente fora de pastas sincronizadas (OneDrive, Dropbox), pois a sincronização de um SQLite aberto pode corrompê-lo.

> **Vindo do nome anterior (ControleInv)?** Na primeira execução, se `%LOCALAPPDATA%\InvestHub\investhub.db` ainda não existir, o banco `%LOCALAPPDATA%\ControleInv\controleinv.db` é copiado para lá automaticamente (o original é mantido como backup). Variáveis com o prefixo antigo `CONTROLEINV_` continuam aceitas; se as duas existirem, vale a `INVESTHUB_`.

> Para usar PostgreSQL em vez de SQLite, veja [Banco de dados: SQLite ou PostgreSQL](#banco-de-dados-sqlite-ou-postgresql).

> Em redes corporativas que bloqueiam o `registry.npmjs.org`, configure o registry interno no seu usuário (`npm config set registry <url> --location=user`) — não no projeto.

---

## Banco de dados: SQLite ou PostgreSQL

O app funciona com dois tipos de banco. **Você não precisa mudar nada para começar**: o padrão é o SQLite.

| | SQLite (padrão) | PostgreSQL |
|---|---|---|
| O que é | Um arquivo no seu computador | Um servidor de banco, local ou na nuvem |
| Instalação | Nenhuma | Criar uma conta grátis (ex.: [Neon](https://neon.tech)) ou instalar o PostgreSQL |
| Indicado para | Uso pessoal, em um computador só | Acessar os mesmos dados de mais de um computador ou hospedar o app em um servidor |
| Backup | Copiar o arquivo `.db` | Feito pelo provedor (na nuvem) ou com `pg_dump` |

**Na dúvida, fique no SQLite.** Mude para o PostgreSQL só se precisar de uma das situações da última coluna.

### Como trocar para o PostgreSQL (usando o Neon, grátis)

1. **Crie o banco.** Acesse [neon.tech](https://neon.tech), clique em *Sign up* e entre com sua conta Google ou GitHub. Crie um projeto (qualquer nome; em *Region*, escolha a mais próxima, ex.: *São Paulo* ou *US East*).
2. **Copie o endereço de conexão.** No painel do projeto, clique em **Connect**. Aparece um endereço parecido com:
   ```text
   ******ep-exemplo-123.sa-east-1.aws.neon.tech/neondb?sslmode=require
   ```
   Clique no botão de copiar. **Esse endereço contém sua senha: não compartilhe nem publique.**
3. **Crie o arquivo `.env`.** Na pasta principal do projeto (a mesma do `iniciar.bat`), crie um arquivo chamado `.env` (ou abra o existente) no Bloco de Notas e adicione a linha abaixo, colando o endereço copiado depois do `=`:
   ```text
   INVESTHUB_DATABASE_URL=******ep-exemplo-123.sa-east-1.aws.neon.tech/neondb?sslmode=require
   ```
   Ao salvar no Bloco de Notas, escolha *Tipo: Todos os arquivos* para não virar `.env.txt`.
4. **Instale o componente do PostgreSQL (só uma vez).** Se o app já estava instalado antes desta versão, abra o PowerShell na pasta principal do projeto e rode:
   ```powershell
   .\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   ```
   Em uma instalação nova, o `iniciar.bat` já faz isso.
5. **Inicie o app** com o `iniciar.bat`, como sempre. Ele cria as tabelas no banco novo e abre o navegador.

> **Os dados não são levados de um banco para o outro.** O PostgreSQL começa vazio: importe a planilha de novo (veja [Importando a planilha](#importando-a-planilha)) ou cadastre os lançamentos. O arquivo do SQLite continua intacto no seu computador.

### Como voltar para o SQLite

Abra o `.env` e apague a linha `INVESTHUB_DATABASE_URL` (ou coloque `#` no início dela para desativá-la). Reinicie o app: ele volta a usar o arquivo do SQLite, com os dados que estavam lá.

### Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| App não abre e mostra erro de conexão | Endereço digitado errado ou sem internet | Copie o endereço de novo do painel do Neon; confira a internet |
| Primeira página demora ~1 s a mais | O Neon "dorme" após alguns minutos sem uso e acorda na primeira consulta | Normal, nada a fazer |
| Erro `password authentication failed` | Senha do banco foi trocada no painel | Copie o endereço atualizado para o `.env` |
| Erro `No module named 'psycopg'` | Componente do passo 4 não instalado | Rode o comando do passo 4 |

> Também funciona com Supabase, Aiven ou PostgreSQL instalado no computador: basta colocar o endereço de conexão deles no `INVESTHUB_DATABASE_URL`. No plano grátis do Supabase o projeto é **pausado após ~7 dias sem uso** e precisa ser reativado manualmente no painel.

---

## Importando a planilha

O importador lê a planilha de controle (`.xlsx` exportado do Google Sheets, layout com as abas `op.normal`, `op.daytrade`, `proventos`, `caixa`, `ativos.`, `index.`, `dados.`, `Página117` (aluguel/BTC), `darfs.`, `config.parâmetros` e `Histórico de rendimentos` (criptos)):

```powershell
cd backend

# Simulação: importa, concilia e desfaz
..\.venv\Scripts\python.exe -m scripts.importar_planilha "C:\caminho\planilha.xlsx" --investidor "Nome" --simular

# Gravação definitiva
..\.venv\Scripts\python.exe -m scripts.importar_planilha "C:\caminho\planilha.xlsx" --investidor "Nome"

# Só as criptos, com a data da posição de abertura
..\.venv\Scripts\python.exe -m scripts.importar_planilha "C:\caminho\planilha.xlsx" --investidor "Nome" --somente-cripto --data-cripto 2017-10-30
```

- **Idempotente:** cada linha recebe um hash; reimportar não duplica lançamentos.
- **Aluguel (BTC):** crédito da remuneração, IRRF e taxa de intermediação do extrato viram um provento "Aluguel de ações" por data e ativo.
- **IR:** DARFs pagos (competência = mês anterior ao pagamento), regras de DARF e prejuízo transportado de `config.parâmetros` — parâmetros já ajustados no app não são sobrescritos.
- **Criptos:** o quadro de `Histórico de rendimentos` (ticker em J, preço em USD em K, quantidade em L, cotação USD/BRL logo acima) vira uma compra de abertura por cripto na data de `--data-cripto` (padrão: hoje), já vinculada ao CoinGecko. A planilha não tem custo de compra: o preço da coluna K é usado como custo — revise o preço médio no app. Reimportar não altera aberturas já lançadas.
- **Conciliação:** ao final, compara quantidade e preço médio de cada ativo com a aba `dados.` e lista divergências.
- **Multi-investidor:** rode uma vez por planilha/investidor usando `--investidor`.

### Histórico de cotações da B3

Depois de importar, o app carrega sozinho o histórico oficial (um arquivo COTAHIST por ano, desde a primeira operação) e o complementar (exterior, criptos, PTAX e índices) na próxima inicialização, se ainda não houver histórico da B3. Também é possível carregá-lo em **Rentabilidade → Carregar histórico de cotações**, em **Configurações → Atualizações → Carregar histórico** ou pela linha de comando:

```powershell
cd backend
..\.venv\Scripts\python.exe -m scripts.carregar_cotahist              # desde a 1ª operação
..\.venv\Scripts\python.exe -m scripts.carregar_cotahist --desde 2024
..\.venv\Scripts\python.exe -m scripts.carregar_cotahist --diario     # só dias pendentes
```

Depois disso, o job diário mantém o histórico em dia (e recupera dias perdidos ao iniciar o app).

### Índices, PTAX e ativos do exterior

Para a rentabilidade (TWR × referências e valor de mercado mês a mês), carregue também **Configurações → Atualizações → Histórico de índices, PTAX e ativos do exterior**. Ele busca CDI, SELIC, IPCA e IGP-M no SGS do Banco Central, IBOV e IFIX na B3, a PTAX diária e o histórico do Yahoo para ativos dos EUA (desfazendo o ajuste de desdobramentos, pois as quantidades no app são as históricas). Depois, a tarefa diária mantém os meses recentes atualizados.

### Conciliação da rentabilidade

```powershell
cd backend
..\.venv\Scripts\python.exe -m scripts.conciliar_rentabilidade "C:\caminho\planilha.xlsx" --investidor "Nome" [--detalhar]
```

Compara mês a mês investido, mercado, proventos, lucro de trades e TWR com a aba `dashboard.` da planilha.

### Conciliação do imposto de renda

```powershell
cd backend
..\.venv\Scripts\python.exe -m scripts.conciliar_ir "C:\caminho\planilha.xlsx" --investidor "Nome"
```

Compara mês a mês as vendas e o lucro por categoria e o DARF com a aba `apuração IR`. Divergências de DARF esperadas: a planilha mantém prejuízo separado por classe (ações × BDR) e não transporta o saldo de IRRF; o app segue a RFB.

---

## Estrutura do projeto

```
.
├── backend/
│   ├── app/
│   │   ├── api/            # Rotas REST (cadastros, lançamentos, carteira, rentabilidade, alocação, IR, radar, cripto, valuation, extratos, exportação, backup, planejamento, monitoramento)
│   │   ├── providers/      # Fontes de dados (Yahoo, BCB PTAX/SGS, índices B3, Fundamentus, CoinGecko/Kraken)
│   │   ├── services/       # Regras de negócio (posição, carteira, cotações, COTAHIST, rentabilidade, alocação, caixa, renda fixa, IR, DIRPF, extratos, lotes, agenda de proventos, metas, alertas, qualidade, backup, jobs)
│   │   ├── config.py       # Configurações via variáveis de ambiente
│   │   ├── db.py           # Engine e sessão SQLAlchemy
│   │   ├── dominio.py      # Vocabulário de eventos e moedas
│   │   ├── models.py       # Modelo de dados
│   │   ├── schemas.py      # Contratos de entrada/saída (Pydantic)
│   │   └── main.py         # Aplicação FastAPI
│   ├── alembic/            # Migrações do banco
│   ├── scripts/            # Importador da planilha, carga COTAHIST e conciliações
│   └── tests/              # Testes automatizados
├── frontend/
│   └── src/
│       ├── components/     # Layout, formulários, gráficos, importação, exportação e abas de Configurações
│       └── pages/          # Resumo, Portfólio, Rentabilidade, Proventos, Aluguel, Renda fixa, Operações, Caixa, Alocação, Metas, Radar, Cripto, Status, IR, Valuation, Configurações
├── iniciar.bat             # Execução local
├── dev.bat                 # Modo desenvolvimento
├── parar.bat               # Encerra o backend
├── lint.bat                # Verificações antes do commit (ruff, pytest, tsc)
└── CHANGELOG.md            # Histórico de versões
```

---

## Regras de cálculo

Custo, preço médio e lucro são apurados **em BRL**, convertendo cada movimento pelo câmbio (PTAX) da data, como exige a apuração de IR. Nos lançamentos em moeda estrangeira, o câmbio sugerido é a **PTAX de fechamento, para venda, da data do fato gerador** (Lei 14.754/2023, art. 15); sem boletim na data (fim de semana/feriado), usa-se o último dia útil anterior. O valor pode ser ajustado manualmente.

| Evento | Efeito na posição |
|---|---|
| Compra | Soma quantidade; custo da carteira += quantidade × preço + taxas + IRRF |
| Venda | Reduz quantidade pelo PM; lucro = valor líquido − PM × quantidade |
| Bonificação | Entra pela quantidade e custo atribuído |
| Desdobramento / Grupamento | Altera só a quantidade; custo total mantido |
| Transferência (troca de ticker, incorporação) | Sai sem lucro do ticker antigo; entra pelo custo no novo |
| Amortização / Cisão | Reduz o custo sem alterar a quantidade; a amortização reduz o valor investido pelo capital devolvido e a cisão pelo montante informado |
| Restituição de capital (`R.CAP`) | Lançar quantidade zero e valor total devolvido; reduz custo e capital investido sem alterar a quantidade |
| Venda de direito de subscrição | Lucro integral, sem afetar a posição |
| Day trade | Não altera a posição; lucro apurado separadamente |

Posições são calculadas **por investidor e ativo**; a visão consolidada soma quantidades e custos e recalcula o PM ponderado.
O custo e o lucro econômico da carteira incluem o desembolso de IRRF. No fiscal, o custo e o lucro
antes do IRRF são mantidos separados: a retenção é crédito do imposto, não despesa dedutível da base.

### Rentabilidade

- **TWR mensal aproximado**, conforme a planilha: `lucro do mês ÷ (mercado inicial + máximo(fluxo líquido, 0))`; não é TWR diário rigoroso. É comparado a IBOV, IFIX, CDI e IPCA. O método atual foi preservado.
- **TIR/XIRR**: retorno do dinheiro efetivamente investido, considerando datas e valores de cada aporte, resgate e provento. Amortizações e restituições descontam taxas e IRRF do fluxo recebido, inclusive na conta do dinheiro e no retorno simples.
- O valor de mercado de meses passados usa o fechamento histórico (COTAHIST, Yahoo para o exterior) e a PTAX do fim de cada mês.
- **Conta do dinheiro** (período): `resultado = patrimônio final − patrimônio inicial − compras + vendas + amortizações + transferências + proventos + aluguel`, pelo fluxo de caixa de cada operação. **Aporte líquido** = compras − vendas − amortizações − transferências − proventos − aluguel; **retorno simples** = resultado ÷ (patrimônio inicial + aporte líquido) — desde o início, é o resultado sobre o valor aportado. Como bonificações com custo atribuído não são dinheiro, o resultado pode diferir levemente da soma do resultado mensal da TWR e do lucro total.
- No mapa mensal, o retorno simples usa a mesma conta aplicada a cada mês. A TIR mensal é a TIR anualizada calculada com os fluxos daquele mês convertida à taxa mensal equivalente: `(1 + TIR a.a.)^(1/12) − 1`. No gráfico comparativo, os retornos mensais são compostos; ao selecionar a TIR, a carteira e as referências são apresentadas em taxa anualizada.
- **TIR do período**: patrimônio inicial como aporte no fim do mês anterior, fluxos do período e patrimônio final como resgate. A **TWR anualizada** só é mostrada com 12 meses ou mais.
- **Risco** (sobre a TWR mensal do período): volatilidade anualizada = desvio-padrão amostral × √12; **índice de Sharpe** (ex-post) = média ÷ desvio-padrão do excesso mensal sobre o CDI × √12, só com meses que têm CDI; **drawdown máximo** = pior queda da cota (Π(1 + TWR)) em relação ao maior valor anterior, com as datas de pico e vale. Meses sem cotação histórica usam o custo e reduzem a oscilação aparente.
- A explicação em texto ("O que mais pesou") é montada por regras fixas: compara a TWR com CDI e Ibovespa, aponta meses em que o capital era pequeno (menos de 20% do patrimônio final, pelo menos três meses), compara TWR anualizada e TIR (diferença acima de 3 p.p. ao ano), melhor e pior mês, drawdown e meses sem cotação.

**Modified Dietz (avaliado, não aplicado):** pondera cada aporte/saque pelo tempo restante no período:
`(mercado final − mercado inicial − soma dos fluxos) ÷ (mercado inicial + soma(peso × fluxo))`.
Tende a aproximar melhor quando os fluxos ocorrem em datas diferentes. Exemplo: início R$ 1.000,
fim R$ 2.100, aporte R$ 1.000 com apenas 10% do período restante: método atual 5%, Dietz ≈ 9,09%.
Não garante maior precisão em todo cenário, nem equivale a TWR diário; fluxos grandes, volatilidade
e denominador nulo/negativo exigem tratamento específico. Sua adoção permanece uma decisão futura.

### Alocação

- **Peso-alvo do ativo** = peso da estratégia × peso do book na estratégia × peso do ativo no book. O book vem da classe do ativo (ou da exceção por ativo, que o distribui entre books).
- Dentro do book, ativos com peso definido na carteira usam esse peso; o restante é dividido igualmente entre os demais ativos com posição. Ativos de carteira com peso e sem posição entram como candidatos à compra.
- **Só comprar**: o aporte cobre os déficits (alvo − atual) proporcionalmente; ativo acima do preço-teto (opcional) ou sem cotação não recebe compra. **Rebalancear**: ajuste = alvo − atual, inclusive vendas.
- **ARCA e KRAKEN:** em **Configurações → Metas ARCA e KRAKEN**, escolha o investidor e informe todas as metas percentuais de cada metodologia; cada conjunto deve somar 100%. Sem configuração, a meta aparece como `—` (diferente de 0%). Alocação e Portfólio mostram a meta somente com um investidor selecionado; na visão consolidada mostram `—`. “Não classificado” não tem meta. Essas metas são informativas e não alteram o simulador.
- O percentual atual é o valor da categoria dividido pelo total considerado pela metodologia; usa custo quando falta cotação e inclui saldo de caixa conforme a configuração. No Portfólio, o filtro de classes altera o percentual atual e exclui o saldo de caixa, mas não altera as metas. Por exemplo, em uma carteira fictícia de R$ 400 com R$ 100 em ações, a posição atual em ações é 25%; uma meta configurada de 40,5% continua sendo 40,5%. O teste `test_metas_por_investidor_sao_validadas_e_exibidas_nas_duas_visoes` confere a separação entre atual e meta.
- **Bandas de rebalanceamento** (opcionais), em pontos percentuais do patrimônio, no book (Configurações → Estratégias & Books) e em cada meta ARCA/KRAKEN: **abaixo** se atual < alvo − banda inferior, **acima** se atual > alvo + banda superior, **dentro** entre os dois limites (inclusive). Com banda configurada, o alerta de alocação usa a banda do book em vez do desvio geral dos Parâmetros. No simulador, **Só books fora da banda** direciona o aporte apenas aos books abaixo da banda (só comprar) ou ajusta só os books fora dela (rebalancear).
- **Exposição real** (Configurações → Classes dos ativos): a classe que o ativo representa na alocação, por exemplo um ETF de renda fixa em `R.FIXA`. Vale para o book padrão da classe, ARCA/KRAKEN e os gráficos e agrupamentos de exposição real; **não** muda IR, filtros por classe nem relatórios. O **tipo de FII** (tijolo, papel, híbrido, fundo de fundos, desenvolvimento) pode ser informado ou inferido pelo setor/subsetor ou pelo segmento de FII retornado pelo Fundamentus (ex.: "Lajes", "Logística" → tijolo; "Títulos e Val. Mob.", "Recebíveis" → papel).

### Preço médio: três leituras

- **PM contábil** (coluna PM do Portfólio, usado no IR): custo da posição ÷ quantidade, com bonificações pelo custo atribuído. A calculadora do preço médio (ícone ao lado do PM) mostra, operação a operação, cotas, custo e PM depois de cada evento, usando o mesmo cálculo do Portfólio; com vários investidores, cada venda sai pelo PM do próprio investidor.
- **PM real**: capital investido (só o dinheiro desembolsado que continua nas cotas atuais) ÷ quantidade.
- **PM com renda**: PM contábil − (proventos + aluguel recebidos) ÷ quantidade.

### Ativos personalizados

Funcionam como cotas: cada aplicação é uma compra de *valor ÷ cota da data* ao preço da cota.
Na renda fixa automática a cota vale 1 na data-base.

- **CDI:** utiliza a [série diária SGS 12 do BCB](https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=02/01/2025&dataFinal=03/01/2025),
  em % a.d., convertida para fração. O fator é o produto de `1 + CDI diário × percentual contratado`
  em cada data publicada, incluindo a data inicial e excluindo a data final. Eventual taxa adicional
  efetiva a.a. usa `(1 + taxa)^(1/252)` em cada um desses dias. Não aplica taxa em dias sem boletim
  dentro de um intervalo consultado com sucesso, nem repete índice mensal para completar histórico
  ausente. O cálculo usa `Decimal`; cotas persistidas mantêm a precisão de oito casas do modelo.
  Após o vencimento informado, a cota CDI deixa de crescer.
- **Histórico:** os jobs de índices completo e recente carregam CDI diário; a primeira carga
  considera a data-base mais antiga dos ativos CDI, e a rotina recente preenche atrasos desde a
  última cobertura. Não há conversão do histórico de lançamentos na migração. Até carregar o CDI,
  a consulta de cota/renda fixa informa erro acionável, e a atualização fica com falhas, não “sucesso”.
- **SELIC, IPCA, IGP-M e prefixado:** preservam o método anterior (índice mensal pró-rata por dias
  corridos e taxa a.a. em base 365); mês sem índice mensal publicado repete o último conhecido.
- **Correção de saldo:** informe o **saldo bruto total do ativo**, antes de IR/IOF, somando todos
  os investidores. A cota naquela data será `saldo ÷ quantidade aberta`. Em ativos automáticos,
  os rendimentos seguintes partem dessa cota; o histórico anterior e outras correções são
  preservados. Reinformar a mesma data substitui só aquela referência. Não altere para modo
  manual apenas para corrigir uma divergência. Correções automáticas não aceitam datas futuras,
  anteriores à data-base ou posteriores ao vencimento CDI.

O CDI diário aproxima a convenção de títulos bancários pós-fixados, mas não certifica igualdade
com todo extrato: arredondamentos, calendário/horário de liquidação e condições contratuais podem
diferir. Confira o saldo bruto do banco e use a correção datada se necessário.

### Tesouro Direto

- **Preço oficial:** o arquivo público *Preço e taxa dos títulos do Tesouro Direto* (Tesouro Transparente) é baixado
  nos dias úteis (tarefa **Tesouro Direto** em Configurações → Atualizações), fica em cache ao lado do banco e só é
  baixado de novo quando muda. Cada título (tipo + vencimento) é um ativo com quantidade em títulos e cotação diária
  igual ao **PU de venda** (marcação a mercado). Sem conexão, o último arquivo baixado continua valendo e o PU pode ser
  informado manualmente.
- **Aplicação:** sugere o PU de compra da data (ou do último dia útil publicado) e a quantidade
  `⌊valor ÷ PU⌋` em frações de 0,01 título; os dois campos são editáveis para bater com a nota/extrato. A taxa
  contratada vai para a observação. A taxa de custódia da B3 não é descontada automaticamente.
- **Resgate:** sugere o PU de venda da data; IR e IOF seguem a tabela regressiva de cada aplicação.
- **Juros semestrais** (prefixado, IPCA+ e IGP-M+ com juros): o app lista como pendência cada data de cupom com
  posição e sem lançamento. Valor sugerido: exato no prefixado (R$ 48,808848 por título); no IPCA+, VNA × 2,9563%,
  com o VNA calculado pelo IPCA mensal do BCB desde jul/2000; sem estimativa no IGP-M+. Os juros entram como
  provento **Juros de renda fixa (cupom)**, tributação exclusiva na DIRPF.
- **Vencimento:** títulos vencidos com posição aberta viram pendência de resgate; prefixados pagam R$ 1.000 por título,
  os demais sugerem o último PU publicado. O Tesouro Prefixado (sem juros) projeta R$ 1.000 por título no vencimento.

### Renda fixa líquida

Cada compra é uma aplicação com prazo próprio; resgates consomem as mais antigas (PEPS) e cada aplicação restante mantém o próprio custo — o total da posição só é repartido quando eventos sem aplicação (desdobramento, amortização…) mudam quantidade ou custo. Sobre o rendimento de cada aplicação incidem o **IOF** regressivo nos primeiros 29 dias e o **IR** regressivo sobre o rendimento menos o IOF: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% acima (zero para ativos marcados como isentos). A projeção no vencimento usa a cota estimada na data e as alíquotas daquele prazo. CDI futuro é desconhecido: parte do saldo atual corrigido pelo CDI diário e mantém a estimativa mensal anterior somente para o período futuro (último índice mensal repetido), separada do saldo efetivo. Não é valor bancário garantido.

### Retorno real, projeção de proventos e metas

- **Retorno real** = (1 + TWR) ÷ (1 + IPCA acumulado) − 1, na mesma janela; mês sem IPCA publicado fica sem valor.
- **Projeção de proventos**: cada provento dos últimos 12 meses (exceto amortização e aluguel) é repetido no mesmo mês do ano seguinte, pelo valor por cota na data-com (ou no pagamento) × quantidade atual. Proventos já lançados com pagamento futuro substituem a estimativa daquele ativo e mês.
- **Metas**: projeção mensal com aporte constante e rentabilidade real composta (valores de hoje); cenários de ±2 p.p. a.a. Metas de renda convertem patrimônio em renda pelo dividend yield informado (ou o dos últimos 12 meses). O aporte necessário resolve a fórmula de valor futuro de uma série de aportes.

### Saldo de caixa

Soma as movimentações da tela Caixa. A partir da data definida em **Configurações → Parâmetros**, também integra: compras (− valor − taxas), vendas e venda de subscrição (+ valor − taxas − IRRF), amortizações (+ valor) e proventos líquidos — na moeda do lançamento, por corretora.

### Imposto de renda

Estimativa por CPF; confira no e-CAC/GCAP antes de recolher. Alíquotas e isenções ficam na tabela de **regras fiscais com vigência** (Configurações → Imposto de renda).

| Regra | Como o app aplica |
|---|---|
| Categorias | Ações 15% (isentas com vendas de ações ≤ R$ 20 mil no mês), BDR, ETF e opções 15%, day trade 20%, FII/Fiagro 20%. Parâmetros: BDR como ação; somar ao limite de R$ 20 mil as vendas de day trade, opções e/ou BDR e ETF; venda de direito de subscrição de FII até 28/09/2021 como isenta. |
| Prejuízo | Compensa só dentro do grupo: operações comuns (ações, BDR, ETF, opções), day trade, FII. Prejuízo de mês isento continua compensável. |
| IRRF | Imposto de Renda Retido na Fonte; na bolsa, a retenção conhecida como “dedo-duro” costuma ser 0,005% sobre vendas comuns ou 1% sobre o lucro do day trade. Os valores lançados abatem o imposto, não a base tributável. A tela mostra lucro líquido após IRRF igual ao da carteira, base fiscal separada, retenção, crédito utilizado e saldo acumulado a compensar. Saldo acumulado é o último saldo, não a soma dos saldos mensais; o transporte termina em dezembro, com o restante a conferir na declaração anual. Retenções de proventos/exterior não integram os cards da apuração mensal de bolsa. |
| DARF | Código 6015; valor abaixo de R$ 10 acumula para o mês seguinte; DARFs pagos abatem o mês de apuração. |
| Exterior | Até 2023: ganho de capital mensal (isento com vendas ≤ R$ 35 mil no mês); dividendos só informativos (carnê-leão). Desde 2024 (Lei 14.754/2023): lucros e dividendos no ano a 15%, com compensação de prejuízo e crédito do imposto pago no exterior limitado ao imposto sobre os dividendos. |
| DIRPF | Bens e direitos pelo custo em 31/12 dos dois anos, dividendos (código 09), rendimentos de FII, JCP e aluguel de ações (BTC) líquidos, lucro isento de ações, prejuízo e IRRF a transportar. O grupo/código dos bens deve ser escolhido no programa da Receita. |

Fora da apuração (avisado na tela): renda fixa, caixa, cripto (há apenas o monitor de vendas em **Cripto**) e classes sem regra.

---

## API

Com a aplicação rodando, a documentação interativa (OpenAPI/Swagger) fica em:

- `http://127.0.0.1:8000/docs`

Principais recursos:

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/saude` | Status e versão da aplicação |
| `GET` | `/api/posicoes?investidores=1,2&agrupar=ativo` | Carteira consolidada ou por investidor (com `somente_abertas=false`, inclui as encerradas e a data de encerramento) |
| `GET` | `/api/posicoes/{ativo_id}/preco-medio?investidor_id=` | Calculadora do preço médio: cotas, custo e PM depois de cada operação |
| `POST` | `/api/cotacoes/atualizar` | Atualiza cotações e câmbio agora |
| `GET/POST/PUT/DELETE` | `/api/operacoes` | Operações paginadas; listagem aceita investidores, ticker, classe, evento, período e `corretora_id` |
| `POST` · `POST/DELETE` | `/api/operacoes/troca-ticker` · `/api/operacoes/{id}/vinculo-transferencia` | Cria as duas pernas vinculadas ou vincula/desvincula operações de transferência existentes |
| `GET/POST/PUT/DELETE` | `/api/proventos` | Proventos paginados; listagem aceita investidores, ticker, classe, período e `corretora_id` |
| `GET/POST/PUT/DELETE` | `/api/caixa` | Movimentações de caixa (entrada > 0, saída < 0) |
| `GET` | `/api/caixa/saldos` | Saldo por corretora e moeda |
| `GET` | `/api/alocacao?aporte=&modo=comprar\|rebalancear&respeitar_teto=&so_fora_da_banda=` | Alocação alvo × atual (com bandas) e simulador de aporte |
| `GET/POST/PUT/DELETE` | `/api/estrategias` · `/api/books` · `/api/carteiras` | Estratégias, books (com classes) e carteiras |
| `GET` · `PUT` | `/api/books/excecoes` · `/api/ativos/{id}/books` | Exceções de book por ativo |
| `GET` · `PUT` | `/api/parametros` | Parâmetros de cálculo |
| `PUT` · `PATCH` | `/api/ativos/{id}` · `/api/ativos/{id}/classe` | Edição completa ou parcial; mudar moeda com lançamentos exige `confirmar_correcao_moeda: true`, backup e PTAX, sem conversão de valores |
| `GET` · `POST` | `/api/ativos/{id}/cota?data=&evento=C\|V` · `/api/ativos/{id}/saldo` | Cota de ativo personalizado (no Tesouro, PU oficial de compra ou de venda); saldo manual ou correção datada de saldo bruto automático (não vale para o Tesouro) |
| `GET` | `/api/cambio/ptax?moeda=USD&data=2026-10-02` | PTAX oficial (compra/venda) da data |
| `GET` | `/api/cripto/cambios?data=2026-10-02` | Câmbio histórico para lançamentos cripto |
| `POST` · `PUT` | `/api/cripto/operacoes` · `/api/cripto/operacoes/{id}` | Lançar ou editar operação cripto em moeda própria |
| `POST` | `/api/cripto/troca-ticker` | Criar e vincular as duas pernas de uma troca de ativos cripto |
| `GET` / `POST` | `/api/atualizacoes` · `/api/atualizacoes/{tarefa}` | Status e disparo das atualizações em segundo plano |
| `GET` | `/api/rentabilidade/mensal?inicio=&fim=` | Série mensal: investido, mercado, fluxo, lucro, TWR e referências |
| `GET` | `/api/rentabilidade/resumo` | Patrimônio, TIR, proventos 12m, YoC, TWR e retorno real por janela |
| `GET` | `/api/rentabilidade/analise?inicio=&fim=` | Conta do dinheiro, retorno simples, TWR/TIR do período, risco (volatilidade, Sharpe, drawdown) e explicação em texto |
| `GET` | `/api/proventos/matriz?ano=` | Proventos líquidos ano × mês (ou ativo × mês de um ano) |
| `GET` · `POST` | `/api/aluguel` · `/api/aluguel/extrato/previa` · `/api/aluguel/extrato/importar` | Resumo do aluguel (BTC) e importação do extrato |
| `POST` | `/api/extratos/b3/previa` · `/api/extratos/b3/importar` | Prévia/revalidação e importação dos relatórios B3 e modelos personalizados de operações/proventos |
| `GET` | `/api/modelos/{nome}` | Download dos modelos personalizados, B3 e aluguel |
| `GET/POST/DELETE` | `/api/radar` | Watchlist do Radar |
| `PUT` | `/api/radar/{ativo_id}/alvo` | Preço-alvo do ativo no Radar (gera alerta) |
| `GET` | `/api/renda-fixa` | Renda fixa: bruto, IOF, IR regressivo, líquido e projeção no vencimento |
| `GET` | `/api/renda-fixa/tesouro/titulos` · `/api/renda-fixa/tesouro/preco?tipo=&vencimento=&data=` | Catálogo de títulos do Tesouro Direto e PU/taxa oficiais da data |
| `POST` | `/api/renda-fixa/aplicacoes` | Aplicação em um passo: título do Tesouro, título novo (cria o ativo) ou ativo existente |
| `POST` | `/api/renda-fixa/resgates/previa` · `/api/renda-fixa/resgates` | Prévia do resgate (PU/cota, IR e IOF por aplicação) e gravação com os valores conferidos |
| `POST` | `/api/renda-fixa/conferencia` | Corrige quantidade/preço de aplicações e resgates sem deixar a posição negativa |
| `GET` | `/api/renda-fixa/pendencias` | Vencimentos com posição aberta e juros semestrais do Tesouro não lançados |
| `GET` · `POST` | `/api/renda-fixa/saldos` | Saldos dos títulos sem preço oficial e atualização em lote (tudo ou nada) |
| `GET` | `/api/proventos/agenda` | Proventos a receber e projeção dos próximos 12 meses |
| `GET` | `/api/exposicao/corretoras` | Valor de mercado por corretora |
| `GET` · `PUT` | `/api/investidores/{id}/metas-metodologias` · `/api/investidores/{id}/metas-metodologias/{metodologia}` | Consulta e grava metas individuais de ARCA/KRAKEN |
| `GET/POST/PUT/DELETE` | `/api/metas` | Metas com progresso, cenários e aporte necessário |
| `GET` | `/api/alertas` | Alertas calculados (DARF, vencimentos, preço-alvo, alocação, proventos, dados) |
| `GET` | `/api/qualidade-dados` | Verificações de qualidade e completude dos dados |
| `GET` · `POST` | `/api/lotes` · `/api/lotes/{id}/desfazer` | Lotes de importação e desfazer |
| `GET` | `/api/fundamentos` · `/api/fundamentos/fontes` | Snapshots mais recentes por ativo/fonte (Fundamentus ou Yahoo Finance) e disponibilidade dos conectores |
| `GET` | `/api/status` | Status do ativo, carteira ou book |
| `GET` · `PUT` | `/api/valuation/{ativo_id}` · `/api/valuation/{ativo_id}/premissas` | Valuation e premissas salvas (cada gravação entra no histórico) |
| `POST` | `/api/valuation/ativo` | Localiza ou cadastra o ticker digitado e busca cotação/fundamentos |
| `GET` · `DELETE` | `/api/valuation/historico` · `/api/valuation/{ativo_id}/historico` | Últimos 3 cálculos por ativo / remover histórico |
| `GET` · `POST` | `/api/cripto` · `/api/cripto/catalogo` · `/api/cripto/monitor` · `/api/cripto/atualizar` | Painel, catálogo, monitor e atualização de cripto |
| `GET` | `/api/ir/apuracao?investidor=1&ano=` | Apuração mensal de IR (DARF 6015) e exterior |
| `GET/POST/PUT/DELETE` | `/api/ir/darfs` · `/api/ir/regras` | DARFs pagos; regras fiscais com vigência |
| `GET` · `PUT` | `/api/ir/prejuizos-iniciais?investidor=1` | Prejuízo trazido de antes do primeiro ano apurado |
| `GET` | `/api/ir/dirpf?investidor=1&ano=` · `/api/ir/dirpf.csv` | Relatório de apoio à DIRPF (JSON ou CSV) |
| `POST` | `/api/exportacao/{formato}` | Gera CSV ou XLSX das tabelas enviadas |
| `GET/POST/DELETE` | `/api/backups` · `/api/backups/{nome}/restaurar` | Lista, cria, baixa, exclui e restaura backups |
| `GET/POST/PUT/DELETE` | `/api/investidores` | Investidores |
| `GET/POST/PUT/DELETE` | `/api/ativos` | Cadastro de ativos |
| `PATCH` | `/api/ativos/{id}/classe` | Altera somente `classe` e/ou `mercado`; sem corpo vazio, preserva moeda e lançamentos, protege criptos vinculadas |

A lista completa, com esquemas de entrada e saída, está no Swagger (`/docs`).

---

## Testes e qualidade

As ferramentas de teste e lint ficam em `backend/requirements-dev.txt` (o `iniciar.bat` instala só as dependências
da aplicação). Todas as versões são fixadas; para atualizar uma, altere o arquivo, reinstale e rode `lint.bat`.

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
cd backend
..\.venv\Scripts\python.exe -m pytest -q
```

Antes de commitar, rode `lint.bat` na raiz: lint do backend (ruff, regras em `backend/ruff.toml`), testes (inclusive migrações: modelos × schema e ida e volta), checagem de tipos do frontend (`npm run lint`) e build da interface (`npm run build`).

### Agentes Copilot

O [guia dos agentes](docs/agentes.md) explica quando usar os cinco perfis aprovados, seus limites e o fluxo coordenado pela sessão principal: `planejador`, `testador`, `revisor`, `dominio-financeiro` e `release-devops`.

### Testes ponta a ponta (E2E)

A interface tem uma suíte [Playwright](https://playwright.dev/) em `frontend/e2e/` (smoke de todas as rotas, fluxos
críticos — investidor, operações, exclusão em lote, proventos, backup e restauração, IR, exclusão completa de
investidor, confirmações, importação de extrato — e verificação de acessibilidade com axe-core). Ela não faz parte do
`lint.bat`, por levar alguns minutos:

```bat
e2e.bat                 :: suíte completa
e2e.bat --grep @smoke   :: só o smoke
```

Os mesmos fluxos podem ser executados sem os arquivos `.bat`: use `make verify` para as
verificações completas ou `make e2e-smoke` para o smoke (com GNU Make, Node.js e Python
disponíveis; ative o ambiente virtual antes).

- Cada execução sobe a API em `127.0.0.1:8765` com um **banco SQLite descartável** (`frontend/.e2e-dados/`, ou
  `E2E_DADOS_DIR`), jobs desligados, **dados fictícios** e acesso à rede externa bloqueado no navegador e no backend.
- Não rode o `lint.bat` ao mesmo tempo: o build recria `frontend/dist`, que o servidor de testes usa.
- Na primeira vez, instale o navegador com `npx playwright install chromium` na pasta `frontend`. Em rede corporativa
  com inspeção de certificados, defina antes `set NODE_OPTIONS=--use-system-ca`. Sem o Chromium, a suíte tenta o Edge
  local (`E2E_CHANNEL=msedge`), que pode ser bloqueado por política em modo headless.
- Variáveis opcionais: `E2E_CHANNEL` (`chromium`, `msedge`, `chrome`), `E2E_HEADED=1` (janela visível), `E2E_PORTA`, `E2E_PYTHON`.
- Relatório em `frontend/playwright-report/index.html`; traces e screenshots de falhas em `frontend/test-results/`.
- Tipos dos testes: `npm --prefix frontend run e2e:tipos`.

Os testes cobrem preço médio, venda, eventos societários, câmbio, day trade e consolidação entre investidores (com casos derivados de valores reais da planilha), além da leitura do COTAHIST, da escolha da PTAX, dos índices, do TWR (linhas reais da aba `dashboard.`), do XIRR, da alocação/simulador, da renda fixa automática, da apuração de IR (isenção, compensação por grupo, IRRF, DARF mínimo, vigência das regras, exterior), do radar, fundamentos, valuation, cripto, aluguel, extratos da B3, exportação, backup e migrações, e das APIs de lançamentos, caixa, configurações, rentabilidade e IR (banco em memória).

---

## Perguntas frequentes

<details>
<summary><b>Preciso de internet para usar?</b></summary>

Só para buscar cotações, índices, PTAX, fundamentos e cripto. Os cadastros, lançamentos e cálculos funcionam offline com os últimos dados salvos.
</details>

<details>
<summary><b>A Rentabilidade mostra "Mercado" igual a "Investido" nos meses passados.</b></summary>

Falta o histórico de cotações. Use o aviso **Carregar histórico de cotações** em *Rentabilidade* ou **Configurações → Atualizações**. O app também tenta carregá-lo automaticamente na inicialização.
</details>

<details>
<summary><b>Importei o mesmo extrato duas vezes. Duplicou?</b></summary>

Não. Planilha e extratos são idempotentes: linhas já existentes aparecem como *Já existe* e não são regravadas; somas diferentes aparecem como *Verificar* e só entram se você marcar.
</details>

<details>
<summary><b>Importei o arquivo errado. Como desfaço?</b></summary>

Em **Configurações → Importações**, clique em *Desfazer* no lote correspondente: só os lançamentos gravados por aquele arquivo são apagados. Ativos e corretoras criados na importação continuam cadastrados, e o arquivo pode ser importado de novo depois.
</details>

<details>
<summary><b>O DARF calculado pode ser pago direto?</b></summary>

O cálculo segue as regras públicas da Receita Federal, mas é uma **estimativa**: confira no e-CAC/GCAP ou com um contador antes de recolher.
</details>

<details>
<summary><b>Posso usar em mais de um computador?</b></summary>

Sim, trocando o banco para PostgreSQL (veja [Banco de dados](#banco-de-dados-sqlite-ou-postgresql)). Com SQLite, os dados ficam no computador local — não coloque o arquivo `.db` em pasta sincronizada.
</details>

<details>
<summary><b>Onde ficam os backups e como restauro?</b></summary>

Em `%LOCALAPPDATA%\InvestHub\backups`. Restaure em **Configurações → Backup**: o app copia o banco atual antes e migra backups antigos para o esquema atual.
</details>

<details>
<summary><b>A quantidade de títulos do Tesouro não bate com o meu extrato.</b></summary>

Em **Renda fixa**, clique em *Conferir* na linha do título, informe a quantidade do extrato e corrija a quantidade ou o PU da aplicação/resgate divergente. Na aplicação e no resgate, a quantidade sugerida (frações de 0,01) e o PU também podem ser editados antes de confirmar. As correções ficam no histórico de alterações.
</details>

<details>
<summary><b>A porta 8000 já está em uso.</b></summary>

Provavelmente há outra instância rodando. Feche-a com `Ctrl+C` no terminal dela ou rode `parar.bat`.
</details>

<details>
<summary><b>O <code>iniciar.bat</code> não consegue compilar a interface (Node.js indisponível).</b></summary>

O app em execução usa só o Python; o Node.js serve apenas para **compilar a interface**. O
`iniciar.bat` recompila quando você escolhe a primeira opção ou quando o build é necessário.
Se a compilação falhar, o script interrompe a inicialização para não abrir uma interface
possivelmente desatualizada. Instale o Node.js (ou ajuste `NODE_DIR` no script) e tente novamente.
</details>

---

## Versionamento e contribuição

- **Versão:** `MAJOR.MINOR.CORREÇÃO`, com fonte única em `backend/app/__init__.py`; exibida no menu lateral e em `/api/saude`. As mudanças de cada versão estão no [CHANGELOG](CHANGELOG.md).
- **Branches:** o trabalho é feito em `feature/*`, `fix/*`, `refactor/*` ou `docs/*`, integrado em `homolog` e, após validação, em `main`.
- **Commits:** padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/) em português (ex.: `feat(extratos): importa o relatório Proventos recebidos da B3`).
- **Antes do commit:** rode `lint.bat` (ruff, pytest e checagem de tipos) e, ao mudar o banco, crie uma migração Alembic.

---

## Roadmap

| Fase | Entrega | Status |
|---|---|---|
| 0 | Fundação: banco, API, importador, layout, cotações | ✅ Concluída |
| 1 | MVP de carteira: lançamentos pela interface, PTAX oficial, histórico B3 | ✅ Concluída (planilha-ponte Google Sheets adiada) |
| 2 | Rentabilidade (TWR, TIR) e página de resumo | ✅ Concluída |
| 3 | Configurações, alocação e rebalanceamento, caixa | ✅ Concluída |
| 4 | Imposto de renda: apuração mensal, DARF, DIRPF | ✅ Concluída |
| 5 | Radar, criptomoedas, status do ativo, valuation | ✅ Concluída |
| 6 | Importação de extratos da B3, exportações e backup | ✅ Concluída — **v1.0.0** |

**Após as fases:** v1.1.0 adicionou planejamento e melhorias de análise; v1.2.x aprimorou operações/importação.
A v1.3.0 consolidou os modelos personalizados, seleção/filtros, classe/bolsa e fundamentos básicos dos EUA.
A v1.4.0 trouxe melhorias de navegação, operações e valuation. A v1.5.0 consolida as melhorias e correções
subsequentes; veja o [CHANGELOG](CHANGELOG.md).

**Próximos passos (opcionais):** autenticação para uso em rede, relatório diário por e-mail e PWA.
**Adiado:** SEC EDGAR e métricas específicas de REITs/ETFs. Validar acesso real ao Yahoo antes de depender da coleta.
---

## Privacidade e segurança

- Todos os dados ficam **no seu computador** (ou no PostgreSQL que você escolher); nada é enviado a servidores próprios.
- As únicas chamadas externas são consultas públicas de cotações, câmbio, índices, preços do Tesouro Direto (arquivo público completo, sem enviar títulos ou quantidades), fundamentos e catálogo de criptos (tickers, moedas e termos de busca); posições, CPF e lançamentos não são enviados a essas fontes.
- A API escuta apenas em `127.0.0.1`.
- A API recusa requisições com cabeçalho `Host` desconhecido e gravações vindas de outros sites abertos no navegador (proteção contra CSRF e *DNS rebinding*).
- Uploads só são aceitos como `application/octet-stream`, e as respostas proíbem que outros sites enquadrem a interface (`X-Frame-Options`/CSP `frame-ancestors`) ou embutam a API.
- Planilhas enviadas são recusadas se expandirem além de 200 MB ou passarem de 100 mil linhas; backups com triggers ou views (que o app não cria) não são restaurados.
- CPF é exibido sempre mascarado na interface.
- Erros inesperados da API retornam uma mensagem amigável com um `erro_id` (também no cabeçalho `X-Request-ID`); o detalhe técnico fica só no log local, sem dados pessoais nem o usuário do Windows. Mensagens de status das atualizações não exibem SQL, URLs ou pastas.
- Dados excluídos (inclusive pela exclusão completa de investidor) permanecem nos backups já gerados; apague os backups manualmente se precisar removê-los de vez.
- Planilhas, banco de dados e arquivos `.env` estão no `.gitignore`.

---

## Aviso legal

Este projeto é uma ferramenta pessoal de organização financeira e **não constitui recomendação de investimento**. Os cálculos de imposto de renda seguem as regras públicas da Receita Federal, mas devem ser conferidos com um contador antes de qualquer recolhimento. Cotações de terceiros podem apresentar atraso ou imprecisão.

---

<div align="center">

Desenvolvido por **Cristiano Mota** · [@Cristianosm91](https://github.com/Cristianosm91)

</div>
