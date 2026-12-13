# Gate 04.1 — Correção do ciclo de campanhas

## Causa confirmada

O diagnóstico foi restrito à criação, gravação, publicação e exibição das campanhas. Na instância local do proprietário, a campanha nova estava no rascunho persistido, ativada, com imagem e sem restrição de datas. A publicação ativa ainda continha os banners anteriores. A API pública refletia corretamente essa publicação, sem incluir o rascunho novo.

Portanto, salvar e publicar eram operações distintas e funcionais, mas o fluxo administrativo não tornava essa distinção clara: publicar exigia abrir outro módulo; todos os cards eram rotulados como rascunho; novas campanhas começavam desativadas; mensagens ainda diziam que a integração com a Home aconteceria no Gate 04. A confirmação de salvamento existia, mas ficava afastada do editor. Não foi identificada perda da campanha ou da imagem nesse caso, nem problema de fuso ou integração pública como causa do relato.

## Correções

- Cada campanha selecionada agora reúne **Visualizar prévia**, **Publicar agora**, **Agendar publicação**, **Desativar** e **Ver no site**, conforme o estado. A seleção do card mantém a edição; **Salvar rascunho** permanece explícito na barra da central.
- Estados distinguem **Rascunho, Publicada, Agendada, Desativada e Expirada**, comparando o rascunho com a versão efetivamente publicada. Uma edição não publicada informa que a versão anterior permanece com seu estado publicado. Os estados temporais são atualizados na interface a cada segundo.
- A ativação da campanha passa pelas ações explícitas de publicação/desativação; o checkbox redundante foi retirado apenas do editor de banners. O controle de produtos permanece inalterado.
- Sucesso é anunciado e recebe foco somente após a resposta da operação e o recarregamento confirmado dos dados. Falhas preservam as edições; carregamento bloqueia controles. Um bloqueio síncrono impede operações duplicadas, além dos botões desabilitados.
- Avisos antigos sobre integração futura foram corrigidos. Salvar explica que o rascunho ainda não aparece na Home.
- **Publicar agora** ativa imediatamente, remove o início agendado e preserva o término configurado. Término já passado é recusado. **Agendar publicação** exige início futuro; datas continuam convertidas explicitamente de Fortaleza (UTC−03:00) para ISO/UTC.
- A prévia permanece autenticada e mostra somente a campanha selecionada quando aberta pelo seu editor.
- **Ver no site** abre a Home em outra aba com o identificador da campanha, selecionando-a no carrossel entre os itens públicos elegíveis. O parâmetro não concede acesso a rascunhos ou mídias privadas.

## Persistência e publicação individual

Novo `POST /api/site-admin/campaign`, com JSON `{ bannerId, action }`, onde `action` é `publish`, `schedule` ou `deactivate`. Reutiliza autenticação, validação de origem e `If-Match` existentes. A ação usa o rascunho salvo; edições locais precisam ser salvas antes.

Apenas a campanha escolhida é incorporada à configuração pública atual. Produtos, downloads, seções e outros rascunhos não são publicados incidentalmente. Imagens continuam sujeitas à validação existente e tornam-se públicas somente enquanto referenciadas por conteúdo publicado e vigente.

Versões continuam imutáveis. A troca condicional única do controle publica a nova versão e atualiza o estado salvo da campanha; falha antes da troca preserva a publicação anterior. ETag impede gravação concorrente ou repetição com a revisão antiga. Histórico, rollback e publicação geral continuam disponíveis no módulo existente.

A Home mantém a atualização pública a cada 30 segundos e ao retornar à janela. Desativação, expiração, agendamento e ausência de campanhas continuam filtrados pela API e pela proteção temporal do consumidor público. O cache e a tolerância a falhas do Gate 04 foram preservados.

## Preservação

- Branch `feat/site-acs-evolucao-incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`; worktree `.incremental`. Demais worktrees preservadas.
- Snapshot anterior: `../.local-recovery/incremental-before-gate041.zip`, patch e status correspondentes. SHA-256: `3189B7960712CACFE5A3144B9F4A690E1601CC9F206560C020A572D25D7069B8`.
- Backup dos dados comerciais: `../.local-recovery/gate041-commercial-before.zip`. Comparação após reiniciar: os quatro arquivos de conteúdo/mídias locais permanecem idênticos ao backup. A campanha do proprietário não foi publicada nem alterada automaticamente.
- Quatorze arquivos de Home, identidade, produtos, downloads, estilos públicos, autenticação e operação financeira foram comparados byte a byte com o snapshot e permanecem idênticos. O ajuste público limita-se à seleção opcional do banner por identificador no controle já existente, sem redesenho.
- Referência anterior preservada em http://localhost:5181/. Build atual separado em `.gate04-dist`.

