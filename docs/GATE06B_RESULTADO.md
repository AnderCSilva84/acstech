# Gate 06-B — Resultado da tentativa e recuperação emergencial

> Atualização: o proprietário autorizou expressamente **uma publicação corretiva adicional — Gate 06-B.1**, com referência de 15 créditos e preservação das restrições. O resultado da primeira tentativa abaixo é histórico. Planejamento autorizado em `GATE06B1_PUBLICACAO_CORRETIVA.md`; não há autorização para uma terceira tentativa automática.

**Situação: interrompido por falha crítica no gerenciamento comercial; rollback de código executado e confirmado. Publicação final e homologação Gate 06-C ainda pendentes.**

O proprietário autorizou uma publicação de produção e rollback emergencial de código para o deploy anterior confirmado. Foi gerado um único build/deploy novo pelo Git CD oficial. Não foi criado preview nem disparado deploy manual paralelo.

## Identificadores e horários

| Item | Registro |
| --- | --- |
| Commit enviado à `main` | `8a3b6d1e2d2f6d436eefc7d9210d18eb66be08d7` |
| Novo deploy da tentativa | `6b1dfda49972ded81f89e4c7`, contexto production, estado técnico ready |
| Build | `6b1dfda49972ded81f89e4c5`, duração reportada 23 s |
| Publicação da tentativa | **12/12/2026, 23:06:52, Fortaleza** (`2026-12-13T02:06:52.953Z`) |
| URL oficial | https://acstech.dev.br/ |
| Rollback autorizado executado | **12/12/2026, 23:09:41, Fortaleza** (`2026-12-13T02:09:41.844Z`) |
| Deploy ativo após rollback | **`6ada72832deef048d5d78113`** |
| Commit ativo após rollback | **`b30e53e1c2750b0c53cd8716ae637d6075a4b032`** |

O rollback foi feito pelo mecanismo oficial de restauração do deploy, conforme autorização expressa do proprietário para retornar ao deploy anterior. Não foi executado novo build de recuperação, revert/push adicional ou restauração de dados. A produção voltou à versão anterior; a `main` remota continua no commit da tentativa. **Não fazer novos pushes/merges enquanto a correção não estiver incorporada e aprovada**, pois o Git CD pode republicar a revisão com o defeito. Não foram alterados locks ou configurações externas para contornar essa condição.

## Validação antes do envio

- Snapshot de 164 arquivos e manifestos anteriores preservados. Comparação do Gate 06-A.1: 127 arquivos de fontes sem divergências antes do delta comercial.
- Git CD confirmado na `main`, sem workflows GitHub Actions e sem necessidade de PR/preview. Referências `main` e deploy ativo foram reconfirmadas imediatamente antes do único push fast-forward.
- 55 testes direcionados do delta e da preservação administrativa/comercial aprovados; outros sete testes dirigidos de cache, catálogo e Radar aprovados. Lint, tipos e build finais aprovados após corrigir o JSX detectado na preparação local.
- Inspeção de 120 entradas textuais/90 entradas de ZIP: nenhum segredo configurado das oito chaves comparadas em memória, fixture ou simulador indevido no artefato. Nenhum valor secreto foi gravado no relatório ou nos artefatos.
- Google Play de Tá no Ponto validada em acesso público HTTP 200, pacote `br.dev.acstech.ap1303` e título “Tá no Ponto – Apps no Google Play”.
- Backup comercial executado: quatro namespaces de conteúdo/mídia estavam vazios. Preservados o catálogo já público de oito projetos e suas 27 mídias. Nenhum cliente, cobrança, pagamento ou registro financeiro foi listado/exportado.

## Verificações após o deploy e causa real

O novo deploy ficou ready com **15 Functions, Node `nodejs24.x`, região us-east-2**, redirects/headers processados e secret scan sem correspondências. O contexto de produção das APIs comerciais funcionou: GET público/administrativo retornou HTTP 200 com configuração vazia, sem erro do seletor de stores.

Na primeira tentativa autorizada de salvar a configuração comercial oficial, a API respondeu **HTTP 428**. O fluxo foi interrompido antes de publicar conteúdo ou alterar o catálogo de projetos.

Diagnóstico por leituras comparativas:

- Com compressão padrão/Brotli: o CDN retorna **`ETag: W/"empty"`**.
- Com `Accept-Encoding: identity`: retorna **`ETag: "empty"`**.
- O fluxo administrativo usa o validador forte do controle no `If-Match`. O ETag HTTP transformado pelo CDN não é um transporte confiável dessa revisão forte. A gravação foi recusada pela proteção existente; ela não foi desativada ou enfraquecida para publicar.

