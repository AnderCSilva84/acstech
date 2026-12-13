# Gate 05.1 — ACS Business Manager

> Homologação definitiva: administração 5/5, Gate 05 consolidado 18/18; Gates 05/05.1 integralmente homologados. Registro atual em `HOMOLOGACAO_DEFINITIVA_GATE05.md`; preparação de publicação e bloqueios em `GATE06A_PREPARACAO.md`.

> Encerramento: o proprietário aprovou a central apresentada como **“PERFEITO”**. Aprovação, evidências, limitações e critérios manuais ainda não individualizados estão em `ENCERRAMENTO_GATE051.md`. O planejamento apenas documental do Gate 06 está em `PLANEJAMENTO_GATE06.md`; sua execução não está autorizada. Abaixo permanece o registro técnico original.

Implementação local autorizada pelo texto integral anexado pelo proprietário. Gate 04/04.1 continuam homologados; preservados os 13 itens aprovados manualmente no Gate 05. Esta entrega aguarda homologação expressa da nova central; Gate 06 não iniciado.

## Diagnóstico e preservação

A rota `/admin` renderizava o componente `Admin`, cuja tela autenticada era o editor de projetos. O escritório financeiro já existia separadamente em `/admin/clientes`. A autenticação por cookie e a API `/api/portal/admin` funcionavam; os cinco itens reprovados não foram tratados como cinco falhas independentes. A entrada empresarial não existia, e o link apontava para uma tela de conteúdo.

Branch `feat/site-acs-evolucao-incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`, worktree `.incremental`. Demais worktrees e alterações locais preservadas.

Snapshots em `C:/Users/ander/projetos/acsite/.local-recovery/`:

- `before-gate051-business-manager.zip`: fontes, testes, APIs, assets, documentos, configurações e build anterior. SHA-256 `4365D11E2B12821517DD216A569482F95EB7F6E6051D9C54A1E3BDE5EBA04620`.
- `before-gate051-commercial.zip`: conteúdo comercial e mídias locais.
- `before-gate051-status.txt`: inventário anterior.
- `before-gate051-finance-ficticia.json`: cópia de leitura das fichas/registros financeiros fictícios retornados pela API local, sem hashes/senhas. Não é migração nem exportação de dados reais.

Comparação com o snapshot: **71 arquivos protegidos idênticos**, incluindo todos os backends, assets, build anterior, página pública, cliente, carrosséis, central de downloads, ficha financeira e controles de campanhas. Os **quatro arquivos de conteúdo/mídia** permanecem idênticos. `.gate04-dist` e `.gate05-dist` anteriores não foram sobrescritos. Referência 5181 preservada.

## Central implementada

Entrada autenticada `/admin`: ACS Business Manager com logomarca oficial já utilizada no site, saudação, seletor mensal, indicadores, gráfico de seis meses, carteira resumida e atalhos. Identidade empresarial por tokens locais, navegação lateral no desktop e compacta em duas colunas no mobile; temas claro/escuro pelo controle existente. Tabelas possuem rolagem interna em telas pequenas.

| Módulo | Rota e comportamento |
| --- | --- |
| Visão geral | `/admin`, dashboard executivo após login válido. |
| Clientes | `/admin/carteira`, busca por cliente/estabelecimento/sistema e filtros Todos, Adimplentes, Inadimplentes, Em aberto, Ativos. |
| Contratos e sistemas | `/admin/contratos`, consulta dos sistemas vinculados aos estabelecimentos; contratos inexistentes informados como pendência. |
| Financeiro | `/admin/financeiro`, indicadores, gráfico e acesso às fichas/fluxos existentes. |
| Atendimento | `/admin/atendimento`, solicitações existentes e acesso ao cliente. Sem fluxo novo de tickets. |
| Projetos | `/admin/projetos`, editor existente, com a mesma autenticação. |
| Gerenciamento do site | `/admin/site`, módulo já homologado, com publicações/campanhas preservadas. |
| Configurações | `/admin/configuracoes`, orientações de acesso e link para configurações existentes; não simula cadastro de permissões/contratos. |

