# Gate 06-B.1 — Publicação corretiva autorizada

O proprietário autorizou uma única publicação corretiva adicional, com referência de 15 créditos, e os commits/push/merge estritamente necessários. Sem terceira publicação automática. Rollback emergencial de código para o deploy anterior confirmado permanece autorizado; restauração financeira permanece proibida.

## Referências preservadas

Produção antes desta tentativa: deploy `6ada72832deef048d5d78113`, commit `b30e53e1c2750b0c53cd8716ae637d6075a4b032`, operacional em HTTPS. A `main` remota está em `8a3b6d1e2d2f6d436eefc7d9210d18eb66be08d7`, da tentativa anterior revertida no Netlify. Reconfirmados os gatilhos Git CD somente na `main`; não será feito deploy manual paralelo ou preview.

Snapshots anteriores, backup comercial de namespaces vazios e catálogo/mídias públicos permanecem em `.local-recovery` no diretório principal. O pacote corretivo local foi preservado em `gate06b-corrective-build.zip`, SHA-256 `57BCD8883045388AB77BB12DE9391D9D40AA3F4E47DDB97875DD0CBF4E3AB13C`. Manifesto `corrective-manifest.json`: `850054A9BEF68A58AB4D9624F7E5F613993D349F389B94FA2BA989EA044A41A0`.

## Correção e concorrência

O CDN pode enfraquecer o ETag HTTP da resposta comprimida. A revisão original do controle agora também é fornecida no cabeçalho **X-Site-ETag**. O cliente administrativo prioriza esse cabeçalho e envia o valor original em **If-Match**. O ETag HTTP continua disponível; a revisão do store não é inferida nem normalizada de um validador fraco.

Permanecem as validações de sessão, origem, If-Match, ETag do controle e escrita condicional no Blobs. Não há relaxamento de concorrência ou alteração no formato de dados. Os nomes comerciais continuam selecionados pelo contexto confiável de runtime e isolados por requisição.

Reaproveitados os **30 testes corretivos aprovados**, lint, tipos e build final. Não se repetiu a suíte completa. A confirmação sob compressão real é uma verificação posterior à publicação autorizada, sem necessidade de preview. A própria gravação/publicação do conteúdo oficial será usada para confirmar o fluxo; não haverá campanha fictícia ou escrita financeira de teste.

## Conteúdo e verificações

Aplicar somente a configuração já aprovada: Tá no Ponto (PWA/Google Play validada), PDV ACS, ACS Commerce com contato Solicitar demonstração e No Bolso; campanhas vazias; Windows/APK indisponíveis até release oficial. NAVIA/Radar permanecem no portfólio sem acesso externo não confirmado; ARTRAN/fé.menina não aparecem na projeção pública, preservando registros internos.

Antes de qualquer escrita comercial, comparar o controle com o estado respaldado e o catálogo com a cópia pública anterior. Gravar somente conteúdo comercial e `projects/catalog`. Não ler/exportar clientes, cobranças ou pagamentos para verificar a release. Nenhum teste de checkout, baixa, notificação ou nova funcionalidade está autorizado.

Após o deploy, conferir commit e runtime, cabeçalhos Brotli/identidade, persistência em novas leituras, produtos/links, filtros, rotas públicas/cliente/admin, recusa de acesso anônimo e ausência de informações privadas. Se houver bloqueio novo, parar e preservar evidências; nenhum terceiro deploy automático.

## Gate 06-C — roteiro do proprietário

1. Abrir https://acstech.dev.br/ em desktop/mobile e ambos os temas; conferir navegação, cases, destaques e catálogo.
2. Conferir Tá no Ponto na Google Play/PWA, PDV e No Bolso; ACS Commerce deve abrir o contato. NAVIA/Radar não devem ter botão externo ativo sem destino confirmado.
3. Conferir Windows/APKs com indisponibilidade clara, sem links de exemplo ou arquivos fictícios.
4. Entrar em `/admin` com a autenticação real existente; confirmar ACS Business Manager, módulos, projetos internos preservados e gerenciamento do site. Não utilizar PINs fictícios de localhost em produção.
5. Cadastrar uma campanha real própria, salvar, pré-visualizar, publicar, conferir na Home, editar e desativar. Confirmar mensagens de persistência e a correção do ETag.
6. Conferir área do cliente e fichas somente em leitura; não fazer pagamento/baixa/notificação para homologação. MRR, contratos e recebimentos sem data mantêm as limitações conhecidas.
7. Registrar aceite ou falhas explicitamente. A publicação técnica não constitui homologação definitiva do proprietário.

Os identificadores e resultados da execução serão documentados no relatório conclusivo local depois do único deploy, evitando um segundo push apenas para acrescentar seu próprio ID e provocar publicação redundante.