Isso impede a gravação/publicação de campanhas pelo navegador, um fluxo obrigatório já homologado localmente. Por esse motivo foi aplicada a autorização de rollback emergencial, preservando o estado anterior operacional. Não se declarou sucesso da publicação nem se ignorou o erro por ter o deploy ficado ready.

## Dados e conteúdo

Nenhuma configuração comercial nova foi persistida: nova leitura via SDK confirmou ausência do objeto `control` nos nomes de produção e no fallback antigo. O PUT recusado não escreveu rascunho, mídia ou versão. O script parou antes do PUT de projetos; ARTRAN e todos os registros existentes continuam preservados. Não houve cobrança, baixa, notificação, migração ou restauração financeira.

As definições comerciais aprovadas continuam preparadas localmente em `gate06b-approved-content.json` e `gate06b-approved-projects.json`, no diretório `.local-recovery` principal. Incluem Tá no Ponto/Play/PWA, PDV, ACS Commerce com contato, No Bolso e Radar mínimo, sem campanhas fictícias ou binários inventados. **Não estão declaradas como publicadas.** Após o rollback a apresentação pública voltou ao comportamento da baseline; a exclusão pública de ARTRAN/fé.menina da nova entrega aguarda a publicação corrigida.

## Correção local concreta

Preparada após a recuperação, sem commit/push/deploy adicional:

1. API comercial mantém o ETag HTTP e transporta também sua revisão original forte em **`X-Site-ETag`**, derivado exclusivamente do controle do servidor.
2. Cliente administrativo prioriza `X-Site-ETag` e mantém fallback para o cabeçalho anterior. `If-Match` continua forte, validado no servidor e pelo Blobs; não se aceita gravação sem revisão nem se converte um ETag fraco arbitrário em revisão forte.
3. Dois testes do cliente simulam ETag enfraquecido pelo CDN; teste de servidor verifica o transporte da revisão em load/save/publish.

**30 testes direcionados aprovados**, lint, tipos e build corretivo aprovados. Pacote local em `.local-recovery/gate06b-corrective-build/`, com `corrective-manifest.json` e SHA-256 ao lado. Não executado segundo deploy. A validação real com compressão no Netlify permanece parte da próxima tentativa, se autorizada.

Arquivos da correção: `netlify/functions/_shared/site-content-service.ts`, `src/data/siteAdminApi.ts`, `src/data/siteAdminApi.test.ts`, `tests/site-content.test.ts`. Este relatório é documental; artefatos anteriores não foram substituídos.

## Créditos identificáveis

Foi criado **um novo deploy de produção**, identificado acima. Usando exclusivamente o custo de referência fornecido pelo proprietário, isso representa **15 créditos**; sobre 980,8, o saldo aritmético seria **965,8 antes de outros consumos**. Esse valor não é apresentado como saldo auditado: as APIs consultadas não expuseram o extrato detalhado de faturamento nem confirmação de eventual contabilização da restauração. O rollback selecionou o artefato anterior sem novo build. Nenhuma configuração de cobrança, recarga ou plano foi alterada.

## Próxima autorização e Gate 06-C

É necessária **autorização para uma publicação corretiva adicional**, incluindo o push/commit da correção concreta e o consumo correspondente. A autorização original de uma publicação foi respeitada; o retorno emergencial foi realizado sob sua cláusula própria. Não criar preview ou novas funcionalidades.

Quando autorizada: reconfirmar o deploy anterior ativo, incorporar a correção, publicar uma única revisão pelo Git CD, validar o cabeçalho de revisão sob Brotli e executar a carga comercial oficial com comparação ao backup. Conferir rotas/privacidade em leitura, sem transação financeira real. Não alterar dados de clientes ou credenciais.

Roteiro do proprietário para **Gate 06-C**, somente depois de uma publicação corrigida confirmada: conferir portal/temas/mobile, produtos/Play, contato ACS Commerce e indisponibilidade de Windows/APKs; verificar ausência pública de ARTRAN/fé.menina e sua preservação interna; entrar com a autenticação real existente em `/admin`; testar criação, salvamento, prévia, publicação e desativação de campanha própria; conferir portfólio e fichas em leitura. Não usar credenciais fictícias da homologação na produção. MRR, contratos e recebimentos sem data mantêm suas limitações conhecidas.

**Nenhuma homologação definitiva declarada. Gate 06-B permanece bloqueado até autorização da tentativa corretiva.**
