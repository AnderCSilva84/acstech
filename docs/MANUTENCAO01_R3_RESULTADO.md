# Manutenção 01-R3 — integração local proporcional

14/12/2026, Fortaleza. Recalibração autorizada: manter KISS/YAGNI, reutilizar Blobs/Functions e implementar somente a integração necessária. Baseline funcional/visual 01-R2: **67/67 aprovados pelo proprietário, sem ressalvas**, com registro no histórico. Esta rodada não presume homologação funcional adicional nem validação de produção.

## Implementação

Um documento financeiro **por cliente**, com CAS por ETag forte, contém contratos, mensalidades, pagamentos, histórico, operações concluídas e IDs dos estabelecimentos utilizados pelos contratos. O cadastro de autenticação continua separado; senhas/PIN hashes não são copiados para o documento financeiro. Sem novo banco, serviço ou dependência externa.

`/api/portal/contracts` agora é uma Netlify Function localmente preparada, não uma rota exclusiva do simulador. Reutiliza `planContract`, autenticação existente, validação administrativa/origem, prévia com revisão, confirmação idempotente e regras financeiras homologadas. Edição de valor, duração, geração e avisos continuam usando os mesmos componentes/regras. Não houve alteração visual.

Baixas e classificação/criação de cobranças são executadas sobre um estado em preparação e confirmadas num CAS único. Baixa e pagamento não ficam parcialmente gravados caso o CAS falhe. Concorrência entre Functions não depende da fila em memória: escritores com a mesma revisão disputam a mesma chave, e somente um confirma. Não há retry automático de efeitos externos.

Leitores administrativos, área do cliente, comprovantes, compartilhamento e lembretes usam a fonte financeira autoritativa, com snapshot por cliente dentro da invocação para não misturar cobranças e pagamentos de revisões diferentes. Índices legados são preservados, mas novas parcelas são resolvidas pela fonte autoritativa; para o volume atual, a resolução de checkout/webhook percorre os clientes existentes, sem novo índice distribuído.

IDs de estabelecimentos existentes são conservados. Edições desses vínculos participam do CAS financeiro; retirar um estabelecimento com contrato é recusado. Campos de cadastro não financeiros e índices de login conservam a arquitetura anterior de registros separados, sem alegação de atomicidade global do cadastro. Os leitores financeiros utilizam os IDs confirmados no documento, mesmo se uma atualização concomitante do cadastro não concluir.

Checkout reserva valor, tentativa e identificador antes de chamar o provedor. Emissão confirmada fica rastreada e seu link é reutilizado. Falha depois da resposta mantém reserva e impede reemissão automática. Webhook confere valor original e confirmação do provedor e grava por CAS; repetição da mesma transação é idempotente e transação diferente numa cobrança paga requer conferência. Cobranças antigas com checkout desconhecido permanecem protegidas contra reprecificação.

## Stores, contexto e ativação futura

| Ambiente | Cadastro/legado | Financeiro autoritativo |
| --- | --- | --- |
| Produção | `acs-client-portal` existente | `acs-financial-production` |
| Desenvolvimento/homologação | `acs-portal-<hash do contexto e deploy>` | `acs-financial-<mesmo hash>` |

Os nomes são derivados exclusivamente do `context.deploy` fornecido pelo runtime. Contexto ausente/inválido é recusado, sem fallback para produção. Produção mantém nomes estáveis entre deploys. A seleção do catálogo/mídias de projetos também foi ajustada porque compartilhava o store legado: somente seleção por contexto, sem reconstruir o módulo.

A ativação requer `ACS_FINANCIAL_MODE=client-cas-v1`. O provedor real somente é permitido em contexto `production` e com `ACS_FINANCIAL_PAYMENTS=live`; nenhuma dessas configurações remotas foi alterada. Em contexto remoto não produtivo, chamadas ao provedor são bloqueadas mesmo com configuração indevida de `live`. O modo `local-simulated` somente é aceito em `dev` com origem HTTP localhost/127.0.0.1, onde o simulador intercepta a rede. E-mail financeiro externo é recusado fora de produção. Cookies, duração de sessão e permissões não foram modificados.

Cliente legado ainda não adotado continua legível; suas escritas financeiras são recusadas com mensagem de adoção pendente. Não há migração implícita ao primeiro acesso. Novo cadastro administrativo pode inicializar um documento vazio para o novo ID, sem copiar cobranças antigas. Não existe endpoint público ou administrativo para adotar/restaurar dados reais.

