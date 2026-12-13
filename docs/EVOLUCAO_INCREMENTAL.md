# Candidata incremental — Missão 01

> Gate 06-A.1: contexto dos stores e metadados do domínio saneados sem alteração visual/financeira. Manifesto, diferenças e GO/NO-GO em `GATE06A1_SANEAMENTO.md`. Artefatos homologados anteriores preservados; Gate 06-B não iniciado.

> Atualização: **Gates 05 e 05.1 integralmente homologados, 18/18 consolidado e 5/5 administrativo**. Gate 06-A autorizado somente para preparação, com pacote identificado e bloqueios em `GATE06A_PREPARACAO.md`. Nenhuma publicação autorizada; Gate 06-B não iniciado. Os registros abaixo são históricos.

> Situação de encerramento: central do Gate 05.1 aprovada pelo proprietário como **“PERFEITO”**. Ver `ENCERRAMENTO_GATE051.md` para cobertura e pendências de confirmação individual. `PLANEJAMENTO_GATE06.md` apresenta objetivos, riscos, aceite e rollback; Gate 06 não autorizado e não iniciado. Os registros anteriores abaixo são históricos.

> Gate 05.1: ACS Business Manager implementado e disponível em **http://localhost:5182/admin**, aguardando homologação expressa. Gate 05 teve aprovação manual parcial (13/18), motivando esta correção administrativa. Relatório atual: `GATE051_BUSINESS_MANAGER.md`. Reinício da candidata atual: `npm run homologacao:gate051`; builds anteriores preservados. Gate 06 não autorizado.

> Situação em 12/12/2026: Gate 04 integralmente homologado, incluindo Gate 04.1 (8/8, sem ressalvas). Gate 05 autorizado e validado tecnicamente, aguardando homologação final. Candidata atual: **http://localhost:5182/**; 5181 é a referência anterior. Histórico em `HISTORICO_GATES.md`; resultados/roteiro em `GATE05_HOMOLOGACAO.md`. Abaixo permanece o registro histórico da primeira candidata; seus comandos de build não devem sobrescrever a referência durante a missão.

## Preservação e baseline

A consulta somente de leitura ao Netlify confirmou o deploy publicado `6ada72832deef048d5d78113`, contexto `production`, branch `main`, commit `b30e53e1c2750b0c53cd8716ae637d6075a4b032`.

Fonte: https://app.netlify.com/projects/acstech/deploys/6ada72832deef048d5d78113

A branch `feat/site-acs-evolucao-incremental` foi criada diretamente desse commit no worktree `C:/Users/ander/projetos/acsite/.incremental`. O diretório principal continua na branch `feat/site-acs-downloads`, com suas alterações e arquivos intactos. Nenhum reset, clean, stash, merge, push ou deploy foi executado.

Antes da criação do worktree foram preservados no diretório principal os arquivos `.local-recovery/missao01-before-incremental.zip`, `.local-recovery/missao01-before-incremental.patch` e `.local-recovery/missao01-before-incremental-status.txt`. Os snapshots e documentos anteriores continuam no lugar. O ZIP contém as fontes, funções, scripts, assets, documentos e configurações selecionados; não contém `.env` ou banco de produção.

## Implementação

Somente a página Home recebeu dois componentes adicionais: `PromotionCarousel` e `SoftwareCenter`. O HTML original da Home permanece; menu, logomarca, rotas, tipografia, portfólio, arquivos CSS originais, escritório, área do cliente e funções Netlify permanecem iguais ao commit publicado.

O banner usa os três produtos e links confirmados anteriormente: PDV ACS, Tá no Ponto e No Bolso. Possui controles manuais, rotação a cada 6,5 segundos, pausa explícita e suspensão com foco, ponteiro, aba oculta ou preferência por movimento reduzido. O CSS adicional usa exclusivamente classes `incremental-*` e tokens do site original; nenhum estilo da candidata rejeitada é importado.

O catálogo está em `src/data/softwareCatalog.ts`. Cada sistema contém nome, descrição, identificador de ícone vetorial, caminho opcional para ícone oficial e distribuições. As categorias são Windows, Android/APK, Google Play e Web. Somente as três distribuições Web confirmadas estão cadastradas. Não foram criados instaladores, APKs, versões, hashes ou links da Play fictícios.

