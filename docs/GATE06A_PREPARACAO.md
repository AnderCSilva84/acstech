# Gate 06-A — Preparação para publicação segura

> Atualização: o proprietário autorizou o saneamento mínimo Gate 06-A.1. Contexto dos stores e domínio nos metadados foram corrigidos e validados, sem mudanças externas. Artefato e situação atuais em `GATE06A1_SANEAMENTO.md`; o pacote/hash Gate 06-A abaixo permanece como registro histórico preservado. Gate 06-B continua não autorizado.

Data: 12/12/2026, Fortaleza. **Preparação local executada; publicação não liberada.** Gates 05 e 05.1 integralmente homologados: administração 5/5, consolidado 18/18, conforme `HOMOLOGACAO_DEFINITIVA_GATE05.md`.

Nenhuma implementação ou correção foi feita na candidata. Não houve commit, push, merge, preview, deploy, alteração de configuração externa, escrita em stores, exportação/restauração financeira, notificação ou contratação. Os 90 testes não foram repetidos. A atividade de liberação foi interrompida diante do bloqueio de runtime descrito abaixo; inspeção, identificação do pacote e documentação foram concluídas.

## Preservação e integridade

- Branch `feat/site-acs-evolucao-incremental`, worktree `.incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`. A candidata inclui alterações aprovadas **ainda não commitadas**; HEAD sozinho não identifica a release.
- Worktree principal `feat/site-acs-downloads` e candidatas anteriores preservadas.
- Snapshot `gate051-aprovado-encerramento.zip`: SHA-256 `F7A9F5757BC95F4DE548C1EAE051EB9FA735E90D843DD06E4CE0D88031C0899E`.
- Backup comercial local `gate051-aprovado-commercial.zip`: SHA-256 `25ADE2D7B3D8BAB0538D8831ED2E401ECBD31ED3DB8CCB454F532820351AEBB2`.
- **164/164 arquivos conferidos, sem divergência**, antes das atualizações documentais desta etapa. `gate06a-integrity.json` registra a conferência. Os ZIPs/manifestações anteriores não foram modificados.
- Candidata local: http://localhost:5182/admin. Não se reiniciou o servidor nem se modificaram dados fictícios nesta rodada.

Evidências e artefatos estão em `C:/Users/ander/projetos/acsite/.local-recovery/`, fora das pastas servidas/publicadas.

## Netlify — inspeção exclusivamente de leitura

Consultas pelo plugin Netlify e complemento pela CLI instalada, usando apenas operações GET de site, deploy, conta, variáveis e manifesto de arquivos. Nenhum handler financeiro da aplicação foi invocado. A primeira tentativa de CLI foi impedida por falha da revisão automática por limite de uso; após o pedido de continuidade, a mesma leitura foi aprovada e executada. Não houve bypass da revisão nem cobrança/upgrade para contornar a falha.

| Item | Resultado observado |
| --- | --- |
| Projeto | `acstech`, site ID `1be0cce5-f9c7-455b-adf7-54fc5691c23e` |
| Domínio oficial configurado | `https://acstech.dev.br`, sem aliases no retorno consultado |
| Conta/equipe | `84andersoncsilva`, ID `698fa9af4cfd88eadc76a189`; usuário conectado com papel **Owner** |
| Deploy ativo e alvo válido anterior | `6ada72832deef048d5d78113`, estado `ready`, contexto `production` |
| Commit ativo | `b30e53e1c2750b0c53cd8716ae637d6075a4b032`, branch `main` |
| Build correspondente | `6ada72832deef048d5d78111`, framework Vite; deploy publicado em 22/10/2026 |
| Repositório | `https://github.com/AnderCSilva84/acstech`, GitHub, produção `main`, base vazia |
| Configuração de build | `npm run build`, publicação `dist`, Functions `netlify/functions`; coincide com `netlify.toml` local |
| Build image | `noble`; versão exata do Node de build não informada no retorno consultado |
| Functions em produção | 12; Node `nodejs24.x`, API v2, região `us-east-2`; nenhuma das três APIs novas de conteúdo está nesse deploy |
| Agendamento existente | `email-reminders`, cron `0 * * * *` |
| Artefato ativo | Manifesto de 29 arquivos estáticos; `/index.html` SHA informado pelo Netlify `a3d035736e9afd33460fcc02eb260572ce1bb2d5`. Digests das Functions registrados separadamente. O provedor indica source ZIP disponível, que não foi baixado. |

