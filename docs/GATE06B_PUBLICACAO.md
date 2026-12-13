# Gate 06-B — Publicação autorizada

> Resultado da execução: um deploy realizado, falha crítica de ETag no CDN identificada e rollback emergencial autorizado confirmado. Site ativo no deploy anterior. Correção local preparada; **segunda publicação depende de nova autorização**. Identificadores, horários, evidências e roteiro em `GATE06B_RESULTADO.md`.

O proprietário autorizou uma única publicação de produção, commit/push/merge das alterações aprovadas e rollback emergencial de código. Não autoriza teste financeiro real, notificação, baixa, migração financeira ou restauração desses dados. Saldo de referência informado: 980,8 créditos; custo de referência informado: 15 créditos por deploy. Cobrança/recarga/plano não serão alterados.

## Decisões comerciais

Domínio oficial: `acstech.dev.br`. Campanhas iniciais vazias; o proprietário as cadastrará pelo ACS Business Manager.

| Item | Configuração aprovada |
| --- | --- |
| Tá no Ponto | Web/PWA `https://ponto.acstech.dev.br/`; Google Play `https://play.google.com/store/apps/details?id=br.dev.acstech.ap1303`, validada publicamente HTTP 200 e título Tá no Ponto antes de habilitar. |
| PDV ACS | Sistema comercial; `https://pdvacs.acstech.dev.br/`. |
| ACS Commerce | Plataforma multiloja; Solicitar demonstração direciona a `https://acstech.dev.br/contato`. Sem URL de sistema inventada. |
| No Bolso | Apresentação comercial e `https://nobolso.acstech.dev.br/`. |
| NAVIA | Mantido no portfólio; endereço existente HTTP não é promovido a acesso confirmado. Registro interno e mídias preservados. |
| Radar ACS | Registro mínimo no portfólio, sem funcionalidades/status operacional ou URL inventados. |
| Windows / APK Android | Filtros/seções existentes mantidos; nenhuma distribuição binária habilitada sem arquivo oficial, versão, SHA-256 e origem. |
| fé.menina / ARTRAN | Ausentes da apresentação pública inicial; registros internos não excluídos. |

O catálogo público é filtrado no servidor e no cache do cliente; o catálogo completo permanece acessível pela sessão administrativa existente, sem criar uma nova permissão. Ao salvar por editor antigo, registros internos omitidos são preservados. Links novos podem ser atualizados nos editores existentes sem novo deploy. Os componentes e estilos homologados foram preservados, exceto a supressão de seções vazias em ficha sem dados editoriais para não inventar conteúdo do Radar ACS.

## Preservação, backup e mecanismo de publicação

Manifesto Gate 06-A.1 conferido: 127 arquivos de fontes sem divergências antes do delta comercial. Snapshot de 164 arquivos e artefatos anteriores intactos.

Referência reconfirmada: deploy `6ada72832deef048d5d78113`, commit `b30e53e1c2750b0c53cd8716ae637d6075a4b032`. GitHub `main` aponta para a mesma referência e não está protegida. Netlify Git CD usa `main`, comando `npm run build`, saída `dist`, Functions `netlify/functions`; não há workflow GitHub Actions configurado. Será usado somente o push fast-forward da release aprovada para `main`; não será criado PR/preview nem executado deploy manual em paralelo.

Backup comercial executado antes de qualquer escrita em produção: `.local-recovery/gate06b-commercial-backup/backup-manifest.json` no diretório principal. Stores `acs-site-content`, `acs-site-media` e os dois nomes de fallback antigos estavam vazios. Foram preservados também o catálogo já público de oito projetos e 27 mídias públicas. Nenhum store financeiro foi listado ou exportado. SHA/ETag/metadados são guardados no manifesto local restrito.

As únicas escritas de conteúdo autorizadas serão o catálogo `projects/catalog` e a configuração comercial nas APIs existentes, preservando registros originais e sem campanhas de demonstração. Nenhum cliente, cobrança, pagamento ou solicitação será lido/exportado para a validação da release. Prévia não criada.

## Validação antes da publicação

O delta foi testado em 55 testes direcionados de projetos, campanhas, administração e conteúdo, todos aprovados; sete testes adicionais/direcionados de cache, preservação e Radar também aprovados. Houve um erro de JSX identificado pelo lint/tipos durante preparação local, corrigido antes de qualquer deploy. Lint/tipos finais devem passar para liberar o push. Não se repetiu indiscriminadamente toda a suíte anterior.

O seletor de stores utiliza `context.deploy` do runtime Netlify e escopo por requisição; produção usa nomes estáveis, outros contextos são isolados e contexto ausente falha fechado. Não houve nova alteração no motor financeiro, sessões, credenciais ou integração InfinitePay.

## Verificações posteriores e Gate 06-C

Após o único deploy: registrar commit/deploy/timestamp e manifesto efetivos, conferir HTTPS/assets, rotas públicas, cliente e administração, autenticação/privacidade, APIs comerciais, catálogo oficial, mídias e persistência por nova leitura. Não executar checkout, baixa ou notificação de teste. Conteúdo será validado apenas pelas APIs restritas à gestão comercial.

Roteiro do proprietário para Gate 06-C: conferir desktop/mobile e temas; entrar pelo login real existente em `/admin`; conferir dashboard e fichas apenas em leitura; Projetos deve manter os registros internos, enquanto o portal omite ARTRAN/fé.menina; conferir produtos/links, contato ACS Commerce, NAVIA/Radar sem acesso externo; confirmar Google Play e indisponibilidade clara de Windows/APK. Cadastrar suas campanhas e publicá-las pelo fluxo aprovado quando desejar. Não usar PINs ou dados fictícios na produção. MRR/contratos e recebimentos sem data mantêm as limitações homologadas.

Não se declara homologação definitiva antes do aceite do proprietário. O relatório final local de execução fornecerá os identificadores e resultados observados. Rollback emergencial, se necessário por falha crítica, retorna somente o código ao deploy anterior confirmado; nenhuma restauração financeira está autorizada.
