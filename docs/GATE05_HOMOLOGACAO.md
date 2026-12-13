# Gate 05 — Homologação integral local

> Situação definitiva: **18/18 aprovado pelo proprietário**, incluindo os cinco critérios administrativos antes pendentes. Gate 05.1 também integralmente homologado. A leitura abaixo preserva a cronologia técnica; registro atual em `HOMOLOGACAO_DEFINITIVA_GATE05.md` e `GATE06A_PREPARACAO.md`.

> Atualização do proprietário: portal 4/4, área do cliente 5/5 e operações simuladas 4/4 aprovados; escritório 0/5. Gate 05 parcialmente reprovado na homologação manual. A causa de entrada/navegação e a central administrativa autorizada são tratadas no Gate 05.1, documentado em `GATE051_BUSINESS_MANAGER.md`. Os resultados abaixo preservam o registro técnico anterior.

Data: 12/12/2026, Fortaleza. **Gate 04 integralmente homologado pelo proprietário**, incluindo Gate 04.1 aprovado sem ressalvas em 8/8 verificações. Registro formal em `HISTORICO_GATES.md`.

## Entrega

Gate 05 executado tecnicamente sobre a candidata homologada, sem alterações funcionais ou visuais. **http://localhost:5182/** permaneceu em execução, sem reinício, substituição do build ou limpeza dos dados. Referência anterior em **http://localhost:5181/** preservada.

Branch `feat/site-acs-evolucao-incremental`, worktree `.incremental`, HEAD `b30e53e1c2750b0c53cd8716ae637d6075a4b032`. Alterações locais e demais worktrees preservadas. Sem commit, push, merge, deploy, serviço externo, dependência nova ou alteração de produção. Gate 06 não iniciado.

Nesta rodada mudaram somente documentos e verificações locais: atualização de `GATE04_HOME.md`, `GATE041_CAMPANHAS.md` e `EVOLUCAO_INCREMENTAL.md`; criação de `HISTORICO_GATES.md`, deste relatório e de `scripts/gate05-check.mjs`; inclusão de `.gate05-dist/` no `.gitignore`. O build separado não substitui a candidata servida.

## Recuperação

Artefatos em `C:/Users/ander/projetos/acsite/.local-recovery/`:

| Arquivo | Conteúdo |
| --- | --- |
| `gate04-homologado-before-gate05.zip` | Aplicação, backend, assets, scripts/documentos, configurações e build aprovado no início da etapa. SHA-256 `F8E8482ED21296D8A0E7C0E63E39CF4CA40F779392022273784AFFAF8526ADB0`. |
| `gate04-homologado-fontes-testes-build.zip` | Snapshot completo complementar, incluindo também `tests/`, registro atualizado da homologação e o mesmo código/build aprovado. SHA-256 `C5D49695E06A597FC32F06BB69DD2BDEAAD9126A67313C8E588FFD20C8BC1225`. |
| `gate04-homologado-commercial-before-gate05.zip` | Conteúdo comercial e mídias fictícias dos namespaces locais existentes. |
| `gate04-homologado-before-gate05.patch` e `...-status.txt` | Diff binário rastreado e inventário das alterações anteriores. ZIPs preservam também arquivos não rastreados. |
| `gate05-validation-manifest.json` | Hashes/tamanhos dos artefatos, igualdade do build, auditoria e verificação de mídias. |

Credenciais/arquivos de ambiente de produção não foram copiados. Os registros financeiros do simulador são fixtures em memória; o processo foi mantido. Comparação final: **115 arquivos de aplicação/backend/assets/build idênticos ao snapshot inicial** e **quatro arquivos comerciais/mídias idênticos ao backup**. Snapshots anteriores intactos.

Para recuperar posteriormente, conferir os hashes e extrair o snapshot completo e o backup comercial em uma cópia isolada. Não extrair por cima das worktrees ou de configurações de produção. Não foi necessário executar restauração nesta rodada.

## Validação

| Área | Evidência | Resultado |
| --- | --- | --- |
| Regressão | `npm run test:run` | **75 testes / 15 arquivos aprovados**. |
| Lint e tipos | ESLint, `tsc -b` e TypeScript estrito das APIs comerciais | Aprovados; lint sem erros/avisos. |
| Build | Vite em `.gate05-dist`, SHA-256 contra `.gate04-dist` | **29 artefatos idênticos** ao build homologado. |
| Portal | Rotas, dois cases, banner, filtros, produtos, seções e estado vazio | Componentes e HTTP aprovados; visual já homologado pelo proprietário. |
| Campanhas | Criar/salvar/prévia/publicar/Home/editar/desativar; agenda Fortaleza; falhas, imagens inválidas e duplicidade | Aprovado em interface, API e simulador. |
| Cliente | Login, sistemas, dados/cobranças por cliente, recibos, solicitações e acesso cruzado | Aprovado na regressão e no simulador descartável. |
| Escritório | Autorização, cliente/estabelecimento/sistema, mensalidade/vencimento, baixa e ficha financeira | Nove cenários integrados e regressão aprovados. |
| Recuperação comercial | Versões, despublicação, rollback, referências, concorrência e falha parcial | Última configuração válida preservada nos testes. |
| Privacidade | API administrativa/clientes sem sessão; DTO público; mídia privada | Acessos recusados; nenhum rascunho ou dado financeiro exposto. Uma mídia privada atual conferida; SHA-256 das imagens públicas confrontado com o registro privado. |
| Segurança local | CSP/nosniff, origem externa, fontes/configurações, cookies e bundle | Aprovado; sem simulador, fixtures financeiras ou nomes de segredos no JavaScript. |
| Guardas | `NODE_ENV=production`, `CONTEXT`, `NETLIFY`, `DEPLOY_ID` | Simulador recusa iniciar nos quatro cenários. |
| Isolamento | Stores temporários; mapa financeiro antes/depois do fluxo comercial | Registros fictícios idênticos; **zero chamadas reais de rede**. |
| Preservação | Hashes, baseline financeira/autenticação e referência 5181 | Aprovado. |

