# Manutenção Evolutiva 01 — resultado remoto e autorização final pendente

**15/12/2026, 09:22 de Fortaleza — validação remota isolada aprovada.** Baseline funcional/visual permanece congelada em 88/88, sem nova homologação automatizada.

- Segunda tentativa autorizada: **um novo deploy**, `6b213108d71293bb767ce6b9`, contexto `deploy-preview`.
- URL: https://6b213108d71293bb767ce6b9--acstech.netlify.app
- Correção exclusiva do adaptador: preservar a leitura nativa de `NETLIFY_BLOBS_CONTEXT`. Nenhuma alteração da candidata funcional/visual; frontend homologado reutilizado, incluindo renovações.
- Produção confirmada inalterada antes/depois: deploy `6b1ecb40cbccb3b4a68e3903`, commit `db4f1be`.

## Evidências indispensáveis

Isolamento confirmado por GET **antes da primeira gravação**: stores vazios, contexto não produtivo e prefixo exclusivo `r4-82644da645b1-`. Stores utilizados: `r4-82644da645b1-acs-portal-ba502cb4bc9f` e `r4-82644da645b1-acs-financial-ba502cb4bc9f`. Somente dois clientes fictícios de teste; nenhum cadastro financeiro real foi consultado ou migrado.

Functions executaram no runtime remoto. Contrato e parcelas foram gravados e relidos do Blobs; repetição idempotente não duplicou registros. Duas confirmações concorrentes com revisão de entrada 1 produziram **200 e 409**; permaneceu somente a vencedora, com histórico consistente e revisão final 2. Revisão obsoleta: **409**; revisão ausente: **428**, ambas sem persistência indevida. Documentos dos clientes fictícios terminaram com revisões 2 e 0 e ETags fortes.

Login administrativo e cliente: **200**. Acesso administrativo sem sessão ou com token de cliente: **401**. Cliente B não recebeu cobranças de A. Checkout real: **503 deliberado**, sem alteração do estado. **Zero operações financeiras reais e zero notificações externas**; provedor bloqueado pelo runtime e pelo adaptador. Credencial diagnóstica temporária descartada, com expiração automática. Não é necessário repetir o deploy para reaproveitar estas evidências.

Registro sanitizado completo: `.local-recovery/maintenance01-r4-attempt2-result.json`. Manifesto do artefato: SHA-256 `8cd186883e50e1ebca2ff28197b8dfee1337d59c6e721995d954876355120346`.

## Procedimento para aprovação final do proprietário

1. **Preparar o corte:** reconfirmar produção e artefato aprovado; definir janela curta sem concorrência com escritores antigos. Conferir emissões e retornos pendentes e o procedimento de conciliação do período. Não presumir que bloquear a tela administrativa bloqueia webhooks.
2. **Backup restrito:** copiar os registros cadastrais/financeiros envolvidos dos três clientes, respectivos índices, pagamentos, comprovantes, contratos e histórico; guardar revisões/hashes e verificar a recuperação. Nenhum segredo deve ir ao relatório, repositório ou artefato público.
3. **Dry-run e adoção:** conferir cliente por cliente, preservar IDs e valores, não inferir contratos ou situação de checkout. Havendo inconsistência ou alteração da origem durante o corte, interromper. Criar os documentos com condição de inexistência e conferir integridade; conservar o legado. A ferramenta entregue para fixtures não deve ser executada sobre dados reais sem preparação/autorização operacional específica.
4. **Publicação e ativação:** empacotar as Functions normais e o frontend homologado, **sem o adaptador diagnóstico, credenciais ou fixtures**. Este deploy isolado não deve ser promovido para produção. Conferir configurações por contexto (`ACS_FINANCIAL_MODE=client-cas-v1`; provedor real somente quando autorizado em produção), controlar os gatilhos do CI/CD e executar uma única publicação da candidata limpa. Commit/push/merge também dependem da autorização final. Reabrir após conferir os três clientes, leituras e comprovantes, sem cobranças reais de teste.
5. **Recuperação:** antes de novas gravações autoritativas, o código anterior pode ser elegível. Depois delas, interromper escritores e reconciliar os eventos posteriores ao backup antes de qualquer restauração. **Rollback de deploy sozinho não recupera os dados.** Não sobrescrever pagamentos posteriores nem restaurar registros financeiros automaticamente.

## Limites e decisão

O bloqueio de contexto Blobs foi resolvido no adaptador e a validação remota indispensável passou. Isso não valida migração real, volume ou estado dos três clientes, pois esses dados não foram acessados. A troca exige backup conferido e corte sem escritores antigos concorrentes. Permanecem as limitações já documentadas da solução: atomicidade por cliente, reservas de checkout ambíguas bloqueadas para conferência e exclusões financeiras protegidas.

Nenhuma nova funcionalidade, arquitetura, serviço, revisão visual, operação financeira real, migração real, commit, push, merge ou alteração de produção nesta rodada. Sem navegador, screenshots, repetição dos 88 itens ou build frontend redundante.

**GO técnico para preparar o corte conforme o procedimento acima. Aguardar autorização final expressa para backup real, migração, ativação e publicação; nenhuma dessas ações foi iniciada.**
