# Gate 06-A.1 — Saneamento dos bloqueios de publicação

Data: 12/12/2026, Fortaleza. Escopo executado: correção mínima do seletor de stores comerciais, domínio nos metadados, inventário, consulta de custos somente de leitura, validação direcionada e novo artefato. **Nenhuma alteração visual, nova funcionalidade, mudança no motor financeiro, migração ou escrita em produção.**

## Conclusão GO/NO-GO

**GO técnico local para o saneamento:** os dois bloqueios de código identificados no Gate 06-A foram corrigidos e validados. Não é necessário criar variáveis externas ou contratar plano para essa correção.

**NO-GO para publicação agora:** Gate 06-B ainda não autorizado. Antes dele, continuam necessárias a decisão de orçamento/recarga e a definição/aceite do conteúdo comercial oficial inicial. O saldo detalhado de créditos não foi disponibilizado pela operação de leitura utilizada e precisa de confirmação no painel. Não se fez deploy para ensaiar runtime real: a evidência disponível é o contrato oficial do runtime, tipos instalados, testes e empacotamento local.

MRR, contratos ativos e recebimentos sem data mantêm as limitações anteriormente homologadas. Não foram estimados valores nem alterados registros para contorná-las.

## Preservação e referência

Branch `feat/site-acs-evolucao-incremental`, worktree `.incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`, com alterações anteriores não commitadas preservadas. Worktree principal e candidatas antigas intactas.

O snapshot homologado de 164 arquivos continua intacto: `gate051-aprovado-encerramento.zip`, SHA-256 `F7A9F5757BC95F4DE548C1EAE051EB9FA735E90D843DD06E4CE0D88031C0899E`. O pacote Gate 06-A anterior também permanece inalterado, SHA-256 `EB252BD6030EE0DB107F29A5AE69E0BB7C397253566129107F1AC902C085421B`.

Antes das correções foram salvos em `C:/Users/ander/projetos/acsite/.local-recovery/`:

- `gate06a1-before-release-manifest.json` e `gate06a1-before-candidate-manifest.json`, cópias dos manifestos vigentes.
- `gate06a1-before-status.txt`, inventário Git.
- `before-gate06a1-corrections.zip`, fontes/configurações/testes/documentos antes da correção, SHA-256 `04B98007FF8283FDE2F9E5C1A76E0906685C0BBD9D22521614413F3A2D5EA81C`.

A referência de produção foi reconfirmada em leitura: **deploy `6ada72832deef048d5d78113`, commit `b30e53e1c2750b0c53cd8716ae637d6075a4b032`, contexto production, domínio `https://acstech.dev.br`**. Evidência: `gate06a1-netlify-readonly.json`. Reconfirmar novamente antes de qualquer publicação futura; a leitura atual não congela o ambiente externo.

O servidor homologado em localhost:5182 permanece como referência anterior, sem reinício nesta etapa. O build corrigido está separado em `.gate06a1-dist`; não substituiu `.gate051-dist`. Não foi criado preview local adicional nem preview Netlify.

## 1. Correção do contexto dos stores

### Causa

O seletor dependia de `Netlify.env.get('CONTEXT')` e `DEPLOY_ID`, variáveis de build que não devem ser presumidas no runtime das Functions. O fallback podia selecionar um namespace `local/local` inesperado. O diagnóstico foi descrito no Gate 06-A; não se acessaram stores reais para experimentar o erro.

### Implementação mínima

