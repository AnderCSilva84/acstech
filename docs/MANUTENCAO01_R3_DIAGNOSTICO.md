# Manutenção 01-R3 — diagnóstico direcionado e decisão necessária

> Histórico superado pela autorização expressa de recalibração e pela implementação local relatada em [MANUTENCAO01_R3_RESULTADO.md](MANUTENCAO01_R3_RESULTADO.md). A decisão arquitetural foi autorizada; a produção e a migração real continuam não autorizadas. As evidências abaixo permanecem como diagnóstico anterior, não como situação final da implementação.

## Homologação preservada

Aceite definitivo do proprietário em **14/12/2026**: paginação 8/8, funcional R1 51/51, visual R2 8/8; **67/67, 100%, sem ressalvas**. Registrado no histórico. Branch `feat/site-acs-evolucao-incremental`, HEAD `db4f1be`; alterações locais anteriores, candidatas e referências recuperáveis preservadas. Produção de referência informada: deploy `6b1ecb40cbccb3b4a68e3903`. Não foi consultada nem modificada.

## Resultado: bloqueio arquitetural

A preparação não pode ser declarada pronta para produção. A autorização determina: “Caso a infraestrutura existente não ofereça garantias suficientes, apresentar o impedimento técnico e aguardar autorização antes de alterar a arquitetura.” Essa condição foi identificada; nenhuma Function, modelo financeiro ou adaptador foi modificado nesta rodada.

O armazenamento Blobs existente tem operações condicionais **por chave**. Isso permite construir soluções de concorrência, mas o backend atual não possui uma transação que cubra contrato, mensalidades, pagamentos e histórico. Consistência forte de leitura não converte várias gravações em uma transação. Não há fundamento para simplesmente copiar o ledger do simulador para uma Function e manter os escritores antigos em paralelo.

## Evidências no código local

| Ponto | Evidência | Consequência para a integração |
| --- | --- | --- |
| `netlify/functions/_shared/core.ts:7` | Store fixo `acs-client-portal`, consistência forte | Sem seleção explícita de ambiente financeiro nessa camada; a homologação atual depende de substituição local do SDK. Não basta reutilizar a seleção dos stores comerciais. |
| `netlify/functions/portal-admin.ts:54` e `:55` | Baixa grava pagamento e depois cobrança, sem CAS | Falha entre operações ou concorrência com edição contratual pode produzir estados incompatíveis. |
| `netlify/functions/portal-admin.ts:81` | Cobrança e índice gravados com `Promise.all` | Não comprova atomicidade do conjunto. |
| `netlify/functions/infinitepay-webhook.ts:2` | Lê cobrança, valida valor e grava estado pago sem CAS | Pode sobrescrever uma alteração concorrente entre leitura e gravação. |
| `netlify/functions/portal-checkout.ts:3` | Lê valor e emite link sem reserva persistida | Uma emissão real não pode ser desfeita por falha posterior de CAS; é necessário reservar antes e reconciliar ambiguidades sem reemitir. |
| `netlify/functions/portal-admin.ts:67` | Edição do cliente recria IDs de estabelecimentos | Contratos persistidos precisam de preservação explícita dos IDs, sem inferir associação por nome. |
| `scripts/contract-ledger.mjs:15` e `:16` | Estado local único e projeção em Map; fila por processo | Testes locais não demonstram coordenação de Functions independentes. |
| `scripts/contract-ledger.mjs:33` | Handler é executado antes da confirmação do estado resultante | Não deve ser transportado como transação distribuída: efeitos externos e escritores antigos não participam do mesmo CAS. |
| `scripts/contract-cas-store.mjs:22` e `:24` | Adaptador condicional somente na chave `ledger` | Protege esse documento, não as chaves legadas ainda lidas e gravadas pelas Functions. |
| SDK instalado `@netlify/blobs/dist/main.d.ts:235` | `set`/`setJSON` recebem uma chave e opções `onlyIfNew`/`onlyIfMatch` | Evidência do protocolo disponível; não é validação do runtime remoto. |

Exemplos de risco derivados do código, **não incidentes observados em produção**: uma baixa pode ler R$ 90,00, uma edição alterar a cobrança para R$ 149,90 e a baixa regravar a cópia antiga como paga; uma emissão pode criar link antes de o coordenador detectar conflito. Criar store só de contratos mantém esses riscos porque cobranças e seus escritores continuariam fora da revisão contratual.

## Proposta mínima para autorização arquitetural

Reutilizar o Blobs e o motor de regras já homologado, com **estado financeiro autoritativo por cliente**, atualizado por CAS de revisão exata. O documento conteria contratos, cobranças, pagamentos vinculados, histórico, idempotência e reservas de checkout daquele cliente. Não incluir credenciais de login nesse documento. Não contratar novo serviço nesta proposta.