Para cadastrar um arquivo Windows/APK, é obrigatório obter o arquivo do responsável oficial, identificar a versão real, calcular SHA-256 sobre o arquivo final e registrar a página de origem oficial e o endereço HTTPS de distribuição. A estrutura exige `version`, `sha256`, `officialSource` e `url`; o componente não libera links sem metadados válidos. O hash é apresentado ao usuário para conferência, sem alegar verificação automática do arquivo baixado. A validação de formato dos metadados não substitui a confirmação humana da origem e do conteúdo do arquivo.

Exemplo de cálculo sobre um arquivo real no PowerShell: `Get-FileHash -Algorithm SHA256 -LiteralPath 'caminho-do-arquivo-oficial'`. Não cadastrar placeholders como se fossem releases.

Google Play aceita somente URLs HTTPS em `play.google.com`; aguarda um link oficial confirmado. Web mantém os endereços já aprovados. Versão não é exibida quando não informada. As categorias sem distribuição apresentam um estado curto de indisponibilidade.

## Homologação

Nova candidata: **http://localhost:5181/**. Central: **http://localhost:5181/#downloads**. Instruções: **http://localhost:5181/__homolog**.

A candidata rejeitada e seu ambiente continuam preservados em `http://localhost:5180/` enquanto o respectivo processo estiver ativo. Os dois ambientes não compartilham armazenamento em memória.

| Área | Endereço | Dados fictícios |
| --- | --- | --- |
| Projetos administrativos | `/admin` | PIN `654321` |
| Clientes e financeiro | `/admin/clientes` | PIN `654321` |
| Cliente Aurora | `/cliente` | Telefone `85900000001`, PIN `1234` |
| Cliente Boreal | `/cliente` | Telefone `85900000002`, PIN `5678` |

Cada cliente começa com estabelecimento fictício, sistema vinculado e três mensalidades de R$ 99,00, de janeiro a março de 2027. Os valores são somente fixtures e não ofertas comerciais. Usar exclusivamente dados inventados.

O harness anterior foi reaproveitado e adaptado aos contratos das funções da baseline, sem modificá-las. Usa Blobs substituído por armazenamento em memória, segredos aleatórios locais e interceptação fechada de `fetch`. Checkout e verificação InfinitePay são simulados; não há referência à implementação real de rede nas funções carregadas pelo harness. Não carrega `.env` ou credenciais de produção. Saídas desconhecidas são recusadas; e-mails ficam sem provedor configurado. CSP e bloqueio de links externos preservam a navegação local segura.

O servidor escuta somente loopback, não serve fontes/snapshots e não permite execução com contexto de deploy ou `NODE_ENV=production`. Os scripts locais não são importados pelo site ou por funções publicadas e não entram no bundle público.

Para reiniciar a nova candidata, executar **dentro de `.incremental`**: `npm run homologacao`. Isso apaga somente os dados fictícios em memória desse processo. Após mudanças de interface, gerar antes `npm run build`. As dependências existentes no diretório pai foram reaproveitadas, sem nova instalação ou alteração de versões.

## Validação

- `npm run lint`: aprovado.
- `npm run build`: aprovado.
- `npm run test:run`: 28 testes em 12 arquivos aprovados. A contagem parte da baseline publicada, sem incluir testes exclusivos da candidata rejeitada.
- `npm run homologacao:check`: nove cenários aprovados, executando os handlers originais com transporte e armazenamento simulados: autenticação, isolamento, cadastro PJ/estabelecimento/sistema, cobrança, checkout/cancelamento/retorno, recibos, baixa manual, solicitações e bloqueio de saídas externas.
- `node scripts/homolog-smoke.mjs`: conferência HTTP das rotas, assets atualizados, CSP, acesso administrativo por cookie e base fictícia limpa; confirma arquivos protegidos idênticos à baseline, recusa do simulador em produção e ausência do simulador no bundle.
- Nenhuma cobrança, notificação ou alteração de dados reais realizada.

A conferência visual desktop/mobile, dos dois temas e das transições fica para o proprietário, conforme orientação de evitar novas tentativas da automação visual indisponível. Os testes de filtros, acessibilidade e movimento não substituem essa homologação. O catálogo público incluído no commit foi usado na prévia; conteúdo e mídias dinâmicos armazenados em produção não foram importados.

Pendências de conteúdo: instaladores/APKs oficiais, respectivas versões e hashes, ícones oficiais dos produtos e links da Google Play. Os vetores temporários não alteram a logomarca da ACS.
