# Gate 04 — Home integrada ao conteúdo comercial

## Situação

**Gate 04 integralmente homologado pelo proprietário em 12/12/2026, sem ressalvas**, após a correção Gate 04.1: 8/8 verificações aprovadas, encerrando os cinco itens anteriormente reprovados e preservando os 13 já aprovados. O conjunto original fica homologado por completo. Gate 05 autorizado exclusivamente para homologação integral local. Nenhuma autorização de publicação foi concedida. Os resultados abaixo registram a implementação histórica desta etapa.

Branch `feat/site-acs-evolucao-incremental`, worktree `.incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`. Alterações anteriores não commitadas e demais worktrees preservadas.

## Recuperação e isolamento

- Snapshot integral de fontes antes do Gate 04: `../.local-recovery/incremental-before-gate04.zip`, acompanhado de patch e status. SHA-256: `CBE9D06BEDEA79C85A9A012D56EB722FA3954D5F5715A00B602D5FAA1296C7B1`.
- Dados comerciais anteriores preservados adicionalmente em `../.local-recovery/gate04-commercial-before-demo.zip`.
- O simulador `--gate04` usa namespace comercial separado (`DEPLOY_ID=local-homolog-gate04`). Não sobrescreve o conteúdo manual do Gate 03. A carga de demonstração recusa substituir rascunho ou histórico já existentes.
- Referência anterior continua em http://localhost:5181/; build Gate 04 separado em `.gate04-dist`.
- Comparação de hashes: 34 arquivos administrativos e de backend idênticos ao snapshot anterior, incluindo componentes da central administrativa. O único ajuste da API é na resposta pública de conteúdo: metadados mínimos das imagens elegíveis e horário do servidor. Autenticação e operações financeiras não foram alteradas.

## Implementação

- Banner entre cabeçalho e apresentação: modelos estruturado e arte completa, mídia desktop/mobile, duração individual, transições, controles, pausa, agenda e ativação. Apenas a campanha atual carrega sua mídia; dimensões reservadas limitam saltos de layout.
- GIF usa pôster estático ou superfície neutra durante pausa e movimento reduzido. Não foram habilitados vídeos ou novos formatos de upload.
- Produtos em destaque e Central de downloads consomem o mesmo catálogo publicado. Logomarcas individuais ou ícones neutros; nenhuma marca ACS Informática substitui a identidade de produtos.
- Categorias Windows, Android/APK, Google Play e Web preservadas. Binários exigem versão, SHA-256 e origem oficial. Sem arquivos ou metadados inventados.
- Seções aplicam ordem/visibilidade do CMS; apresentação e contato permanecem obrigatórios. Mantidos navegação, identidade, temas, portfólio e cases existentes; soluções reutilizam o catálogo da página original.
- API pública fornece somente conteúdo elegível e metadados `contentType`, `width`, `height` das mídias referenciadas. Não fornece rascunhos, credenciais ou metadados administrativos.
- Consulta pública a cada 30 segundos e ao retornar à janela, com ETag e timeout. Cache de sessão contém somente DTO público validado. Em falha temporária, campanhas/produtos têm tolerância máxima de cinco minutos desde a última validação; depois são retirados. Expiração é aplicada também sem rede, considerando horário do servidor. Seções e navegação continuam utilizáveis. Uma despublicação remota durante indisponibilidade só pode ser percebida no retorno da API ou pelo término dessa tolerância.

## Arquivos desta etapa

Criados: `CommercialBanner.tsx`, `PublicMedia.tsx`, `usePublicCarousel.ts`, `publicSiteContent.ts`, `solutionItems.ts`, `PublicHome.test.tsx`, `public-home.css`, `gate04-demo.mjs`, `gate04-smoke.mjs` e este relatório.

Adaptados: `Home.tsx`, `Solutions.tsx`, `PromotionCarousel.tsx`, `SoftwareCenter.tsx`, `IncrementalFeatures.test.tsx`, `tests/site-content.test.ts`, resposta pública em `site-content-service.ts`, seleção isolada em `homologacao.mjs`, scripts do `package.json` e `.gitignore`. Os caminhos completos seguem a organização existente em `src/components`, `src/pages`, `src/data`, `src/styles`, `scripts` e `netlify/functions/_shared`.

## Validação

- Regressão completa: **70 testes em 15 arquivos, todos aprovados**, incluindo 12 testes administrativos, 21 de infraestrutura comercial e nove da Home pública.
- Lint, build Gate 04 e TypeScript estrito das três APIs comerciais: aprovados.
- `npm run homologacao:check -- --gate04`: nove cenários financeiros e fluxo comercial integrado aprovados. Registros financeiros fictícios idênticos antes/depois das operações comerciais.
- `node scripts/gate04-smoke.mjs`: Home/build atual, referência 5181, rotas e chunk administrativo, acesso anônimo recusado, mídias privadas indisponíveis, imagens públicas e ETag/304 aprovados.
- Auditoria do simulador: `realNetworkCalls=0`; checkout e verificação InfinitePay simulados. Saída externa bloqueada. Nenhum envio real de notificação ou cobrança.
- Cobertura dirigida: conteúdo vazio, ordem/visibilidade, pausa/duração, movimento reduzido, arte mobile, expiração em falha, recuperação e despublicação, resposta administrativa indevida e URLs inseguras.

## Homologação manual

1. Abrir **http://localhost:5182/**. Há três banners e três produtos claramente identificados como demonstração fictícia, somente nesse simulador. As artes geométricas são ilustrativas, não identidades oficiais dos produtos. Links Web reutilizam endereços já confirmados; navegação externa fica bloqueada pelo ambiente seguro.
2. Conferir desktop e celular, temas claro/escuro, banner estruturado/arte/GIF, pausa, controles, soluções, portfólio/cases, filtros e seções.
3. Gerenciamento: **http://localhost:5182/admin/site**, PIN fictício **654321**. Testar rascunho, prévia, publicação, despublicação e rollback. A atualização pública ocorre em até 30 segundos ou ao retornar à janela.
4. Área do cliente: usar o acesso existente no menu. Clientes fictícios `85900000001` / senha `1234` e `85900000002` / senha `5678`. Operações financeiras são simuladas.
5. Painel do ambiente: **http://localhost:5182/__homolog**. Referência anterior: **http://localhost:5181/**.

Para reiniciar: executar `npm run homologacao:gate04` dentro de `.incremental`. Para reconstruir sem sobrescrever a referência: `npm run build:gate04`.

## Pendências e limites

Conferência visual real, acessibilidade e métricas de desempenho em navegador ficam para a homologação; não foram declaradas medições de CLS ou auditoria WCAG automática. A automação visual indisponível não foi tentada repetidamente. Grids, quebras responsivas, dimensões intrínsecas e redução de movimento estão implementados e cobertos onde possível por testes de componentes.

Continuam pendentes de fornecimento/decisão: artes comerciais e logomarcas oficiais individuais, instaladores/APKs e seus metadados, suporte a MP4/WebM e WebP animado. Nenhum conteúdo fictício foi enviado a serviço externo. A homologação e a autorização do Gate 05 foram posteriormente registradas em `HISTORICO_GATES.md`.