Isso é uma proposta, não uma arquitetura adotada ou implementada. Sua viabilidade depende de testes locais de tamanho, concorrência e compatibilidade e, posteriormente, validação autorizada no runtime isolado. Históricos/documentos crescentes e clientes muito grandes podem exigir outra decisão antes da implementação.

Todas as rotas que alterem cobranças, baixas, pagamentos, categorias, vínculo contratual e checkout devem compartilhar o mesmo repositório/revisão. Leituras administrativas, cliente e comprovantes devem usar a mesma fonte confirmada. Índices e cadastro devem ter protocolo explícito de resolução e recuperação; não apresentar índices gravados em paralelo como transação financeira. Preservar identificadores de estabelecimentos quando editados.

Checkout: reservar atomicamente valor e tentativa antes do provedor, impedir alteração/segunda emissão enquanto pendente, persistir resposta separadamente e bloquear ambiguidades para conferência. Webhook deve conferir a tentativa e o valor original e confirmar por CAS; nenhum retry cego de uma emissão externa. Cobranças antigas sem evidência continuam desconhecidas/protegidas.

Separação de ambiente deve ser explícita e validada no servidor: adaptador local exclusivamente fictício; contexto remoto de homologação com store próprio explicitamente selecionado; produção somente em contexto autorizado. Ausência de configuração deve recusar inicialização, sem fallback para store real. Não alterar cookies, permissões ou autenticação existente.

Alternativa: persistência transacional distinta. Exigiria aprovação específica de arquitetura, infraestrutura e eventuais custos; não foi criada, consultada ou contratada.

## Preparação de migração, backup e rollback — plano não executado

1. Localmente, construir adaptador e testes sobre fixtures novas ou cópias fictícias, sem importar dados reais. Dry-run com manifesto de chaves, IDs, revisões, valores, referências, duplicidades e inconsistências; associações contratuais somente declaradas pelo administrador.
2. Provar transições de falha e concorrência, reserva de checkout, aplicação idempotente e preservação de comprovantes/IDs. Recusar clientes inconsistentes, sem “corrigir” automaticamente valores ou vínculos.
3. Somente após autorização remota específica: backup cifrado e restrito dos registros que serão afetados, com manifesto/hash, revisões e capacidade de recuperação validada. Não executar exportação nesta rodada. Reavaliar volume e janela operacional antes de qualquer adoção real.
4. Transição controlada de fonte autoritativa: impedir escritores antigos concorrentes durante corte, validar revisão de origem e estado completo antes de ativar cada unidade. Não apagar chaves legadas. Leitores devem ter regra determinística; falha no estado novo não deve provocar gravação silenciosa no legado.
5. Recuperação: reaplicar operação idempotente ou concluir transição pela revisão registrada. Restauração de dados reais depende de autorização e conferência dos pagamentos posteriores; nunca substituir o estado atual por snapshot antigo indiscriminadamente.
6. Rollback: antes de qualquer escrita nova, código anterior pode ser elegível; depois da adoção, o código antigo isoladamente **não é rollback seguro** porque desconhece a fonte nova. Exigir procedimento de retorno de dados reconciliado e interrupção controlada dos escritores, ou correção com repositório compatível. Não restaurar dados financeiros automaticamente.

## Arquivos previstos, após aprovação

Repositório financeiro compartilhado e seleção de contexto em `netlify/functions/_shared/`; Function `/api/portal/contracts`; integração dirigida em `core.ts`, `portal-admin.ts`, `portal-data.ts`, `portal-checkout.ts`, `infinitepay-webhook.ts`, `portal-receipt.ts` e leitores de comprovantes associados; ferramenta exclusivamente local de dry-run/manifesto e testes técnicos do protocolo. A lista final dependerá da decisão aprovada. Componentes visuais homologados não precisam ser redesenhados.

## Testes e entrega desta rodada

Inspeção estática apenas dos módulos necessários e do SDK instalado, reaproveitando relatórios anteriores. Não foram executados navegador, screenshots, novos testes, lint, tipos ou build: houve somente documentação e a implementação afetada parou no bloqueio arquitetural; não há código novo para compilar. Os resultados R1/R2 permanecem históricos, sem serem atribuídos a uma infraestrutura de produção inexistente.

Arquivos alterados nesta rodada: este relatório e `docs/HISTORICO_GATES.md`. Nenhum commit, push, merge, deploy, migração, dado real, store remoto, operação financeira ou notificação.

Roteiro manual, quando autorizada e entregue a integração isolada: cliente com múltiplos contratos; edição e vigência; baixas/checkout protegidos; confirmação concorrente e recuperação; releitura administrativa/cliente/comprovantes; execução local do dry-run com relatório sem aplicar. A candidata visual/funcional R2 continua como referência e não demonstra o futuro backend remoto.

**NO-GO para produção e para implementação da mudança arquitetural sem decisão do proprietário.** Próxima ação: autorizar ou ajustar o estado financeiro autoritativo por cliente e a coordenação dos escritores existentes. Isso não autoriza publicação nem acesso remoto; tais operações continuam dependendo de autorização posterior.