Detalhes de cliente usam `/admin/clientes?cliente=ID`, abrindo a ficha existente. Cadastro, edição, cobranças, baixas, recibos e histórico continuam no escritório original. Seu link de retorno agora abre a central. Os acessos de portfólio no gerenciamento apontam para `/admin/projetos`. O link do rodapé que apontava para projetos em `/admin` passa a identificar **Escritório**, sem redesenhar o portal.

## Fontes e regras dos indicadores

Fonte exclusiva: **GET autenticado `/api/portal/admin`**, já existente, com `clients`, `charges`, `payments`, `requests`. Nenhum store, endpoint financeiro ou permissão foi criado. Dados não são persistidos no navegador nem copiados para stores públicos/comerciais. Renovação manual e ao retornar à janela; perda de sessão remove os dados e retorna ao login existente.

| Indicador | Regra aplicada |
| --- | --- |
| MRR e contratos ativos | **Não disponíveis**: não há cadastro de contratos recorrentes, valor mensal, vigência ou recorrência confiável. Não se infere contrato a partir de cobranças ou sistemas. |
| Previsto | Soma em centavos das cobranças válidas `pending`, `overdue`, `paid`, por mês do **vencimento**, com cliente correspondente. |
| Recebido | Pagamentos confirmados no ledger `payments`, por data `paidAt`. Para cobrança `paid` sem pagamento vinculado, usa seu valor/data como fallback. Não soma pagamento vinculado e cobrança paga novamente. Recibos retidos após remoção de cliente continuam no caixa agregado. |
| Recebido sem data | Valor destacado como limitação, fora dos totais por período. O webhook existente marca `paid`, mas não informa `paidAt` nem cria um lançamento de pagamento datado. Não se usa vencimento ou criação como data fictícia de recebimento. |
| Em aberto | Saldo de cobranças pendentes de toda a carteira, independentemente do mês selecionado. Subtrai pagamentos vinculados se existirem; saldo mínimo zero. `paid` encerra o saldo conforme estado do motor atual. |
| Vencidos | Parcela do saldo aberto cujo vencimento civil é anterior a hoje em Fortaleza. No próprio vencimento ainda não é atraso. |
| Inadimplência | Clientes **ativos distintos** com saldo vencido / clientes ativos distintos. Carteira vazia resulta em 0%, sem divisão inválida. |
| Ativos/adimplentes | Status `active` do cadastro; adimplente significa ativo sem saldo vencido, podendo possuir cobranças futuras. |
| Estabelecimentos | Vínculos distintos por cliente ativo e ID. O cadastro não tem status próprio do estabelecimento; a limitação aparece na tela. |
| Valor por cliente | **Previsto no mês**, não “mensalidade contratual”. Vencimento pendente exibido a partir das cobranças existentes. |

Datas civis `YYYY-MM-DD` são preservadas. Timestamps de recebimento são convertidos para **America/Fortaleza (UTC−03:00)** antes de selecionar o mês. O gráfico termina no mês selecionado e mostra seis meses; previsto por vencimento e recebido por caixa, sem confundir os regimes.

Deduplicação por ID do cliente e chave composta cliente/ID nos registros financeiros e estabelecimentos. Cobranças canceladas conhecidas não entram no previsto/aberto; estados desconhecidos, dados inválidos e cobranças sem cliente correspondente são excluídos com aviso. Não se inventam políticas de estorno/cancelamento ou contratos. A leitura de pagamentos parciais, quando presentes no ledger, não introduz um novo fluxo de baixa parcial: o motor atual foi preservado.

## Segurança e validação