## Testes e evidências

- **13 testes técnicos únicos aprovados**, em `tests/financial-r3.test.ts`: persistência por cliente, duas instâncias concorrentes, idempotência, revisão obsoleta, baixa atômica/falha de gravação, autorização/origem/isolamento, reserva/emissão/reutilização de checkout, falha após resposta do provedor, webhook/comprovante, legado somente leitura/adoção explícita, preservação de pagas/parciais/checkout, contexto/configuração, snapshot de leitura, dry-run/backup e IDs dos estabelecimentos. Provedor e SDK substituídos por fakes; nenhuma chamada real. Quatro casos afetados pelo bloqueio final do provedor foram reexecutados, sem contar como testes adicionais.
- Lint geral, tipos da aplicação, tipos específicos das Functions (`tsconfig.financial.json`) e **um build frontend** aprovados. Os últimos ajustes exclusivos do backend tiveram somente as verificações direcionadas pertinentes; o bundle local das Functions iniciou sem erro. Suítes R1/R2 não foram repetidas.
- Dry-run local elegível: **2 clientes fictícios, 8 contratos, 109 cobranças e 4 pagamentos**. Sem inconsistências; **72 avisos de checkout desconhecido** foram preservados como proteção, não convertidos em certeza de ausência de link.
- Backup local conferido por SHA-256; documentos persistidos coincidem com seus hashes. Dados de autenticação não integram o backup financeiro por cliente.
- Conferência técnica HTTP, sem interface/navegador: Home 200; contratos anônimo 401; contratos administrativo 200; área do cliente 200 e isolada; cliente não autorizado na API contratual; comprovante 200; prévia 200 sem gravação. O primeiro verificador encontrou somente uma diferença de ordem no agrupamento dos contratos; comparação corrigida por ID, sem modificar dados.
- Resultado sanitizado em `.local-recovery/financial-r3-http-result.json`. Auditoria: checkout simulado 0, verificação simulada 0, notificações 0, saídas bloqueadas 0, chamadas reais 0. As emissões dos testes unitários usaram somente mocks em memória.
- Estado R2, contratos, cobranças, pagamentos e identificadores anteriores preservados; nenhuma operação real. Sem navegador, screenshots, Playwright ou homologação automatizada pela interface.

## Backup, migração e recuperação

Ferramenta simples: `scripts/financial-migration.mjs`. Não importa SDK, não acessa a rede e não aplica migração real. Exige `--fictitious`, entradas/saídas dentro de `.local-recovery` e nomes de clientes explicitamente fictícios. O plano é uma função pura, também utilizada na inicialização local da R3.

Comandos, a partir de `.incremental`:

```powershell
node scripts/financial-migration.mjs --fictitious --input=../.local-recovery/mensalidades11-ledger/state.json
node scripts/financial-migration.mjs --fictitious --verify --input=../.local-recovery/mensalidades11-r3/adoption-backup.json
```

O backup já existente não é sobrescrito. Para criar outro quando necessário, acrescentar `--backup=<novo caminho local>`; não há motivo para repeti-lo nesta entrega. O dry-run valida referências, IDs, valores, vencimentos, contratos e tamanho; separa operações por cliente e não infere contratos legados.

R3 local: `.local-recovery/mensalidades11-r3/`, com documentos, legado fictício e sessões do provedor próprios. A inicialização adota somente a cópia fictícia validada e usa `onlyIfNew`; reinícios leem os documentos existentes, sem sobrescrever edições da homologação. R2 permanece em `.local-recovery/mensalidades11-ledger/`, com build anterior em `.local-recovery/mensalidades11-build/static`; cópia dos handlers anteriores em `.local-recovery/mensalidades11-r2-backend/`.

Recuperação local: parar apenas o simulador, preservar os arquivos R3 atuais para conferência e verificar o backup antes de substituir qualquer documento fictício. Se houver alterações posteriores, não restaurar a versão antiga indiscriminadamente: comparar revisões/histórico e decidir a recuperação. Não há roubo automático de trava; trava local residual após encerramento abrupto requer conferência de que nenhum escritor permanece ativo.