O handler passa a usar **`context.deploy.context` e `context.deploy.id`**, metadados fornecidos pela plataforma no segundo argumento do handler moderno. Esse contrato está na [API oficial de Functions](https://docs.netlify.com/build/functions/api/) e nos tipos já instalados de `@netlify/functions`/`@netlify/types`.

- Produção explícita e válida: `acs-site-content` / `acs-site-media`, sem dependência do ID do deploy. Assim, versões novas e rollbacks usam os mesmos dados persistentes.
- Dev, deploy-preview, branch-deploy e preview-server válidos: nomes sufixados pelo hash do contexto/ID, separados de produção e entre si.
- Contexto ausente, desconhecido ou ID inválido: **503, falha fechada**, antes de selecionar/acessar os stores comerciais. Não há fallback para produção ou para um namespace compartilhado genérico.
- Variáveis de build e headers enviados pelo cliente não substituem o contexto de runtime.
- Os nomes são vinculados à requisição com **AsyncLocalStorage**, evitando uma variável global mutável que misturaria produção e preview em acessos concorrentes.
- Os três entrypoints existentes já exportavam o handler compartilhado; não se criaram endpoints, permissões ou regras de sessão.

O namespace do simulador foi mantido exatamente: **`acs-site-content-1ac4211c722d` / `acs-site-media-1ac4211c722d`** para `dev/local-homolog-gate04`. O harness fornece agora `context.deploy` e não depende de variáveis artificiais `CONTEXT`/`DEPLOY_ID`. A identidade local estável preserva os arquivos de conteúdo, mídias e versões existentes.

### Persistência e rollback

Não foram alterados schema, chaves `control`/`releases`, metadados de mídia, UUIDs, hashes, ETags, publicação ou rollback comercial. A escolha dos nomes foi corrigida; **não houve migração nem cópia entre stores**.

O teste de produção percorre deploys A/B/C: upload, publicação, leitura por outro ID de deploy, edição, nova publicação e rollback para a versão inicial, preservando também o rascunho e a mídia. Requisições concorrentes de contextos distintos permanecem separadas.

O rollback de conteúdo continua independente do deploy, sobre versões retidas. Um eventual retorno ao código intermediário com o seletor antigo não deve ser presumido compatível: esse pacote nunca foi publicado. O alvo real anterior permanece a baseline de produção, que não possui as novas APIs comerciais; ela pode ignorar os stores novos sem apagá-los. Os procedimentos de recuperação do Gate 06-A continuam sujeitos à autorização específica.

## 2. Domínio canônico e SEO

Alterações apenas nos metadados:

| Arquivo | Correção |
| --- | --- |
| `index.html` | Canonical para `https://acstech.dev.br/` e `og:url` correspondente. Título, descrição, estilos e corpo preservados. |
| `public/robots.txt` | Referência de sitemap no domínio oficial. |
| `public/sitemap.xml` | Cinco URLs existentes no domínio oficial, sem adicionar rotas. |

Não foram encontrados dados estruturados com o domínio antigo nem outras configurações ativas de SEO a corrigir. Não se criaram dados estruturados ou informações comerciais novas. A busca nos arquivos ativos de fonte/metadados não retornou `acstecnologia.com.br`; referências históricas em documentos e builds preservados não foram apagadas.

**Diferença de build:** entre os 31 arquivos estáticos, mudaram somente `index.html`, `robots.txt` e `sitemap.xml`. Todos os JavaScripts, CSSs e imagens são idênticos aos do build homologado. Nenhum DNS, domínio no Netlify, e-mail, número de contato ou integração externa foi alterado.

## 3. Inventário do conteúdo disponível

Fonte: catálogo local anteriormente aprovado (`src/data/softwareCatalog.ts`), portfólio versionado e assets públicos. Não é uma exportação ou auditoria de conteúdo dos stores de produção. Inventário completo: `gate06a1-content-inventory.json`, incluindo oito projetos do portfólio.

| Produto | Descrição existente | Imagem individual oficial | Link Web confirmado | Windows / APK / Google Play | Pendente antes de promover conteúdo |
| --- | --- | --- | --- | --- | --- |
| PDV ACS | Vendas, caixa e estoque em um só sistema. | Não fornecida no catálogo versionado; ícone vetorial neutro disponível. | `https://pdvacs.acstech.dev.br/` | Nenhum instalador, APK ou link Play aprovado no catálogo. | Aceite do cadastro editorial final, logomarca se desejada, release/versão/hash/origem para distribuição binária. |
| Tá no Ponto | Registro de jornada e gestão da equipe. | Não fornecida no catálogo versionado; ícone vetorial neutro disponível. | `https://ponto.acstech.dev.br/` | Mesma indisponibilidade. | Mesmo aceite e materiais, sem inferir ficha de app ou versão. |
| No Bolso | Controle de finanças pessoais. | Não fornecida no catálogo versionado; ícone vetorial neutro disponível. | `https://nobolso.acstech.dev.br/` | Mesma indisponibilidade. | Mesmo aceite e materiais, sem inventar vínculos a outro projeto. |

Os endereços são os já confirmados na missão; não se fizeram chamadas a esses sistemas. Não foram encontrados EXEs/APKs nos recursos do projeto inventariados. A inexistência de um arquivo no catálogo não é uma declaração sobre arquivos eventualmente existentes fora do repositório.

Imagens corporativas disponíveis: `public/acs-informatica-logo.png`, `acs-logo.svg`, `acs-icon.svg`, já usadas na identidade homologada. O nome histórico do arquivo não autoriza usá-lo como logomarca dos produtos. Imagens e conteúdos locais de homologação não receberam presunção de licença/aceite para produção.

Casos preservados: **Família na Trip**, descrição existente “Planejamento de viagem compartilhado, do primeiro roteiro ao último gasto”; **Dashboard Hospitalar**, descrição existente “Indicadores e andamento de implantação hospitalar apresentados com clareza institucional”. Nos registros versionados, não há capa/galeria ou endereço externo desses dois casos; as rotas internas e representações existentes permanecem. Não foram inventadas capturas ou links externos.

Campanhas: ainda é necessário o pacote editorial oficial de primeira publicação (arte desktop/mobile, textos, link/CTA, período, ordem, duração e ativação). Aprovação do funcionamento da campanha não promove automaticamente as fixtures. Instalação Windows/APK exige arquivo ou URL oficial, versão real, SHA-256 e origem; manter indisponibilidade até o fornecimento. Conteúdo de demonstração não foi publicado nem incluído no pacote como configuração oficial.

## 4. Plano, quotas, consumo e recarga

Nova leitura da conta, sem alterações:

| Item | Situação retornada |
| --- | --- |
| Plano | Personal, `credit-personal` |
| Papel do usuário | Owner |
| Créditos do plano | 1000 |
| Período de uso | 30/11 a 30/12/2026, segundo timestamps/fuso do provedor |
| Quota excedida | Nenhuma sinalizada no retorno |
| Builds concorrentes incluídos | 1; nenhum em uso no contador consultado |
| Recarga automática | **Ativa**, sem alteração nesta missão |
| Consumo/saldo | Capability retorna `used: 0`, mas não fornece um extrato ou saldo detalhado auditável. **Não se afirma que há exatamente 1000 créditos livres.** Conferência final no Credit balance do painel. |

Evidência: `gate06a1-netlify-readonly.json`. A leitura de metadados não provisionou recursos, iniciou build remoto, comprou créditos ou solicitou recarga. Custos existentes da conta não foram alterados.

### Como o proprietário controla ou desativa a recarga

Como Team Owner: abrir a equipe **84andersoncsilva** no Netlify → **Usage & billing** → **Current services / Credit balance** → **Configure auto recharge** → selecionar **Disabled** e confirmar, caso essa seja sua decisão. O ajuste vale para os projetos da equipe, não só ACS. Consultar nessa mesma área o saldo/consumo e acompanhar alertas.

A [documentação atual de auto recharge](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/configure-auto-recharge/) informa recargas Personal de 500 créditos por US$ 5. A cobrança depende do saldo/uso; não é custo gerado por esta preparação. Desativar recarga impede compras automáticas, mas, se o saldo acabar, projetos podem pausar e novos deploys podem ficar indisponíveis. Não se mudou essa configuração nem se recomenda alterá-la sem considerar os demais projetos. A [FAQ de billing](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/) explica monitoramento e permissões.

## 5. Validação direcionada

- **27 testes de conteúdo/stores aprovados**, incluindo quatro novos cenários de contexto, persistência/rollback, ausência de fallback e concorrência.
- **Dois testes de SEO aprovados**: canonical/OG, sitemap/robots e preservação das rotas/texto. Na primeira execução houve um problema de caminho de arquivo do teste no jsdom, corrigido no próprio teste; os dois passaram no reteste.
- O teste do namespace local foi reexecutado isoladamente com seu nome histórico fixado como valor esperado. **29 testes distintos direcionados aprovados; não se repetiu a suíte de 90.**
- Integração comercial com `node scripts/homologacao.mjs --check --gate051 --commercial-only`: upload, persistência, privacidade, publicação, agenda, ETag, falha parcial e rollback aprovados, com mapa financeiro fictício idêntico antes/depois.
- Auditoria dessa integração: **0 checkouts, 0 verificações de pagamento, 0 notificações e 0 chamadas reais**. A flag comercial evita repetir os cenários financeiros que não mudaram.
- Lint sem erros/avisos, `tsc -b`, tipos estritos das três Functions comerciais e build separado `.gate06a1-dist`: aprovados.
- Pacote inspecionado: 31 estáticos, 15 Functions, 90 entradas de ZIP e 120 entradas textuais; sem marcadores de fixtures/simulador indevido, arquivos de ambiente ou padrões de credenciais inspecionados.

Comandos de validação usados:

```text
npm run test:run -- tests/site-content.test.ts
npm run test:run -- tests/site-seo.test.ts
npm run test:run -- tests/site-content.test.ts -t "mantém o namespace"
node scripts/homologacao.mjs --check --gate051 --commercial-only
npm run lint
npx tsc -b
npx tsc --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler --lib ES2022,DOM netlify/functions/site-content.ts netlify/functions/site-admin.ts netlify/functions/site-media.ts
npx vite build --outDir .gate06a1-dist
```

## 6. Manifesto novo e diferenças

Em `C:/Users/ander/projetos/acsite/.local-recovery/`:

| Artefato | Identificação |
| --- | --- |
| `gate06a1-candidate.zip` | SHA-256 **`578F5DF8F5CD2F724FBF1CB39619B78C54461B371EF2302C67E4ADA02EB0BAD8`** |
| `gate06a1-candidate/candidate-manifest.json` | SHA-256 **`5F61F1960E82600EAFAD141751D5A893E9001A76E83669CF87E3D299FA782572`** |
| `gate06a1-build-difference.json` | Registra que somente três metadados estáticos diferem do build homologado. |
| `gate06a1-source-difference.json` | Hashes antes/depois das sete alterações de arquivos existentes; 118 outros arquivos comparados permanecem idênticos, antes da atualização documental desta etapa. |
| `gate06a1-security.json` | Resultado da inspeção do novo pacote. |

O manifesto contém 48 arquivos de payload (31 estáticos, 15 ZIPs de Functions, manifesto das Functions e configuração `netlify.toml`); identifica a referência/snapshot anteriores e as alterações ainda não commitadas. O alvo de runtime de empacotamento permanece Node 24/API v2. Não é prova de execução no ambiente remoto. Caminhos de manifestos são locais e exigem revalidação se o pacote for transportado.

Alterações de fonte estritamente necessárias:

1. `netlify/functions/_shared/site-content-service.ts`: contexto confiável, namespacing e escopo por requisição.
2. `scripts/homologacao.mjs`: contexto simulado explícito, opção de validação somente comercial e saída de auditoria.
3. `tests/site-content.test.ts`: fixtures de contexto e cobertura dirigida.
4. `tests/site-seo.test.ts`: arquivo novo com dois testes.
5. `index.html`, `public/robots.txt`, `public/sitemap.xml`: domínio nos metadados.
6. `.gitignore`: ignorar o build separado.
7. Documentação/histórico: registro desta autorização e seus resultados.

Não mudaram páginas, componentes ou CSS da aplicação, modelos de dados, backend financeiro, integrações, dependências ou lockfile. O cache de compilação foi restaurado ao valor anterior, preservando o estado local original.

## Pendências remanescentes e Gate 06-B

Os bloqueios técnicos de contexto/SEO foram saneados **sem alterar configurações externas**. Não se leu ou escreveu conteúdo de stores de produção nem se preparou migração.

Para avançar ainda dependem do proprietário: autorização expressa do Gate 06-B e dos atos concretos de publicação/Git, aceite do conteúdo oficial inicial, orçamento e política de recarga, confirmação do saldo detalhado e estratégia de release. A configuração pública de WhatsApp não foi modificada nesta autorização: o artefato mantém o comportamento homologado; qualquer decisão de injetar outro valor de build exige identificação do artefato final correspondente.

Antes da futura publicação, reconfirmar deploy de referência, contexto e manifestos; executar somente checks adicionais justificados pelo ambiente. Preservar o backup comercial e os procedimentos de código/conteúdo/financeiro separados do Gate 06-A. Nenhuma aprovação desta etapa autoriza chamadas financeiras reais ou preenchimento de históricos.

**Situação final: saneamento técnico concluído; publicação NO-GO enquanto as condições operacionais/autorização acima não forem satisfeitas. Gate 06-B não iniciado.**