- **90 testes em 17 arquivos aprovados**, incluindo os 75 anteriores e 15 verificações novas de indicadores/interface. Na execução com concorrência irrestrita, um teste antigo de produtos excedeu 5 segundos por carga; a suíte final passou com `--maxWorkers=2`, sem alterar esse teste ou o produto.
- Reexecutados os 15 testes direcionados após o ajuste de recebimentos retidos de clientes removidos: aprovados.
- Lint sem erros/avisos; tipos e build em `.gate051-dist` aprovados.
- Nove cenários financeiros e fluxo comercial integrado do simulador aprovados: login/isolações, cadastro fictício, checkout/cancelamento/confirmação simulados, recibos, baixa, solicitações, publicação/rollback/falhas. Registros financeiros fictícios idênticos antes/depois do fluxo comercial.
- Smoke HTTP da nova candidata: rotas, chunks, login administrativo, APIs privadas, token de cliente sem privilégio de administrador, isolamento do cliente, ausência de dados financeiros na API pública e ausência de fixtures/segredos nos bundles aprovados.
- Guardas do simulador recusam produção; backend financeiro/autenticação e cliente preservados. Auditoria final **`realNetworkCalls=0`**, checkout/verificação simulados e saídas externas bloqueadas.
- Responsividade e temas implementados por CSS local; conferência visual real permanece manual. A automação visual indisponível não foi tentada novamente, conforme orientação anterior. Não se alega auditoria completa WCAG ou métricas de navegador.

## Arquivos desta etapa

Criados: `src/data/businessMetrics.ts`, `src/pages/BusinessManager.tsx`, `src/pages/BusinessManager.test.tsx`, `tests/business-metrics.test.ts`, `src/styles/business-manager.css`, `scripts/gate051-smoke.mjs` e este relatório.

Adaptados: `src/App.tsx` (rotas), `src/pages/Admin.tsx` (destino após autenticação e mensagens de falha), `src/pages/AdminClients.tsx` (seleção por query e retorno), `src/pages/AdminSite.tsx` (links ao portfólio), `src/components/Layout.tsx` (rótulo do acesso ao escritório), `scripts/homologacao.mjs` (seleção de build), `package.json`, `.gitignore` e histórico/documentação. Nenhum backend foi modificado.

## Homologação do proprietário

1. Abrir **http://localhost:5182/admin**, atualizar a página e entrar com PIN fictício **654321**. Confirmar entrada em Visão geral, não Projetos.
2. Conferir desktop/mobile e ambos os temas, logomarca, menu lateral/compacto, indicadores, tabela e gráfico. Selecionar **janeiro de 2027** para ver as cobranças iniciais fictícias: dois clientes, R$ 99,00 cada nesse mês. Esses valores vêm das fixtures do simulador, não de valores fixos do dashboard.
3. Abrir Clientes, buscar por nome/sistema e testar cada filtro. Usar Ver detalhes e confirmar a ficha original, cadastro/edição, cobranças, baixa e comprovantes.
4. Em Financeiro, comparar previsto com vencimentos e recebido com a data do pagamento. No checkout InfinitePay simulado sem data no registro, conferir o aviso de recebimento sem data, em vez de receita estimada no mês.
5. Conferir Contratos e sistemas e suas limitações, Atendimento com solicitações existentes, Projetos com o editor original e Gerenciamento do site com o ciclo de campanha já aprovado.
6. Sair da central, tentar retornar e confirmar a exigência de autenticação. Cliente Aurora: telefone **85900000001**, PIN **1234**; Boreal: **85900000002**, PIN **5678**. Confirmar que cliente não acessa dados administrativos.
7. Conferir portal e cliente anteriormente aprovados; somente dados fictícios e pagamentos simulados. Consultar **http://localhost:5182/__homolog/audit** e confirmar zero chamadas reais.

Servidor atual: `npm run homologacao:gate051`. Build: `npm run build:gate051`. Para referência anterior do Gate 04, o build e o comando `homologacao:gate04` continuam preservados (usar apenas um servidor por vez em 5182). O reinício desta entrega reinicializou as fixtures financeiras em memória e as sessões; conteúdo comercial persistido foi mantido, e a cópia de leitura anterior está no snapshot.

**Situação atual:** central aprovada expressamente pelo proprietário como “PERFEITO”; implementação encerrada. As confirmações manuais não individualizadas e as limitações de dados estão consolidadas em `ENCERRAMENTO_GATE051.md`. Sem serviços adicionais, migração, commit, push, merge ou deploy. Não avançar ao Gate 06 sem autorização específica.
