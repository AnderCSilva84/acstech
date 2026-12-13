# Gate 03 — Gerenciamento do Site

## Preservação

Worktree `.incremental`, branch `feat/site-acs-evolucao-incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`. As alterações dos gates anteriores permanecem locais, sem commit.

Snapshot recuperável: `../.local-recovery/incremental-before-gate03.zip`, acompanhado de patch e inventário do Git. SHA-256: `09728EF140A49AE6BB19A833B573011F85254DA38FD0E2912448C9FC55C49237`.

Foi feita comparação SHA-256 com o snapshot de 11 arquivos protegidos: Home, Layout, CSS original/global/portfólio, telas de clientes e portal, núcleo de autenticação e funções financeiras. Todos permaneceram idênticos. Nenhuma alteração em registros reais, credenciais ou serviços externos.

## Acesso e builds separados

Central: **http://localhost:5182/admin/site**.

Sem sessão, a central encaminha para `/admin?returnTo=%2Fadmin%2Fsite`. O formulário de PIN continua sendo o painel existente, com a mesma API e os mesmos cookies. Após autenticação, retorna à central. Na homologação, o PIN fictício é `654321`.

O painel `/admin` ganhou apenas o acesso à nova central e o retorno autenticado restrito a `/admin/site`. O editor de portfólio existente continua sendo utilizado.

Para preservar efetivamente `localhost:5181` como referência anterior, seu diretório `dist` foi recomposto a partir das fontes do snapshot. O processo anterior não foi reiniciado. O Gate 03 usa `.gate03-dist`, servido somente pelo simulador iniciado com `--gate03`.

Comandos dentro da worktree:

- `npm run build:gate03`: compila a candidata em `.gate03-dist` sem substituir o build de referência.
- `npm run homologacao:gate03`: inicia o simulador seguro em 5182 com esse build.
- `npm run homologacao:check`: executa os handlers reais com armazenamento/transporte fictícios e diretório comercial temporário.

O conteúdo comercial manual permanece em `.homolog-content`, fora dos diretórios servidos. Reiniciar o simulador preserva esse conteúdo; os registros financeiros de teste são recriados em memória. Não há dados financeiros reais nesse ambiente. Ao alternar logins entre portas no mesmo hostname, pode ser necessário entrar novamente, pois cookies de localhost não são separados por porta.

## Funcionalidades implementadas

### Central e experiência

Cards e navegação para Banners e campanhas, Produtos e aplicativos, Portfólio, Central de downloads, Seções do site e Publicação e histórico. Usa tokens originais, cores dos temas existentes e CSS restrito às classes da central. Carregamento do módulo e do CSS ocorre por rota lazy.

Há estados de carregamento, sucesso e erro, confirmações destrutivas, desabilitação de controles durante operações e proteção contra sobrescrita por ETag.

Alterações não salvas são mantidas ao alternar módulos. A navegação por links pede confirmação e o fechamento/recarregamento usa beforeunload. Uma cópia de recuperação em sessionStorage permite restaurar edições da mesma sessão, inclusive ao retornar após navegação. Se a revisão do servidor divergir, a central bloqueia a gravação e oferece cópia local e recarregamento; não realiza merge ou sobrescrita silenciosa. A confirmação nativa depende do navegador; o backup da sessão complementa a proteção.

### Campanhas

Cadastro, edição, duplicação desativada para revisão, exclusão confirmada do rascunho, arte desktop/mobile, título, subtítulo, descrição, texto do botão, destino, tipo estruturado/arte completa, enquadramento, alinhamento, duração, transição, ordem, ativação e agenda.

A ordenação aceita arrastar/soltar e botões acessíveis de subir/descer. Os cards possuem miniaturas e mostram o estado do rascunho: ativo no período, agendado, encerrado ou desativado. A duração aceita o padrão de 6,5 segundos.

Datas são apresentadas e editadas em Fortaleza (UTC−03:00) e enviadas em UTC, sem depender do fuso configurado no navegador.

### Produtos e distribuições

Nome e descrição comerciais, referência opcional ao portfólio, logomarca, imagem promocional, link comercial, texto do botão, visibilidade, ordem, agenda e distribuições. Campos vazios de nome/descrição podem herdar o projeto na publicação.

Sem logomarca enviada, o editor usa um vetor neutro com o texto **Sem logomarca oficial**. A antiga marca ACS Informática não é usada como identidade de produtos.

A Central de downloads edita as distribuições dos mesmos produtos; não cria outro cadastro. Há plataforma, URL, origem oficial, versão e hash de arquivos Windows/APK. Google Play continua sujeito à validação do host oficial. Nenhuma URL, versão ou logomarca foi inventada.

### Mídias

Upload de imagem por API autenticada, substituição por UUID novo, seleção de mídia existente, remoção de referência e biblioteca com exclusão apenas de arquivos sem referências. Referências locais ainda não salvas, rascunho do servidor e histórico retido são considerados pela interface; o backend permanece a autoridade.

Limites exibidos antes do envio: JPEG/PNG/WebP estático até 2 MiB, GIF até 1 MiB e logomarcas até 256 KiB. A validação real continua no servidor. WebP animado é recusado pelo parser atual; GIF validado é a opção animada disponível. MP4 e WebM não foram habilitados.

### Seções, publicação e histórico