Links de referência: [deploy ativo](https://app.netlify.com/projects/acstech/deploys/6ada72832deef048d5d78113), [permalink](https://6ada72832deef048d5d78113--acstech.netlify.app), [commit](https://github.com/AnderCSilva84/acstech/commit/b30e53e1c2750b0c53cd8716ae637d6075a4b032).

Arquivos locais de evidência: `gate06a-netlify-evidence.json`, `gate06a-getSite-redacted.json`, `gate06a-getAccount-redacted.json`, `gate06a-billing-redacted.json`, `gate06a-active-files.json`. Apenas metadados selecionados; sem valores secretos.

## Variáveis, integrações e custos

Foram encontradas 15 variáveis de site e nenhuma compartilhada pela equipe no retorno consultado. A tabela mostra contextos e presença, sem seus valores:

| Chaves | Contextos configurados |
| --- | --- |
| `PORTAL_SESSION_SECRET`, `ADMIN_API_SECRET`, `ADMIN_LOGIN_PIN` | `all` |
| `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` | `all` |
| `RESEND_WEBHOOK_SECRET` | Valor presente em produção; demais contextos listados sem valor |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET` | `all` |
| `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_ID` | `production` |
| `VITE_WHATSAPP_NUMBER` | `production` |
| `EMAIL_NOTIFICATIONS_ENABLED` | `dev`, `branch-deploy`, `deploy-preview`, `production` |
| `PAYMENT_REMINDERS_ENABLED` | `production` |

Escopos incluem Functions; a maioria também inclui Builds, Runtime e Post processing. A API marca várias credenciais sensíveis como `is_secret=false`; isso é uma configuração a revisar, **não evidência de vazamento**. Existem credenciais `all`, portanto preview não deve ser presumido isolado. Nenhum segredo foi alterado ou divulgado.

Integrações InfinitePay, e-mail e notificações permanecem como no código existente. O agendamento horário consulta dados e pode enviar lembretes quando suas condições estão habilitadas; não foi acionado nem desabilitado. O store financeiro existente usa nome site-wide `acs-client-portal`: qualquer validação futura de ambiente deve impedir uso acidental desse store com fixtures.

Plano consultado: **Personal / `credit-personal`**, 1000 créditos de plano; `auto_topup_enabled=true`. Nenhuma quota excedida foi sinalizada. Capabilities informam um build concorrente incluído, suporte a secrets e ausência de granularidade de escopos por plano. O contador `capabilities.credits.used=0` não foi interpretado como saldo/fatura detalhada garantida. Período de uso informado pelo provedor: 30/11 a 30/12/2026, com timestamps no fuso do provedor. Não se pode prometer publicação sem custo: deploy, uso futuro e recarga automática dependem de orçamento aprovado. Nenhum recurso cobrável foi provisionado nesta etapa e nenhuma recarga foi solicitada; não se alterou o plano.

## Bloqueio principal — seleção dos stores no runtime

`commercialStoreNames()` depende de `Netlify.env.get('CONTEXT')` e `DEPLOY_ID`. Somente `CONTEXT === 'production'` seleciona os nomes estáveis `acs-site-content` e `acs-site-media`. Fora disso, usa um hash do contexto/deploy.

Essas duas chaves não constam das variáveis configuradas inspecionadas. A [documentação oficial de Functions](https://docs.netlify.com/build/functions/environment-variables/) garante somente `URL`, `SITE_NAME` e `SITE_ID` entre as variáveis automáticas de runtime; `CONTEXT` é documentada entre as [variáveis de build](https://docs.netlify.com/build/configure-builds/environment-variables/). Não se deve assumir que ficará disponível na função nova.

Sem ambas as chaves, o seletor cai em `['local','local']`, resultando em **`acs-site-content-32e170e496c6` / `acs-site-media-32e170e496c6`**, em vez dos nomes de produção previstos. Como [stores site-wide são compartilhados entre deploys](https://docs.netlify.com/build/data-and-storage/netlify-blobs/), o fallback também compromete a separação esperada dos contextos.

**Liberação bloqueada.** Não houve deploy para experimentar essa condição. É necessária decisão/autorização pontual para tornar o seletor compatível com metadados suportados de runtime ou configuração própria explícita, com falha fechada e namespace persistente. Não se propõe definir variáveis reservadas às cegas, migrar dados ou alterar a candidata sem autorização. Existência e conteúdo dos stores externos não foram lidos/exportados nesta etapa.

## Outras decisões anteriores à publicação

1. **Domínio canônico:** `index.html`, `robots.txt` e `sitemap.xml` apontam para `acstecnologia.com.br`; o site oficial inspecionado é `acstech.dev.br`. É condição herdada do código, não correção realizada agora. O proprietário deve decidir o domínio e autorizar eventual ajuste de metadados, com novo hash.
2. **Configuração pública de WhatsApp:** o frontend homologado foi preservado byte a byte, sem rebuild. Não se injetou agora a variável de produção `VITE_WHATSAPP_NUMBER`. Confirmar se será mantido o comportamento aprovado de fallback ou se haverá build com configuração pública oficial, gerando outro artefato identificado.
3. **Orçamento e estratégia de release:** aprovar consumo de créditos/recarga e escolher Git CD ou publicação manual. Nenhuma dessas operações está autorizada nesta fase.
4. **Conteúdo inicial:** aprovação visual de fixtures não autoriza sua promoção a produção. Conteúdo comercial real precisa de aceite próprio.

## Artefato candidato preparado

Pacote local **`gate06a-candidate.zip`**, contendo frontend copiado do build aprovado e 15 Functions empacotadas localmente, sem executar handlers ou usar credenciais de build remoto. Alvo Node 24/API v2; o empacotamento local não substitui validação do runtime Netlify. São 31 arquivos estáticos, 15 ZIPs de Functions e seus manifestos. A configuração congelada fica ao lado, em `gate06a-netlify.toml`.

| Identificação | SHA-256 |
| --- | --- |
| `gate06a-candidate.zip` | `EB252BD6030EE0DB107F29A5AE69E0BB7C397253566129107F1AC902C085421B` |
| `candidate-manifest.json` | `98332531B3F49CE7F80C4DD1BEA0BF09B63614E306791E45014A6B02D6E6CE51` |
| `gate06a-netlify.toml` | `15EE29A8948D44E55AE1ADDC3D316B811A847D780965B068EA53EAD69508D8A2` |

`gate06a-release-manifest.json` relaciona artefato, configuração e snapshot. Status: **`PREPARED_NOT_RELEASEABLE`**. Correção de bloqueios ou mudança de ambiente público exige novo artefato/manifesto e aceite; não editar silenciosamente o pacote congelado. Manifestos de Functions contêm caminhos locais: não presumir portabilidade para outra máquina sem revalidar o empacotamento.

Inspeção negativa: 90 entradas de ZIP e 120 entradas textuais verificadas, sem caminhos `.env`, fixtures ou simuladores locais indevidos. Comparação em memória com os valores configurados de oito credenciais não encontrou correspondência nos arquivos inspecionados. Nenhum valor secreto foi salvo. Evidências: `gate06a-security.json` e `gate06a-secret-comparison.json`. Essa verificação não envolve exportar dados financeiros.

## Conteúdo comercial ainda necessário

| Item | Fornecimento/aceite necessário |
| --- | --- |
| Campanhas | Textos e artes oficiais desktop/mobile, destinos, CTA, ordem, duração, ativação e datas em Fortaleza. Não promover campanhas com rótulos de demonstração. |
| Produtos/destaques | Nome/descrição finais, logomarca individual autorizada, promoção opcional, plataformas, vínculo ao projeto e ordem. Ícone neutro permanece quando não houver marca oficial. |
| Windows | Arquivos oficiais ou URL definitiva, versão real, origem e SHA-256 do binário final. Nenhum instalador foi fornecido como release nesta missão. |
| Android/APK | Mesmos requisitos, além de confirmação do responsável pela distribuição. Nenhum APK oficial foi inventado. |
| Google Play | URLs oficiais das fichas dos apps; não há URLs aprovadas no catálogo local para publicar. |
| Web | Links previamente confirmados: `https://pdvacs.acstech.dev.br/`, `https://ponto.acstech.dev.br/`, `https://nobolso.acstech.dev.br/`. Ratificar associação/textos na configuração oficial; não se fizeram chamadas a esses sistemas nesta etapa. |
| Seções e contatos | Visibilidade/ordem e configuração inicial do CMS; decisão de domínio/WhatsApp. Preservar seções obrigatórias e estados claros de indisponibilidade. |

MRR, contratos ativos e recebimentos sem data continuam com as mesmas limitações; publicação não autoriza migração ou preenchimento artificial de histórico.

## Backup comercial — procedimento preparado, não executado externamente

1. Com autorização específica e janela de escrita comercial coordenada, confirmar site/contexto e os nomes efetivos dos stores. Permitir somente os namespaces comerciais aprovados. **Excluir integralmente `acs-client-portal`, clientes, cobranças, pagamentos e notificações.** O catálogo legado compartilhado não autoriza backup de seu store inteiro.
2. Ler `control` com consistência forte, metadados e ETag. Ausência é registrada como ausência: não inicializar ou criar objetos para realizar backup.
3. A partir de `control`, copiar em leitura os `releases/{id}` retidos/ativos e as mídias/metadados referenciados por rascunho/histórico. Guardar bytes e metadados originais, sem normalizar JSON de modo que altere checksums.
4. Verificar hashes e referências; reler o ETag do controle. Se mudou, marcar cópia como inconsistente e coordenar nova leitura; não alterar produção para forçar consistência.
5. Gerar manifesto com site, deploy, stores, ETags, horários, hashes, tamanhos e relações. Guardar fora de qualquer diretório público, com acesso restrito. Não incluir cookies, tokens ou valores de ambiente. Registrar também eventual inexistência de stores.
6. Só após validar o backup, autorizar escritas comerciais da release. A ausência das novas APIs no deploy ativo exige procedimento via SDK/operador autorizado; não executar um endpoint de publicação para “testar backup”.

## Publicação — sequência exata proposta para o Gate 06-B

**Não executar com o pacote atual bloqueado.**

1. Obter autorização específica para as correções apontadas, orçamento, backup comercial e estratégia de release; confirmar novamente deploy ativo/commit antes da janela. Não presumir que a autorização de Gate 06-A cobre qualquer desses atos.
2. Resolver somente os itens autorizados em cópia isolada, preservando a candidata homologada. Executar checks dirigidos às diferenças, gerar novo manifesto de fontes/configuração/estáticos/Functions e colher aceite desse artefato.
3. Executar o backup comercial acima, se expressamente autorizado. Definir o conteúdo oficial inicial e separar publicação de conteúdo do deploy de código. Nunca copiar fixtures ou exportar financeiro.
4. **Via recomendada: Git CD**, coerente com a configuração atual. Após autorização para commit/push/merge/deploy, preparar uma release revisável a partir das fontes aprovadas, preferencialmente um commit de release identificável; revisar somente as alterações esperadas e lockfile. Registrar SHA final. O merge/push autorizado para `main` disparará o build `npm run build` e publicação de `dist`/Functions. Confirmar que o deploy `ready` corresponde exatamente ao SHA aprovado e ao contexto production.
5. Se o proprietário escolher **CLI manual**, isso requer autorização própria. A CLI instalada constrói por padrão: para pacote já preparado, o comando é `netlify deploy --prod --no-build --site 1be0cce5-f9c7-455b-adf7-54fc5691c23e --dir <PASTA_STATIC_DO_ARTEFATO_LIBERADO> --functions <PASTA_FUNCTIONS_DO_ARTEFATO_LIBERADO> --json`, executado em diretório cuja configuração confira com o hash congelado. Não fornecer o ZIP como se fosse apenas um `dist`, não usar `--context` com `--no-build` e não reaproveitar manifestos/caminhos inválidos. Os caminhos finais só podem ser preenchidos depois de liberar novo artefato. **Um push futuro em `main` pode substituir uma publicação manual**, pois Git CD continua conectado; decidir essa governança antes da operação, sem alterar locks/configurações automaticamente.
6. Conferir domínio/TLS, assets, rotas e acesso anônimo recusado. Conferências autenticadas reais somente de leitura e explicitamente autorizadas. Não criar checkout real, enviar mensagens, cadastrar cliente real ou registrar baixa como teste. Conferir os stores e as mídias oficiais aprovadas sem semear dados.
7. Publicar configuração comercial somente se autorizada, registrar sua versão/ETag e conferir elegibilidade/cache. Observar erros durante a janela acordada e obter aceite final. Se falhar o build antes de publicar, o deploy anterior continua ativo: não executar rollback desnecessário.

## Rollback — código, conteúdo e financeiro separados

**Destino efetivo atual do código:** deploy `6ada72832deef048d5d78113`, commit `b30e53e1c2750b0c53cd8716ae637d6075a4b032`, com seus 12 handlers e 29 arquivos estáticos. Reconfirmar esse alvo antes de qualquer release; não assumir `main` como referência imutável.

Procedimento de recuperação proposto: **fix-forward para o código válido anterior**, por novo release controlado, sem operações de restore/publish de deploy antigo pelo agente.

1. Antes da publicação, registrar o commit único efetivamente liberado, artefatos, configuração e deploy alvo. Confirmar autorização de recuperação e orçamento; o pacote atual não contém uma cópia binária completa do deploy antigo, apenas sua identificação e manifesto de arquivos.
2. Em falha crítica já publicada, interromper as operações afetadas. Criar uma alteração de recuperação revisável que reverta o commit de release registrado e reproduza o código válido anterior. Se houver vários commits/mudanças concorrentes, não executar revert genérico: revisar o conjunto exato. Não usar reset/clean nem descartar worktrees.
3. Após autorização de commit/push/merge/deploy de recuperação, publicar o novo release via Git CD, conferir SHA e estado `ready`, rotas e autenticação. Não usar “Retry” da branch como substituto de restaurar o commit conhecido: HEAD pode ter avançado. Não prometer tempo de recuperação sem ensaio isolado autorizado.
4. **Conteúdo comercial:** se o defeito for só de conteúdo, usar o módulo/API autenticada `POST /api/site-admin/rollback`, com ETag atual e `{ "releaseId": "<UUID válido e retido>" }`. Validar referências e hashes antes. O alvo específico depende do backup ainda não executado; não inventar UUID. Há retenção de 20 entradas. Rascunho e mídias históricas são preservados; não restaurar controle antigo sobre gravações concorrentes.
5. Se forem necessários código e conteúdo, ordenar a recuperação para usar a API comercial antes de retornar a código que não a contenha. A baseline ativa anterior não tem as três novas APIs; preservar os stores sem exigir que a Home antiga os leia. Se não existir alvo íntegro, parar e apresentar recuperação específica em vez de improvisar migração.
6. **Financeiro:** não exportar, sobrescrever nem restaurar snapshots de clientes, cobranças ou pagamentos. Rollback de código/conteúdo não desfaz transações externas. Nenhuma dessas transações está incluída nos testes ou nesta preparação.
7. Conferir estado final em leitura, registrar deploy/versão efetivos e considerar o cache público: revalidação em 30 s/foco e tolerância de marketing de até cinco minutos em falha. Investigar a causa antes de nova publicação.

## Resultado e autorizações pendentes

Preparação identificada e evidenciada; candidato **preservado**, sem novas funcionalidades ou mudanças externas. Bloqueios/decisões: runtime dos stores, domínio canônico, configuração pública do frontend, conteúdo oficial e orçamento com recarga ativa. A inspeção não autoriza hardening de variáveis, alteração de plano ou disparo de jobs.

Dependem do proprietário: correção pontual de compatibilidade e metadados, aceite do novo hash, fornecimento/aceite comercial, backup externo comercial, estratégia de release e orçamento, mutações Git, deploy, primeira publicação de conteúdo e eventual recuperação. **Gate 06-B não iniciado; aguardar autorização expressa.**
