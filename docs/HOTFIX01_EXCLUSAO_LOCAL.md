# Hotfix 01 — exclusão de mensalidades, candidata local

Exclusão elegível pelo endpoint administrativo existente: prévia da revisão, motivo e confirmação explícita, seguida de uma única transação client-cas-v1. Cobrança e histórico são persistidos juntos; CAS impede disputa com pagamento ou checkout. Bloqueio genérico do repositório continua preservando pagamentos e índices: o hotfix altera somente o snapshot transacional autorizado, sem apagar o legado.

Permite abertas/vencidas sem pagamentos/comprovantes, com checkout explicitamente `none` e sem outros sinais de emissão. Recusa pagamentos sem conciliação, parcelas pagas/parciais, transações, comprovantes e checkout emitido/reservado/desconhecido. Vínculo com contrato ou histórico contratual bloqueia a exclusão, impedindo regeneração; não muda duração nem remove vínculos silenciosamente.

As 36 cobranças legadas não são regularizadas automaticamente. Sem sinais locais e sem pagamentos, o administrador pode registrar uma conferência individual no painel/suporte InfinitePay, declarando ausência de link ativo/pendente ou pagamento e informando evidência (referência, data e resultado). A aplicação não comprova nem invalida links no provedor. Na falta dessa confirmação externa, manter bloqueada. A regularização fica no histórico, preserva a situação anterior e exige nova confirmação separada para excluir. Havendo sinais existentes, a aplicação recusa a regularização por essa via.

Histórico administrativo fica no mesmo documento por cliente (`administrativeHistory`), com operação, autor disponível na sessão (`Administrador autenticado`), data, motivo, evidência e cópia integral da cobrança. Sessão existente não identifica nominalmente o operador, portanto não se inventa identidade.

18 testes dirigidos aprovados: 17 de regras/CAS/falhas e um de API/autorização/origem/revisão/confirmacão. Os 13 testes anteriores dessa suíte não foram repetidos. Lint dos arquivos alterados e tipos frontend/financeiro aprovados. Um build frontend local para a nova confirmação; sem navegador automatizado.

Candidata: http://localhost:5182/admin/clientes — PIN fictício `654321`. Entrar no cliente Aurora e conferir as mensalidades `HOTFIX FICTÍCIO` (uma aberta e outra vencida); cancelar uma confirmação, excluir outra e recarregar. Comparar com parcelas contratuais e pagas, que devem ser recusadas. Para checkout desconhecido, usar exclusivamente evidência inventada neste simulador. Integrações InfinitePay/Resend e produção não foram modificadas; nenhum deploy, commit, migração ou exclusão real.

Arquivos do hotfix: `netlify/functions/_shared/charge-deletion.ts`, `netlify/functions/portal-admin.ts`, `src/pages/AdminClients.tsx`, `tests/charge-deletion.test.ts`, um teste dirigido em `tests/financial-r3.test.ts`, seleção `--hotfix01` em `scripts/homologacao.mjs`. Aguardar homologação manual e autorização de publicação.