Visibilidade, reordenação e restauração do padrão das seções. Apresentação e contato são obrigatórios; cabeçalho/navegação/rodapé não são removíveis. Duração/transição padrão podem ser configuradas.

Salvar rascunho é distinto de publicar. A central mostra alterações locais, alterações salvas não publicadas e identificador da publicação ativa. Há prévia autenticada, confirmação de publicação/despublicação, histórico e rollback confirmado. O rollback muda a publicação e mantém o rascunho.

A prévia autenticada pode incluir itens inativos/agendados para inspecionar a arte sem publicá-los. Esse comportamento é exclusivo de `/api/site-admin/preview?includeInactive=true`; a API pública continua filtrando ativação e período. A prévia informa que não representa a Home final do Gate 04.

## Ajustes mínimos dos contratos do Gate 02

- `buttonLabel` opcional no produto, validado em até 40 caracteres.
- Publicação registra a revisão do rascunho; GET administrativo informa `hasDraftChanges`. Versões antigas sem esse campo são tratadas conservadoramente como diferentes, sem migração ou perda de conteúdo.
- Prévia autenticada aceita `includeInactive=true`; sem esse parâmetro preserva a filtragem anterior.
- Logomarca referenciada por produto também tem limite de 256 KiB verificado no servidor, mesmo se a imagem tiver sido enviada originalmente como banner.

Não houve alteração de autenticação, cookie, permissões, clientes, cobranças ou integrações financeiras.

## Arquivos

Criados: `src/pages/AdminSite.tsx` e seu teste; `src/data/siteAdminApi.ts`; `src/styles/site-management.css`; componentes `BannerEditor`, `ProductEditor`, `MediaField`, `ScheduleFields`, `ContentPreview` e `siteEditorHelpers` em `src/components/site-management/`; `scripts/gate03-smoke.mjs`; este relatório.

Alterados: `src/App.tsx` (rota), `src/pages/Admin.tsx` (acesso/retorno do login existente), `src/types/siteContent.ts`, `_shared/site-content-service.ts`, `_shared/site-validation.ts`, `tests/site-content.test.ts`, `scripts/homologacao.mjs` (seleção do build), `package.json` (comandos locais) e `.gitignore` (build isolado). Nenhuma nova dependência.

## Testes e evidências

- Regressão completa: **60 testes em 14 arquivos**, aprovados; inclui 12 testes da central e 20 de infraestrutura comercial.
- Testes da interface cobrem acesso existente, retorno autenticado, cadastro/edição, agenda, gravação/recarregamento, upload/substituição, produto/logomarca, links, ordem por botões/drag, duplicação/exclusão, seções obrigatórias, recuperação local, ETag, prévia/publicação/rollback e erros de upload.
- Infraestrutura mantém privacidade, validação binária, controle de referências, publicação consistente, rollback, falhas e isolamento.
- Lint, build separado do Gate 03 e TypeScript estrito das novas APIs aprovados.
- Nove cenários financeiros do simulador e fluxo comercial integrado aprovados. O fluxo comercial compara os registros financeiros fictícios antes/depois: idênticos.
- `node scripts/gate03-smoke.mjs`: rotas/chunks em 5182, referência anterior em 5181, autenticação, prévia privada, ETag, metadados e ausência de chamadas financeiras reais aprovados.
- Responsividade implementada por grids e quebras em 1000/620 px. A conferência visual real em desktop/mobile e nos dois temas permanece para o proprietário; não houve repetição da automação visual indisponível.

## Roteiro manual

1. Abrir `http://localhost:5182/admin/site`; usar o login existente com PIN fictício `654321`.
2. Em Banners, criar campanha, enviar arte desktop/mobile, editar textos, ativação, período e ordem. Duplicar, mover por botões e salvar rascunho.
3. Abrir a prévia autenticada, incluindo a campanha ainda desativada. Conferir a imagem e fechar a prévia.
4. Em Produtos, cadastrar um produto fictício, vincular um projeto e enviar sua logomarca. Conferir a prévia neutra quando a marca estiver ausente. Adicionar um link HTTPS real confirmado ou exclusivamente fictício de teste.
5. Na Central de downloads, conferir que o mesmo produto aparece com seus links. Não enviar executáveis pelo uploader de imagens.
6. Em Seções, alterar visibilidade/ordem, conferir proteção das obrigatórias e restaurar o padrão.
7. Salvar, recarregar e conferir persistência. Em Publicação e histórico, confirmar publicação, criar outra revisão e testar rollback/despublicação.
8. Conferir temas e largura de celular. Tentar sair com alterações não salvas e verificar a recuperação ao retornar.

## Pendências e situação

Pendências explícitas: upload/distribuição de executáveis e APKs; MP4/WebM e WebP animado; ícones oficiais que o proprietário ainda não forneceu; aplicação visual da configuração na Home (Gate 04); limpeza automática de órfãos e testes reais de produção nos gates posteriores.

Não há cartões fingindo executar esses recursos: a biblioteca é somente de imagens e os downloads editam metadados/links existentes. A Home pública e o escritório foram preservados. Nenhum commit, push, merge, deploy, alteração de produção ou contratação foi realizado.

Gate 03 preparado para homologação visual do proprietário. Aguardar aprovação e autorização expressa do Gate 04.
