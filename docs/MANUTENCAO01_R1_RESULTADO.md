# Manutenção Evolutiva 01-R1 — candidata local

14/12/2026. Homologação anterior: 10/30 aprovados, 20/30 reprovados, NO-GO para publicação. A paginação mantém seu aceite independente de 8/8. Esta entrega aguarda novo aceite funcional do proprietário.

## Diagnóstico e correções

- **Formulário descartado na atualização:** `BusinessManager.tsx` limpava os dados ao atualizar, inclusive no evento de foco. Isso desmontava `ContractManager`, descartando edição/prévia. Agora conserva os componentes durante atualização válida, ignora respostas antigas e remove dados em HTTP 401. O callback administrativo também passou a ter identidade estável.
- **Sessão:** respostas transitórias de erro eram tratadas como perda de autenticação em `Admin.tsx` e `AdminClients.tsx`. Agora a tela oferece nova verificação sem afirmar expiração; HTTP 401 continua exigindo autenticação. A chave aleatória do simulador também invalidava sessões a cada reinício: ela passou a persistir exclusivamente em arquivo local privado, fora do diretório servido. Cookies HttpOnly/Secure/SameSite=Strict, duração de sete dias, assinaturas e permissões originais foram preservados. Não foi comprovada expiração real a cada mudança de rota; os casos acima são distintos.
- **Geração indevidamente condicionada ao reajuste:** `contractModel.ts` descartava parcelas novas cujo vencimento fosse anterior à vigência do novo valor. A geração agora respeita prazo e elegibilidade, usando a tarifa vigente em cada vencimento, independentemente da vigência do reajuste solicitado.
- **Valor programado versus vigente:** nova programação é registrada mesmo quando o valor solicitado coincide com o último valor programado. Edição exclusiva do prazo mantém as tarifas. O histórico compara o valor vigente com o solicitado.
- **Entrada monetária:** preserva o texto digitado, incluindo `149,90`, e converte para centavos somente ao montar o comando. Mantida a validação no servidor. A antiga conversão a cada tecla foi substituída; não se presume que explique todos os itens reprovados.
- **Confirmação:** trava síncrona contra duplicidade, prévia vinculada à revisão, erros dentro do modal, sucesso somente após resposta persistida e atualização do card. Falha posterior de releitura informa que a gravação ocorreu, evitando reenvio indevido.

## Experiência e regras preservadas

Formulário organizado em identificação, valor, período e motivo; atalhos 3/6/12/24/36, personalizado e indeterminado; encerramento, último vencimento e aviso de renovação separados da vigência. Prévia executiva com valores, duração, contagens, recebidos, saldo, impacto e detalhamento expansível. Confirmação e retorno ficam em rodapé acessível. Zero impacto imediato não impede uma alteração contratual válida.

Cards mostram mensalidade vigente, programação futura, período, situação e resumo. Dashboard apresenta avisos internos de renovação com dois meses civis de antecedência; até 30 dias é explicitamente um subconjunto. Não há renovação automática nem notificações externas.

Pagas, parciais, vencidas e com checkout emitido/reservado/desconhecido continuam protegidas. Redução não exclui cobranças. Vinculação legada mantém identificadores e valores; duplicidades/ausências históricas impedem total presumido. Ficha financeira recebeu alinhamento por CSS e Compartilhar usa o mesmo botão azul de Dar baixa. Ordenação, filtros e paginação não foram alterados.

No cenário textual de 3 para 6 parcelas com vigência em 14/06/2027 e último vencimento em 10/06/2027: três parcelas adicionais são geradas pela tarifa de R$ 90,00, total R$ 540,00; nenhuma é reajustada antes da vigência. A solicitação de R$ 149,90 fica programada. Com vigência imediata, os totais usam os novos valores somente onde elegíveis, preservando os históricos.

## Evidências

