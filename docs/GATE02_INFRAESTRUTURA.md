# Gate 02 — infraestrutura comercial isolada

## Estado e snapshot

Branch `feat/site-acs-evolucao-incremental`, worktree `.incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`. As alterações anteriores continuam locais; nenhum commit foi criado.

Snapshot antes das alterações: `../.local-recovery/incremental-before-gate02.zip`, acompanhado de `.patch` e `-status.txt`. SHA-256 do ZIP: `B673B4B908E99733A5EF6B0B90FBE18A3F82562C537E25A46E7168CE8AE30D7C`. A recuperação combina o HEAD conhecido com o ZIP das fontes/configurações e o inventário; `.env` e banco real não foram copiados ou modificados. Uma comparação por SHA-256 confirmou 52 arquivos anteriores de `src/` e `netlify/` idênticos ao snapshot após a implementação.

## Contrato consolidado e implementado

- Configuração com `schemaVersion: 1`, campanhas estruturadas/artes completas, produtos, distribuições, seções e configurações. Campo desconhecido é recusado.
- Campanhas/produtos: identificador, ordem, ativação e janela UTC. Campanhas incluem duração, transição predefinida, textos, mídias desktop/mobile/poster e destino. Referência ao portfólio é opcional; nome/descrição herdados são resolvidos na publicação e materializados no snapshot, sem editar o catálogo original.
- Seções são IDs conhecidos; apresentação institucional e contato permanecem visíveis e estruturais. Não há nomes arbitrários de componentes ou HTML enviado.
- Estado de rascunho separado da configuração publicada. CRUD usa substituição validada do documento inteiro por `PUT`; criar/editar/remover itens não altera a publicação até nova operação explícita.
- Metadados de mídia incluem UUID, formato detectado, dimensões, tamanho, finalidade, data e SHA-256 calculado pelo servidor.
- Distribuições Windows/APK exigem versão, SHA-256 e origem oficial identificada. Nenhum arquivo de distribuição fictício foi cadastrado.

## Stores e isolamento

Stores lógicos de produção: `acs-site-content` e `acs-site-media`, ambos com consistência forte. Fora do contexto `production`, recebem um sufixo derivado do contexto/deploy; o simulador também recusa nomes de produção. Antes de qualquer publicação futura, o Gate 06 deve confirmar o contexto efetivamente injetado no runtime e a seleção dos nomes corretos.

O primeiro store mantém o documento de controle, rascunho, registro de mídias e referências às últimas 20 publicações. Cada publicação é um objeto imutável em `releases/<uuid>`, com checksum. O segundo mantém somente os binários comerciais.

A autorização reutiliza `adminAllowed`, sem alterar cookies, PIN, papéis ou permissões. Quando existe `projectRef`, a única leitura de catálogo reutilizada é `projects/catalog`. Nenhuma operação comercial grava no store financeiro. Os handlers financeiros anteriores não foram modificados.

## Endpoints

| Método e caminho | Contrato |
| --- | --- |
| `GET /api/site-content` | Somente projeção publicada e elegível, sem rascunho, registro de mídias ou histórico administrativo |
| `GET /api/site-media/:id` | Arquivo somente se referenciado por item elegível da publicação efetiva |
| `GET /api/site-admin/content` | Rascunho, catálogo de mídias, histórico e ETag; autenticado |
| `PUT /api/site-admin/content` | Substituição validada do rascunho; autenticada, Origin e If-Match obrigatórios |
| `GET /api/site-admin/preview` | Projeção autenticada do rascunho; aceita `at=<data>` somente na prévia para conferir agendamento |
| `POST /api/site-admin/media` | Corpo binário bruto; MIME real permitido, `If-Match`, `Origin`, finalidade opcional `X-Media-Purpose: logo` |
| `GET /api/site-admin/media/:id` | Leitura privada autenticada da mídia |
| `DELETE /api/site-admin/media/:id` | Exclusão somente sem referências em rascunho ou versões retidas |
| `POST /api/site-admin/publish` | Cria snapshot validado e troca o ponteiro ativo por gravação condicional |
| `POST /api/site-admin/unpublish` | Retira a publicação pública sem apagar rascunho ou histórico |
| `POST /api/site-admin/rollback` | Corpo `{ "releaseId": "uuid-retido" }`; restaura conteúdo sem alterar o deploy |

