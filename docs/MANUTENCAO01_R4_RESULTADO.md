# Manutenção 01-R4 — validação remota isolada

> **Atualização de 15/12/2026:** a segunda tentativa expressamente autorizada foi concluída com sucesso no deploy `6b213108d71293bb767ce6b9`, preservando a produção. Resultado atual e procedimento de autorização final em [MANUTENCAO01_FINALIZACAO.md](MANUTENCAO01_FINALIZACAO.md). O NO-GO abaixo permanece como histórico da primeira tentativa.

## Resultado: NO-GO, interrompido antes das gravações

Uma única tentativa de deploy isolado realizada em 14/12/2026, às aproximadamente 20:39 de Fortaleza. Artefato estático homologado reutilizado, incluindo o refinamento das renovações. Somente o empacotamento necessário da Function diagnóstica foi executado; nenhum novo build frontend, teste homologado ou automação de navegador.

- **Deploy:** `6b207e3cff9ce4cf7c893963`.
- **URL isolada:** https://6b207e3cff9ce4cf7c893963--acstech.netlify.app
- **Contexto confirmado pela API Netlify:** `deploy-preview`, estado `ready`, site esperado.
- **Manifesto do artefato:** SHA-256 `240422ed7f65b9dbbe3733246a4693ab4d2655e426aa0f144a41fc5662f9d8c6`.
- **Produção antes/depois:** `6b1ecb40cbccb3b4a68e3903`, commit `db4f1bed8b05d1aef2fef9f431b9d773448daacb`, inalterada.

## Verificações e limite da evidência

| Verificação | Resultado |
| --- | --- |
| Identidade do deploy isolado e preservação da produção | Confirmadas por leitura de metadados Netlify antes/depois. |
| Execução da Function diagnóstica no runtime remoto | Confirmada pela resposta HTTP. Não equivale a validar todas as Functions contratuais. |
| Recusa sem credencial diagnóstica temporária | HTTP 401. Autenticação administrativa/cliente original ainda não testada remotamente nesta etapa. |
| GET autenticado de isolamento, anterior a qualquer carga | **HTTP 503**, request ID `01M9VETNJQ1KJAKBAN4W8XF4D6`. |
| Persistência e CAS remotos | **Não executados**, porque o requisito de isolamento operacional Blobs não foi concluído. |
| Carga de clientes/contratos fictícios | **Não executada**. |
| Migração/dados reais/operações financeiras/notificações | **Nenhuma**. |

As guardas do adaptador recusam contexto de produção, nomes de stores sem segregação e rede para InfinitePay/Resend. Prefixo reservado: `r4-23c7d05a67b6-`; máximo de nome calculado antes do deploy: 42 bytes, abaixo de 64. O erro ocorreu ao inicializar o SDK, antes de listar ou gravar dados. Assim, não se alega prova remota concluída de persistência/isolamento dos stores, nem sucesso de CAS.

Credencial diagnóstica de alta entropia descartada ao terminar, sem registrá-la no relatório. O adaptador possui expiração automática, prevista para 14/12/2026 às 21:24 de Fortaleza. Nenhum PIN/cookie/token real foi exposto. Dados de autenticação embutidos no adaptador são exclusivamente fictícios e independentes de produção; acesso às APIs exige também a autorização temporária.

## Causa identificada e correção mínima proposta

Mensagem original: `The environment has not been configured to use Netlify Blobs. To use it manually, supply the following properties when creating a store: siteID, token`.

A falha foi introduzida pelo **adaptador diagnóstico**, que substitui `globalThis.Netlify.env` por um getter com apenas valores de teste e não fornece `NETLIFY_BLOBS_CONTEXT`.

Evidência local no artefato efetivamente empacotado:

- `.local-recovery/maintenance01-r4-isolated/functions/financial-r4.mjs:1866`: substituição do ambiente pelo adaptador.
- Mesmo arquivo, `:68`: `getEnvironment()` do SDK prioriza `globalThis.Netlify.env`.
- Mesmo arquivo, `:176`: o Blobs procura `NETLIFY_BLOBS_CONTEXT` nesse ambiente quando não há contexto global alternativo.
- SDK instalado: `@netlify/runtime-utils/dist/main.js` e `@netlify/blobs/dist/chunk-FWVYH726.js` confirmam esse caminho.

O getter restrito retorna `undefined` para essa chave; a exceção remota confirma que o SDK não conseguiu obter o contexto necessário por outra via. Isso não demonstra um defeito no CAS contratual nem ausência de credenciais de Blobs na produção.

**Proposta não implementada:** no adaptador isolado, preservar a consulta ao contexto nativo de Blobs e os métodos de ambiente necessários, sobrescrevendo somente as configurações fictícias autorizadas. Não injetar token de acesso pessoal no runtime, não ampliar o acesso a stores e não revelar o conteúdo do contexto. Validar primeiro o GET de isolamento e somente depois executar carga fictícia e os testes já planejados. Se o contexto nativo também estiver ausente, parar e apresentar essa evidência, sem presumir solução por credencial de produção.

Nenhuma alteração do código funcional/visual homologado foi feita. Nenhuma correção adicional de adaptador, configuração remota ou segundo deploy foi executada após o erro. Novo deploy isolado e retomada dos testes dependem de autorização expressa.

## Evidências preservadas

- `.local-recovery/maintenance01-r4-result.json`: metadados, hashes, resultado sanitizado, request ID e confirmação da produção.
- `.local-recovery/maintenance01-r4-isolated/`: artefato isolado e arquivos estáticos reaproveitados.
- `.local-recovery/maintenance01-r4-remote.mjs`: executor com trava de evidência existente para impedir nova tentativa automática.

O relatório da 01-R3 e os 13 testes locais continuam válidos para o ambiente testado. O aceite 88/88 permanece congelado e não é substituído por um aceite de infraestrutura remota.

## Caminho simplificado até a publicação dos três clientes

1. Autorizar a correção mínima do adaptador e uma nova tentativa isolada. Concluir runtime, persistência, CAS, autorização e bloqueio financeiro antes de considerar publicação.
2. Em etapa posterior autorizada, obter backup restrito do cadastro e financeiro dos **três clientes informados pelo proprietário**, com hashes/revisões e guarda segura. Nenhum dado desses clientes foi consultado nesta rodada.
3. Fazer dry-run por cliente: preservar IDs, valores, pagamentos, comprovantes e links existentes; não inferir contratos; conferir os avisos e bloquear inconsistências. A ferramenta atual é deliberadamente limitada a dados fictícios e não executa migração real.
4. Aprovar janela controlada para a transição dos escritores e conciliação de retornos financeiros. Revalidar a origem, criar os documentos por condição de inexistência e conferir cada cliente antes de ativar a fonte autoritativa; não apagar o legado. Detalhar o tratamento dos callbacks antes do corte, sem presumir garantias de reenvio do provedor.
5. Somente com autorização de publicação, configurar a ativação por contexto, consolidar o código aprovado e publicar uma única versão. Após novas escritas autoritativas, rollback exige reconciliação dos dados: restaurar apenas o deploy anterior não é suficiente.

**Aguardar autorização do proprietário. Não iniciar 01-R5, migração real ou publicação definitiva.**