Migração futura real exige autorização separada: congelar os escritores antigos durante a janela, obter backup restrito e validado, conferir dry-run por cliente e revisão da origem, criar documentos com condição de inexistência, verificar integridade e somente então ativar os leitores/escritores novos. Não remover chaves antigas. A ferramenta desta rodada não executa esse procedimento remoto.

**Rollback de código sozinho é insuficiente depois de novas gravações autoritativas.** Antes da adoção, o deploy anterior pode ser elegível. Depois, é necessário impedir escritores antigos, reconciliar pagamentos posteriores e definir retorno de dados ou correção compatível. Nenhuma restauração financeira automática ou migração real foi autorizada/executada.

## Garantias e limites

Atomicidade é **por cliente**, não entre clientes, stores, cadastro de autenticação ou provedor. Documento limitado conservadoramente a 2 MiB; excesso bloqueia a operação e exige revisão. Sem garantia de disponibilidade irrestrita: um conflito gera 409 e exige nova prévia, preservando integridade.

Reserva de checkout inconclusiva exige conferência; não há invalidação presumida de links antigos nem reemissão automática. Cobranças e clientes não podem ser excluídos pelas rotas financeiras nesta candidata, para preservar os registros durante a transição. Solicitações e funções de leitura/comprovantes permanecem disponíveis. A remoção de estabelecimento referenciado por contrato é recusada.

Cadastro e índices de login continuam separados; uma falha nesses registros não é tratada como transação financeira global. O backup de adoção contém dados financeiros e referências de estabelecimentos, não um backup completo de autenticação. Uma publicação real deverá incluir backup restrito dos registros cadastrais envolvidos sem os expor em documentação ou artefatos públicos.

Não foi validado runtime real, CDN, quotas ou permissões remotas. A infraestrutura está **implementada e validada localmente**, não homologada em produção.

## Arquivos principais

- Novos: `_shared/financial-repository.ts`, `_shared/financial-runtime.ts`, `portal-contracts.ts`, `scripts/financial-local-store.mjs`, `scripts/financial-migration.mjs`, `tests/financial-r3.test.ts`, `tsconfig.financial.json`.
- Adaptados: `_shared/core.ts`, `_shared/notices.ts`, `portal-admin.ts`, `portal-data.ts`, `portal-login.ts`, `portal-receipt.ts`, `portal-checkout.ts`, `infinitepay-webhook.ts`, `receipt-share.ts`, `payment-reminders.ts`, `email-reminders.ts`; `projects.ts` e `project-media.ts` somente para seleção do store compartilhado por contexto; `scripts/homologacao.mjs` para a candidata isolada.
- `src/data/contractModel.ts`: somente campo opcional de IDs/metadados de estabelecimentos no estado persistido; regras homologadas e apresentação não foram alteradas. Documentação/histórico atualizados.

## Candidata e roteiro manual

**http://localhost:5182/** — administrador fictício **654321**. Aurora: **85900000001**, PIN **1234**. Contratos em `/admin/contratos`; fichas em `/admin/clientes`; cliente em `/cliente`. O operador pode homologar usando os cenários já existentes, sempre fictícios.

1. Editar valor/vigência e duração, conferir impacto, confirmar, recarregar e consultar histórico/renovação.
2. Conferir parcelas pagas/parciais e checkout protegido; vincular somente cobranças legadas explicitamente selecionadas.
3. Consultar ficha, indicadores e comprovantes; testar baixa exclusivamente simulada e área do cliente.
4. Para checkout simulado, usar cobrança elegível da cópia R3. Reserva inconclusiva deve bloquear repetição, sem contornar a proteção.

Reinício autorizado local: `node scripts/homologacao.mjs --port=5182 --contracts-r3 --commercial-only`. O build R3 está separado em `.local-recovery/mensalidades11-r3-build/static`.

## O que falta para publicar

Aceite manual do proprietário; autorização expressa para validação remota isolada; comprovação do runtime/Blobs/segregação em ambiente correspondente; autorização de backup e migração real com janela de corte; configurações de ativação conferidas; autorização específica para commit/integração/deploy único e plano de rollback compatível com os dados já adotados. Nenhuma dessas operações foi iniciada.

Branch mantida: `feat/site-acs-evolucao-incremental`, HEAD `db4f1be`. Produção de referência preservada: deploy `6b1ecb40cbccb3b4a68e3903`. Nenhum commit, push, merge, deploy, alteração remota ou operação financeira real.

**Entrega local concluída; aguardar homologação e autorização do proprietário.**