`GET /api/site-admin/content` fornece o ETag de controle para escritas. O ETag de leitura de uma imagem é seu hash e não deve ser usado para editar o catálogo. Conflitos retornam `409`; ausência de If-Match retorna `428`. As escritas exigem Origin igual à origem da API e não habilitam CORS.

## Publicação, concorrência e falhas

Snapshots são gravados antes da ativação. Só ficam públicos quando a gravação condicional do documento de controle termina. Se outra edição vencer ou houver falha na troca do ponteiro, o snapshot novo permanece sem acesso público e a publicação anterior continua ativa. Não há pressuposto de transação entre os dois stores.

O checksum permite reconhecer snapshot inconsistente e recuperar uma versão válida retida. Despublicação explícita não ressuscita uma versão histórica. Em indisponibilidade geral do armazenamento, a API retorna `503`, sem gravar configuração vazia nem sobrescrever a publicação válida. A Home ainda não consome essas APIs neste gate; sua integração e o fallback visual pertencem ao Gate 04.

Datas são UTC; ativação/agendamento são avaliados no servidor a cada leitura, com intervalo início inclusivo/fim exclusivo. Nenhuma tarefa financeira ou scheduler externo foi criado. A futura interface apresentará o fuso America/Fortaleza.

Exclusão consulta referências do rascunho e de todas as versões retidas. Primeiro registra uma marca de remoção mediante ETag; só então exclui os bytes. Isso impede uma publicação concorrente de reutilizar o identificador removido. Substituição sempre usa UUID novo. Uma falha entre upload e registro pode deixar bytes órfãos, mas sem acesso público/privado via API; não há limpeza automática nesta etapa. Um arquivo já entregue a um visitante não pode ser recolhido retroativamente.

## Mídias e limites efetivos

| Formato/finalidade | Limite e validação |
| --- | --- |
| JPEG | Até 2 MiB; marcadores, segmentos, tabelas, varredura, dimensões e final do arquivo |
| PNG | Até 2 MiB; assinatura, chunks, CRC, dimensões e dados descomprimidos limitados; 8 bits, não entrelaçado |
| WebP | Até 2 MiB; contêiner RIFF, chunks, quadros e dimensões; estático nesta etapa |
| GIF | Até 1 MiB; estrutura, quadros/sub-blocos, dimensões; máximo de 150 quadros, 15 s e 32 milhões de pixels acumulados |
| Logomarca | Até 256 KiB, com as mesmas verificações do formato |
| Dimensões gerais | Máximo de 4096 por eixo e 8 milhões de pixels por imagem |
| MP4/WebM | Recusados; sem validação suficiente de codecs/contêiner/reprodução nesta rodada |

Limites são aplicados na leitura do corpo, não somente no Content-Length. MIME declarado deve coincidir com o detectado. HTML, SVG, JavaScript e executáveis não são formatos de mídia permitidos. Nenhuma biblioteca ou serviço de transcodificação foi adicionado. A inspeção é estrutural e não constitui antivírus nem decodificação integral de todos os codecs. Variantes fora do subconjunto aceito devem ser exportadas em formato suportado.

Leituras privadas usam `no-store`. A mídia pública exige elegibilidade antes de responder inclusive a `If-None-Match`, usa revalidação e não permite cache prolongado na CDN. O manifesto também evita cache de CDN. Nenhum endpoint expõe diretamente chaves arbitrárias dos stores ou o caminho original do arquivo enviado.

## Simulador

O simulador mantém os clientes/financeiro fictícios em memória e adiciona stores comerciais separados em `.homolog-content/`, ignorado pelo Git e fora do diretório público. Binários são codificados somente para persistência local no arquivo privado do simulador; a API de upload recebe bytes brutos. Os arquivos locais são gravados por temporário/rename e as operações condicionais são serializadas no processo.