## Testes e resultados

- **75 testes em 15 arquivos, todos aprovados**: regressão do escritório, clientes, comprovantes, integrações simuladas, produtos/downloads, central administrativa e Home.
- Novo ciclo de interface integrado: criar → salvar rascunho → visualizar → publicar → conferir na Home → editar/salvar sem substituir a versão pública → republicar → desativar → retirada da Home.
- Testes de carregamento e duplicidade comprovam uma única gravação pendente e ausência de sucesso antecipado ou após erro de persistência.
- Testes de agendamento comprovam conversão Fortaleza/UTC, estado agendado e antecipação por Publicar agora. Infraestrutura cobre expiração, ordenação, acesso indevido, imagens inválidas e proteção de mídias privadas.
- Testes do novo endpoint cobrem publicação individual sem vazamento de outros rascunhos/produtos, mídia privada/pública, edição, desativação, ETag antigo, origem indevida, sessão ausente, período inválido e falha no ponteiro preservando a última versão.
- `npm run homologacao:check -- --gate04`: nove cenários financeiros e fluxo comercial integrado aprovados, incluindo o endpoint roteado de campanhas, persistência local, prévia, agenda, edição, falha e desativação. Registros financeiros fictícios idênticos antes/depois.
- `npm run lint`: aprovado sem erros ou avisos. `npm run build:gate04` e TypeScript estrito das APIs: aprovados.
- Smoke HTTP em 5182: rotas/build, API privada, publicação pública, ETag/304, mídias, nova rota de campanha e proteção de origem aprovados. Referência 5181 preservada.
- Auditoria: **zero chamadas reais de rede**, pagamentos InfinitePay simulados, notificações externas bloqueadas. Nenhuma credencial ou integração de produção modificada.

## Arquivos desta correção

Criado: `src/components/site-management/CampaignActions.tsx`.

Alterados: `src/pages/AdminSite.tsx`, seu teste, `BannerEditor.tsx`, `ScheduleFields.tsx`, `ContentPreview.tsx`, `siteEditorHelpers.ts`, `src/data/siteAdminApi.ts`, `src/styles/site-management.css`, `CommercialBanner.tsx`, `usePublicCarousel.ts`, `netlify/functions/_shared/site-content-service.ts`, `netlify/functions/site-admin.ts`, `tests/site-content.test.ts`, `scripts/commercial-checks.mjs` e `scripts/gate04-smoke.mjs`. Este relatório documenta a entrega. Nenhuma dependência adicionada.

## Nova homologação

1. Abrir **http://localhost:5182/admin/site** e atualizar a página para carregar o novo build. PIN fictício **654321**.
2. Em **Banners e campanhas**, selecionar a campanha já criada. Ela foi preservada em rascunho.
3. Editar, clicar **Salvar rascunho** e conferir a confirmação. Abrir **Visualizar prévia**.
4. Clicar **Publicar agora**. Aguardar **Campanha publicada com sucesso** e usar **Ver no site**. Uma Home já aberta atualiza em até 30 segundos ou ao receber foco.
5. Editar novamente, salvar e confirmar que a versão anterior continua pública até republicar. Testar **Desativar** e conferir a retirada do portal.
6. Para agendar, definir início futuro no campo de Fortaleza, salvar e clicar **Agendar publicação**. A campanha não aparecerá antes desse início.

Home: **http://localhost:5182/**. Ambiente permanece exclusivamente local, fictício e isolado. Reinício: `npm run homologacao:gate04` em `.incremental`.

**Atualização em 12/12/2026: Gate 04.1 homologado pelo proprietário, sem ressalvas, 8/8 verificações aprovadas. Gate 04 integralmente encerrado e Gate 05 autorizado.** Aprovação abrange criação/edição, confirmação de salvamento, publicação, presença na Home, imagem/textos, carrossel/transições, links/botões e edição/desativação refletidas no portal. A conferência manual foi realizada pelo proprietário; não foi substituída por automação. Sem commit, push, merge ou deploy. Etapas posteriores ao Gate 05 continuam sem autorização.