Comandos executados:

```text
npm run test:run
npm run lint
npx tsc -b
npx vite build --outDir .gate05-dist
npx tsc --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution Bundler --lib ES2022,DOM netlify/functions/site-content.ts netlify/functions/site-admin.ts netlify/functions/site-media.ts
npm run homologacao:check -- --gate04
node scripts/gate05-check.mjs
node scripts/gate04-smoke.mjs
```

`homologacao:check` usa processo/stores temporários próprios e fixtures financeiras, sem escrever no conteúdo do proprietário em 5182. `gate05-check.mjs` faz leitura HTTP e login fictício; as tentativas de escrita são deliberadamente sem autorização/origem aceita, para verificar sua recusa. Não publica nem altera campanhas.

Auditoria final: `simulatedCheckout=1`, `simulatedVerification=2`, `suppressedNotifications=0`, `blockedOutbound=1`, **`realNetworkCalls=0`**. Contadores vêm da verificação inicial do simulador; a tentativa externa deliberada foi bloqueada. Nenhuma cobrança ou notificação real disparada.

## Roteiro manual do Gate 05

| Acesso | Endereço | Credenciais fictícias |
| --- | --- | --- |
| Portal | http://localhost:5182/ | Público |
| Gerenciamento | http://localhost:5182/admin/site | PIN `654321`, pelo login administrativo existente |
| Escritório | http://localhost:5182/admin/clientes | Mesma autenticação administrativa |
| Cliente Aurora | http://localhost:5182/cliente | Telefone `85900000001`, PIN `1234` |
| Cliente Boreal | http://localhost:5182/cliente | Telefone `85900000002`, PIN `5678` |
| Instruções/auditoria | http://localhost:5182/__homolog e `/__homolog/audit` | Ambiente local |

1. **Portal integrado:** conferir desktop/celular, temas, menu, soluções, destaques, cases, central e filtros. Categorias sem arquivo oficial devem continuar indisponíveis. Conferir links internos; externos permanecem bloqueados pelo simulador.
2. **Conteúdo:** criar campanha fictícia, salvar, recarregar e confirmar persistência. Visualizar, publicar, conferir na Home, editar/republicar e desativar. Testar início futuro em Fortaleza. A Home atualiza em até 30 segundos ou ao receber foco.
3. **Versões:** salvar sem publicar e confirmar a preservação da versão pública. Conferir rollback e manutenção do rascunho. Antes de testar despublicação geral, anotar a versão ativa para restaurá-la ao final.
4. **Cliente:** entrar como Aurora e depois Boreal, confirmando isolamento de sistemas/cobranças. Sair e verificar que dados privados exigem novo acesso.
5. **Pagamento simulado:** em cobrança fictícia pendente, cancelar no checkout local e conferir ausência de baixa. Depois aprovar em **InfinitePay SIMULADA**, conferir retorno, pagamento e comprovante. Não utilizar cartões, chaves ou dinheiro reais.
6. **Escritório:** cadastrar cliente/estabelecimento fictício, vincular sistema, lançar mensalidade/vencimento, conferir ficha e realizar baixa fictícia. Conferir comprovante e proteção contra baixa duplicada.
7. **Permissões e solicitações:** verificar que cliente não acessa escritório/gerenciamento; registrar solicitação fictícia. Não esperar envio real de notificações, e-mail ou WhatsApp.
8. **Encerramento:** conferir `realNetworkCalls=0`, registrar itens aprovados e falhas. A aprovação do Gate 05 deve ser expressa e separada de autorização de publicação.

Usar exclusivamente dados fictícios. O processo em 5182 foi mantido; se precisar reiniciar posteriormente, usar `npm run homologacao:gate04` em `.incremental`. O conteúdo comercial persiste; fixtures financeiras em memória reiniciam e sessões anteriores expiram.

## Bloqueios e pendências

**Nenhum bloqueio técnico identificado nos checks executados.** Aprovação manual integral do Gate 05 pendente do proprietário. Não se repetiu a automação visual indisponível. Não foram alegadas novas medições Lighthouse/LCP/CLS ou auditoria WCAG completa; o visual aprovado foi preservado e há cobertura dirigida dos componentes.

Pendências de conteúdo já conhecidas: instaladores/APKs oficiais com versão/hash/origem, logomarcas/artes adicionais e eventual suporte MP4/WebM/WebP animado. Sem links ou produtos inventados. Testes em infraestrutura real/publicação pertencem ao Gate 06, ainda não autorizado.

**Situação final:** Gate 04 encerrado e homologado; Gate 05 tecnicamente validado e preparado para homologação final; Gate 06 não iniciado. Aguardar autorização expressa antes de qualquer etapa posterior.