A leitura do mesmo diretório por uma nova instância recupera conteúdo, bytes, metadados e ETags. Usar um único servidor escritor por diretório; o simulador não é um banco multiprocesso. Nos testes `--check`, o diretório é temporário e não toca o catálogo comercial manual.

O roteador agora suporta arrays de rotas, parâmetros e corpos binários. O módulo `commercial-store.mjs` oferece falhas pontuais de leitura, escrita e exclusão. Também existe `POST /__homolog/fault`, exclusivo do simulador, autenticado e com Origin validada; aceita `{store, operation, key}` para armar a próxima falha. Operações: `get`, `set`, `delete`, `getMetadata`, `getWithMetadata`; somente stores comerciais locais são aceitos. Essa rota não existe nas funções Netlify.

Para preservar sem reiniciar a sessão anterior de `localhost:5181`, o simulador ampliado foi iniciado em **http://localhost:5182**:

`npm run homologacao -- --port=5182`

Instruções em `/__homolog`; PIN administrativo fictício `654321`. APIs públicas em `/api/site-content`; APIs administrativas requerem o cookie obtido pelo login existente. A interface continua a mesma: não foi criado painel de conteúdo ou banner visual novo.

O servidor é loopback, não carrega `.env`, substitui o SDK por armazenamento fictício e intercepta toda saída `fetch`. O checkout/verificação InfinitePay é simulado, o provedor de e-mail não está configurado e chamadas externas desconhecidas falham. `NODE_ENV=production`/contexto de deploy recusa iniciar o simulador.

## Arquivos

Criados: `src/types/siteContent.ts`; `netlify/functions/site-content.ts`, `site-admin.ts`, `site-media.ts`; `_shared/site-content-service.ts`, `site-validation.ts`, `site-images.ts`; `scripts/commercial-store.mjs`, `commercial-checks.mjs`, `gate02-smoke.mjs`; `tests/site-content.test.ts`; este relatório.

Modificados nesta rodada: `scripts/homologacao.mjs` (stores/roteamento binário/falhas/porta) e `.gitignore` (dados fictícios persistidos). Alterações locais anteriores em package.json, Home e demais arquivos incrementais foram preservadas; não são mudanças novas deste gate.

## Validação

- Regressão: 47 testes, 13 arquivos, todos aprovados, incluindo 19 novos testes de conteúdo/mídia.
- Lint aprovado.
- Build aprovado, mantendo os mesmos assets visuais da candidata anterior (`index-FHIWJ0VI.css`, `index-Cgyqo62I.js`).
- Checagem TypeScript estrita específica das três novas funções aprovada, além do build do frontend.
- `npm run homologacao:check`: nove cenários financeiros anteriores aprovados e fluxo comercial integrado aprovado com os handlers reais e transporte/armazenamento fictícios.
- `node scripts/gate02-smoke.mjs`: HTTP, autorização, ETag, no-store, CSRF, preservação dos arquivos financeiros e ausência do backend/simulador no bundle aprovados.
- Testes cobrem CRUD de rascunho, prévia, publicação/despublicação, agenda/ordem/ativação, mídias privadas, MIME forjado/arquivo truncado/CRC/tamanho, substituição, referências históricas, concorrência, falha parcial, fallback de versão, rollback, persistência ao reabrir o armazenamento e isolamento.
- O mapa dos registros financeiros fictícios foi comparado antes/depois do fluxo comercial integrado: idêntico. Auditoria de rede: nenhuma chamada real; a tentativa externa deliberada do teste foi bloqueada.

Gate 02 concluído localmente. Pendências: Gate 03 para interface administrativa; Gate 04 para consumo das APIs e evolução visual; revisão de mídia avançada/limpeza de órfãos; homologação integral e autorização de produção nos gates posteriores. Nenhum commit, push, merge, deploy, migração, contratação ou alteração em serviços/dados reais foi realizado.