- **50 testes dirigidos únicos aprovados** em dez arquivos: motor contratual (15), armazenamento/CAS (6), cenários R1/calendário (5), modal (1), interface integrada ao motor/CAS fictício (3), Business Manager (9), paginação/ficha/cliente (10) e cadastro administrativo (1). Reexecuções dos testes afetados não são contadas novamente.
- Fluxos DOM integrados: digitação por caracteres de `149,90`, 3→6, prévia, confirmação, atualização, remontagem/releitura, falha de persistência sem sucesso e navegação com expiração. Esses testes não são apresentados como navegador real.
- **Navegador real, janela exclusiva localhost:** login com PIN fictício; alteração de R$ 149,90 para R$ 139,90 no contrato `R1 - Fluxo 3 meses FICTICIO`; prévia; confirmação; mensagem de sucesso; card atualizado; recarregamento conservou valor e sessão. Navegação Contratos → Dashboard → Financeiro → Gerenciamento do Site sem novo login; avisos de renovação visíveis. Conferência desktop clara e viewport responsivo de 360 px clara/escura, incluindo cards, formulário e rodapé. As tentativas iniciais instáveis não foram contadas como aprovações.
- Endpoints locais: autenticação administrativa, cliente recusado na API administrativa, cookie adulterado recusado, idempotência, revisão obsoleta HTTP 409 sem gravação, persistência contratual e sessão após reinício. Evidência sanitizada: `.local-recovery/contracts-r1-http-result.json`. A credencial temporária de conferência foi removida ao terminar.
- Tipos, lint e build local aprovados. Os últimos ajustes de tratamento transitório de sessão foram testados e incluídos no build final. A faixa amarela de segurança recebeu ajuste apenas no simulador para não cobrir o modal móvel.
- Comparação estrutural: **165 registros e dois contratos anteriores à R1 preservados integralmente**. Quatro arquivos de paginação mantêm os hashes registrados; a ficha recebeu somente a importação de CSS nesta rodada, sem mudar ordenação ou filtros. Regressão da paginação: 10/10.
- Auditoria final: `realNetworkCalls=0`, `simulatedCheckout=0`, `simulatedVerification=0`, `suppressedNotifications=0`, `blockedOutbound=0`. Nenhum serviço financeiro ou registro real foi acessado.

## Acesso e roteiro

http://localhost:5182/admin/contratos — administrador fictício: **654321**. Cliente Aurora: **85900000001**, PIN **1234**.

1. Navegar pelos módulos e recarregar sem novo login; testar Sair ao terminar.
2. Em `R1 - Ampliar 3 para 6 FICTICIO`, editar R$ 90,00 para R$ 149,90, manter ou programar vigência, selecionar 6 meses, informar motivo, visualizar impacto e confirmar. Conferir card, histórico e ficha financeira.
3. Em `R1 - Reduzir 12 para 6 FICTICIO`, alterar somente duração. Conferir que cobranças existentes continuam cadastradas, separadas do novo total quando fora do prazo.
4. Usar `R1 - Recorrente FICTICIO` e conferir horizonte explícito, sem encerramento/renovação fictícios. Conferir os contratos de renovação próxima e encerrado no Dashboard.
5. Conferir proteções e vínculo manual nas cobranças fictícias legadas; não há declaração de checkout livre quando desconhecido. Testar temas, celular, alinhamento financeiro e paginação preservada.

## Arquivos e limites

Principais: `src/components/ContractManager.tsx`, `ContractRenewals.tsx`, `src/data/contractModel.ts`, `src/pages/BusinessManager.tsx`, `Admin.tsx`, `AdminClients.tsx`, `src/styles/contract-manager.css`, `financial-alignment.css`, `ClientFinancialProfile.tsx` (importação de CSS), `ReceiptShare.tsx` (classe visual), `scripts/homologacao.mjs`, `contract-ledger.mjs` (resumo da prévia), `contract-ledger.d.mts` e testes dirigidos. Cópia anterior em `.local-recovery/mensalidades11-pre-r1`; demais candidatas e worktrees preservadas.

Backend contratual e coordenação financeira continuam **exclusivamente no simulador local**. Não foi iniciada adaptação para Netlify nem migração real. Fontes externas ficam bloqueadas pela CSP do simulador e usam fallback; a conferência visual não substitui o aceite do proprietário. O alinhamento completo da ficha financeira nos dispositivos do proprietário permanece no roteiro manual.

Baseline Git mantida em `db4f1be`, branch `feat/site-acs-evolucao-incremental`. Nenhum commit, push, merge, deploy ou alteração de produção. Produção de referência preservada: deploy `6b1ecb40cbccb3b4a68e3903` informado pelo proprietário; não foi necessário consultá-la nesta rodada.

**GO para nova homologação local. NO-GO para publicação: aguardar aceite funcional e autorização expressa para a etapa posterior.**
