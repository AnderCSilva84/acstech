# Manutenção Evolutiva 01 — 01-R5 interrompida com produção recuperada

15/12/2026, Fortaleza. Homologações anteriores preservadas: 88/88 manuais, 13/13 técnicos e validação remota isolada aprovada.

## Execução autorizada e resultado

- Artefato limpo conferido contra as fontes da validação remota e o frontend homologado, sem novo build frontend: 16 Functions normais, sem adaptador diagnóstico. Manifesto SHA-256 `ee039979ec490e6112d99343010db7e2a3a611cb3d507dbc63e58b4313cfc8ad`.
- Suspensão reversível do site: HTTP 204. As rotas administrativas e de webhook retornaram 404 tanto no domínio oficial quanto no permalink antigo durante a suspensão. As invocações anteriores receberam intervalo de drenagem de 80 segundos.
- Preparação do backup: criptografia AES-256-GCM, chave protegida pelo Windows DPAPI e pasta restrita. Recuperação conferida somente com dados de controle.
- A tentativa parou com `fetch failed` na leitura do legado, antes da confirmação do backup real e do dry-run. A causa de transporte específica não foi capturada; não há evidência para atribuí-la ao modelo financeiro ou ao Blobs.
- A primeira tentativa automática de reabilitação também encontrou erro de conexão. A recuperação emergencial subsequente foi confirmada: reabilitação HTTP 204, estado `current`, Home HTTP 200.
- Produção preservada em https://acstech.dev.br/, deploy `6b1ecb40cbccb3b4a68e3903`, commit `db4f1bed8b05d1aef2fef9f431b9d773448daacb`.
- Zero clientes migrados; nenhum documento financeiro adotado; nenhuma ativação, commit, push ou deploy. Nenhuma operação financeira ou notificação de teste. Nenhum registro legado excluído ou regravado.

## Pendência

O backup financeiro real **não foi concluído nem declarado íntegro**. A publicação e a migração não ocorreram. A candidata, o artefato e as evidências anteriores permanecem preservados. O roteiro aprovado em `MANUTENCAO01_FINALIZACAO.md` continua aplicável, mas uma próxima janela deve capturar a causa de transporte sanitizada e dispor de recuperação de acesso independente antes de suspender novamente o site.

**NO-GO nesta tentativa. Produção anterior recuperada. Execução encerrada aguardando orientação do proprietário; sem nova tentativa automática ou nova etapa de desenvolvimento.**
