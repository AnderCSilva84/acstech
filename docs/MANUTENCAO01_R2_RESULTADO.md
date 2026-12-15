# Manutenção 01-R2 — refinamentos visuais

## Aceite registrado

O proprietário homologou funcionalmente a candidata **01-R1 em 14/12/2026: 51/51 aprovados, zero reprovados, zero pendentes, 100%**. Esse aceite está registrado também em `HISTORICO_GATES.md`. A 01-R2 aguarda homologação exclusivamente dos dois refinamentos visuais abaixo.

## Alterações

- `InstitutionalLogo.tsx` e `institutional-logo.css`: reutilização do PNG oficial intacto, com variante de renderização em tons claros/azuis para o modo escuro. Transformação progressiva de canais, sem inversão, com alfa preservado. O tema claro usa o arquivo original sem filtro. Mesmas dimensões e proporções; sem nova rasterização ou fundo branco. Aplicação unificada no cabeçalho, rodapé e marca do Business Manager, por `Layout.tsx` e `BusinessManager.tsx`.
- `PaymentSettlementDialog.tsx` e `payment-settlement.css`: apresentação isolada do modal de baixa, com cabeçalho/ícone/fechamento, identificação do cliente e cobrança, valor destacado, data estilizada, opções selecionáveis com ícones, destaque da seleção e ações Cancelar/Confirmar baixa. Modal centralizado, corpo com rolagem quando necessária e ações acessíveis em desktop/mobile; temas claro/escuro.
- `AdminClients.tsx`: substituição somente do JSX do modal pelo componente visual. O handler `settle` continua textualmente idêntico à referência R1. Data padrão, nomes dos campos, valores, endpoint, payload, confirmações, tratamento de falha e geração de comprovantes foram preservados. Modalidades originais: **PIX, Dinheiro, Transferência, Cartão, Outro**; nenhuma selecionada automaticamente.
- `scripts/homologacao.mjs`: a margem local já existente para a faixa amarela de segurança foi estendida ao novo modal. Não há alteração de armazenamento ou integração.

## Validação

- **5 testes dirigidos aprovados**: alternância de tema com reutilização da imagem original; modalidades e seleção obrigatória; seleção exclusiva; cancelamento/fechamento sem submissão; data e FormData preservados; botões bloqueados durante processamento; falha exibida; confirmação simulada pelo fluxo administrativo existente.
- Lint, tipos e build local aprovados. A suíte completa da R1 não foi repetida. Testes: `InstitutionalLogo.test.tsx`, `PaymentSettlementDialog.test.tsx` e `AdminClients.test.tsx` (adaptado à apresentação por opções).
- Comparação de integridade: PNG oficial idêntico em SHA-256; handler financeiro idêntico; estado persistido fictício idêntico à referência R1. Nenhuma baixa real ou alteração de dados reais.
- Conferência visual no navegador local: logomarca clara/escura; modal, ausência de seleção inicial, destaque da opção e cancelamento. Confirmação validada somente por simulação de teste, sem gravar pagamentos no ledger da candidata.
- Desktop claro/escuro inspecionado; viewport de 360 px mostrou cabeçalho, identificação, valor, data e rodapé adaptados. A inspeção adicional da navegação pelas opções no mobile foi interrompida: a revisão automática da ferramenta não pôde concluir a autorização por limite de uso. Não se declara essa interação mobile aprovada; fica para conferência manual do proprietário.
- Na retomada, Home local respondeu HTTP 200. Auditoria: checkout simulado, verificação simulada, notificações suprimidas, saídas bloqueadas e chamadas reais, todos em zero. Não foram repetidos testes ou builds já aprovados.

## Preservação e acesso

Referência recuperável dos arquivos substituídos e estado anterior: `.local-recovery/mensalidades11-r1-homologada`. Demais arquivos e testes funcionais da candidata R1 mantidos. Nenhuma alteração de regras financeiras, contratos, histórico, indicadores, paginação, autenticação ou permissões. Nenhuma adaptação para Netlify, migração, commit, push ou deploy.

- Candidata: **http://localhost:5182/**.
- Ficha fictícia: **http://localhost:5182/admin/clientes?cliente=demo-a**.
- PIN administrativo fictício: **654321**.
- Homologação: alternar claro/escuro no cabeçalho e conferir a marca também no rodapé e Business Manager; abrir Dar baixa numa cobrança fictícia, conferir data/valor, selecionar modalidades, testar Cancelar e fechamento; conferir desktop e celular. O proprietário deve avaliar somente esses dois refinamentos.

**Situação: candidata local entregue; aguardando aceite visual 01-R2. Produção preservada.**
