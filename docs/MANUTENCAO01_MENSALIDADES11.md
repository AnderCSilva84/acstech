# Manutenção evolutiva 01 — diagnóstico e candidata parcial

> Atualização: a autorização estrutural posterior permitiu evoluir a candidata. O diagnóstico abaixo permanece como histórico; a situação atual, implementação e limitações estão em `MANUTENCAO01_CONTRATOS_CANDIDATA.md`.

14/12/2026. Produção protegida por referência homologada: commit `db4f1bed8b05d1aef2fef9f431b9d773448daacb`, deploy `6b1ecb40cbccb3b4a68e3903`. Nenhum acesso a dados reais ou alteração externa nesta rodada. HEAD e branch da candidata preservados; demais alterações locais e artefatos anteriores mantidos.

## Bloqueio da gestão contratual

Conforme a regra expressa do proprietário, a implementação de edição de valor, vigência, duração, geração e histórico contratual foi interrompida antes de alterar os módulos financeiros:

1. `netlify/functions/_shared/core.ts:3`: estabelecimento contém somente `id`, `name`, `system` e `url`. Não existe contrato, valor mensal, vigência, modalidade ou número de parcelas.
2. `core.ts:5`: cobrança está vinculada somente por `clientId`. Não possui `contractId`, `establishmentId`, vínculo estável ao sistema, competência ou número da parcela. Logo, não é seguro atualizar apenas um sistema/estabelecimento com base no texto da descrição.
3. `netlify/functions/portal-admin.ts:78`: a ação de criar cobrança gera registro individual com ID aleatório; não há mecanismo de geração recorrente, calendário de valores vigentes ou deduplicação por contrato/competência.
4. `netlify/functions/portal-checkout.ts:3`: cria checkout externo sem persistir localmente seu vínculo/estado. Não é possível garantir que uma cobrança aparentemente pendente nunca tenha sido enviada ao checkout. O webhook existente identifica a cobrança e exige igualdade do valor antes da baixa.
5. Alteração conjunta de contrato e várias cobranças precisaria de protocolo persistente de revisão/idempotência e recuperação de falhas, coordenado com checkout e baixa. O CAS de conteúdo comercial não serve como autorização para modificar o motor financeiro.

Portanto, não foram acrescentados botões ou modais de edição sem suporte seguro de persistência. Também não se estimaram contratos ou duração dos registros legados. A entrega não é declarada completa para Gestão de Mensalidades 1.1.

### Decisões mínimas que dependem do proprietário

- Autorizar estrutura aditiva de contratos com ID estável, cliente/estabelecimento/sistema, modalidade, quantidade/primeiro vencimento, versões de valor, revisão e histórico. Definir vinculação administrativa explícita dos legados; nunca automática por nome ou valor.
- Autorizar novos campos de vínculo em cobranças futuras, identificação de competência/parcela e chave idempotente; definir geração recorrente e horizonte de materialização.
- Autorizar tratamento seguro integrado ao checkout para persistir reservas/vínculos e coordenar alterações com cobranças e pagamentos. Sem essa autorização, não se pode editar com segurança valores de cobranças já emitidas.
- Definir a redução de prazo: manter cobranças já existentes e reduzir apenas a geração futura, ou autorizar fluxo explícito de cancelamento de cobranças elegíveis. Não excluir nem cancelar automaticamente registros pagos, vencidos, parciais ou transacionados.

Não se executou migração, não se criaram stores financeiros novos e não se modificaram checkout, webhook, regras de cobrança, contratos ou registros.

## Implementação independente concluída: paginação

Ficha administrativa: 10 cobranças por página, anterior/próxima e páginas numeradas, intervalo e total. Aplicada após filtros e ordenação, reiniciando a página ao trocar cliente, aba, filtro ou ordem. Ao reduzir o conjunto, a página é limitada ao último intervalo válido. Valores e indicadores continuam calculados sobre todos os registros, preservando seu cálculo existente e ações por cobrança.

Área do cliente: mesma paginação na lista de cobranças já autorizada pela sessão, preservando ordem recebida da API, pagamentos e comprovantes existentes. Nenhum campo adicional ou permissão foi exposto. Não se paginaram solicitações ou comprovantes fora do escopo.

Controles usam tokens do tema existente, quebra de linha em mobile e até sete números de página com reticências em listas longas, evitando navegação excessiva.

## Validação e acessos

10 testes dirigidos únicos aprovados: paginação 0/1/10/11/24/65, navegação, troca de escopo, filtros, cronologia, totais independentes da página, ação de baixa apontando ao registro correto, isolamento da ficha e paginação do cliente sem checkout. Uma expectativa de teste foi corrigida antes da aprovação; não houve falha funcional correspondente.

Tipos e build aprovados. Lint: zero erros, um aviso de Fast Refresh por exportar o hook junto do componente compartilhado; não afeta o build ou o comportamento em produção. Não se repetiram suítes amplas.

Smoke local: rotas públicas/cliente/admin disponíveis, login fictício confirmado e 36 cobranças por cliente. Auditoria: zero chamadas de rede reais, zero checkout ou verificações de pagamento. Não houve commit, push, merge ou deploy.

**Candidata parcial: http://localhost:5182/**.

- Admin: PIN **654321**, ficha em `/admin/clientes`.
- Cliente Aurora: telefone **85900000001**, PIN **1234**.
- Cliente Boreal: telefone **85900000002**, PIN **5678**.
- Cada cliente possui 36 cobranças fictícias para conferir páginas 1–4. Testar anterior/próxima, páginas numeradas, filtros e ordenação; comparar os totais antes/depois da navegação. Conferir temas e mobile.
- Conteúdo comercial do simulador usa diretório separado `.local-recovery/mensalidades11-content`; financeiro fictício fica em memória. Reiniciar: `node scripts/homologacao.mjs --port=5182 --mensalidades11 --commercial-only`.
- Build separado: `.local-recovery/mensalidades11-build/static`.

Arquivos desta manutenção: `src/components/RecordPagination.tsx`, `src/styles/record-pagination.css`, `src/components/ClientFinancialProfile.tsx`, `src/pages/ClientPortal.tsx`, testes direcionados, adaptação local de `scripts/homologacao.mjs` e este relatório. Alterações anteriores não foram descartadas.

**Próximo passo: homologação da paginação e autorização específica das mudanças estruturais/checkout acima antes de implementar edição de mensalidades e duração contratual. Nenhuma publicação autorizada ou executada.**
