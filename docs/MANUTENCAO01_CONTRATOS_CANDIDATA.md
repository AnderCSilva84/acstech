# Gestão de Mensalidades 1.1 — candidata integrada local

> A primeira candidata foi reprovada parcialmente pelo proprietário (10/30). A correção local posterior está documentada em [MANUTENCAO01_R1_RESULTADO.md](MANUTENCAO01_R1_RESULTADO.md). O texto abaixo permanece como histórico da rodada anterior.

## Atualização de continuidade — 14/12/2026

Paginação homologada pelo proprietário: **8/8, sem ressalvas**, incluindo ordenação e filtros. Aceite registrado em `HOMOLOGACAO_PAGINACAO_14-12-2026.md`; os cinco arquivos de paginação permanecem com os hashes preservados. Este aceite não presume aprovação dos contratos.

A persistência local agora utiliza `scripts/contract-cas-store.mjs`: trava exclusiva, comparação da revisão persistida e substituição atômica, inclusive entre instâncias independentes. Falhas e conflitos não publicam alterações parciais. Operações sem mudança não invalidam a revisão. Existe adaptador de protocolo para um store Blobs explicitamente fornecido, usando `onlyIfNew`/`onlyIfMatch`, testado com substituto isolado; ele não inicializa nem acessa stores reais e ainda não integra as Functions de produção.

O total previsto considera os valores originais das parcelas já pagas ou protegidas. Parcelas históricas ausentes ou competências ambíguas impedem apresentar um total presumido; cobranças existentes fora do prazo reduzido são informadas separadamente e preservadas. O provedor fictício também persiste suas sessões: reiniciar e reutilizar um link não emite outro checkout.

Validação adicional: **6 novos testes dirigidos aprovados**, cobrindo CAS entre instâncias, trava, protocolo Blobs, revisões inválidas, operações sem mudança e totais com histórico incompleto. Regressões diretamente afetadas do motor e do modal aprovadas; lint, tipos e build local verificados, sem repetir a suíte completa. Evidência HTTP em `.local-recovery/contracts-cas-live-result.json`: contrato e link persistiram após reinício, zero novas emissões na reutilização e `realNetworkCalls=0`.

Há dois contratos fictícios de conferência, Aurora e Boreal. A candidata permanece exclusivamente local: a coordenação persistente de todas as rotas financeiras no runtime de produção e qualquer migração real continuam pendentes, sem alteração de handlers financeiros publicados. As observações anteriores abaixo descrevem a primeira rodada; a proteção CAS local e o adaptador de protocolo acima complementam aquela entrega.

14/12/2026. Baseline preservada: commit `db4f1be`, deploy `6b1ecb40cbccb3b4a68e3903`. Nenhum commit, push, merge, deploy, migração ou operação externa executado nesta manutenção. Worktrees, paginação, relatórios e demais alterações locais mantidos.

## Entrega implementada

- Cadastro explícito de contratos por cliente, estabelecimento e sistema, com plano opcional, valor em centavos, início, primeiro vencimento, modalidade fixa/recorrente, quantidade, situação e histórico. Múltiplos contratos são permitidos no mesmo estabelecimento; nenhum contrato é criado por inferência do nome do sistema.
- Modal de edição com valor atual/novo, vigência, motivo, seleção independente de alteração de valor, prazo, atalhos 3/6/12/24/36 meses e quantidade personalizada até 600. Previsão do último vencimento e total calculado pelas tarifas vigentes em cada parcela; prazo indefinido não recebe total fictício.
- Prévia obrigatória no fluxo visual antes de confirmar, com parcelas alteradas/criadas/vinculadas/preservadas, vencimentos, valores anteriores/novos e motivos. A confirmação usa revisão global; mudança concorrente exige refazer a prévia. Operação repetida usa ID e conteúdo canônico para não duplicar cobrança/histórico.
- Tarifas versionadas por vigência. Edição de duração pode preservar integralmente tarifas já agendadas. Redução de prazo encerra somente a geração pretendida: não exclui nem cancela cobranças existentes fora do novo prazo.
- Novas parcelas têm vínculo contratual e identificador determinístico por contrato/competência, numeração e valor calculado pela tarifa daquela data. A recorrência não aciona o provedor: materialização por horizonte explícito, com botão de gerar próximas parcelas.
- Cobranças pagas, vencidas, parcialmente pagas, anteriores à vigência e com checkout emitido/reservado/desconhecido são preservadas. A mensalidade atual só muda quando explicitamente incluída e integralmente elegível.
- Histórico com data/hora, vigência, motivo, administrador identificado como sessão administrativa existente (o PIN atual não fornece usuário nominal), valores, diferença, prazo e detalhes das parcelas afetadas. Consulta pelo card do contrato.
- Indicadores preservam competência mensal, recebidos, pendências e inadimplência; mensalidades futuras têm indicador separado. Um vínculo contratual explícito identifica mensalidade mesmo quando a descrição legada não tem esse termo. Paginação de 10 registros permanece administrativa e na área do cliente.

## Compatibilidade legada e simulação de migração

Registros legados continuam nos mesmos identificadores. No cadastro, marcar “contrato legado declarado, sem gerar cobranças”; informar os dados conhecidos, sem presumir duração. Isso não cria parcelas. Depois selecionar manualmente cobranças em “Vincular cobranças legadas”, conferir a prévia e confirmar. O vínculo acrescenta `contractId`, mantendo valor, data, estado, transação, recibo e pagamentos.

Prévia é uma simulação sem persistência, com revisão e relatório de impacto. Confirmação é idempotente. A geração posterior verifica competências já vinculadas para não recriar parcelas. Não existe migração automática de clientes ou contratos reais.

Estratégia para eventual migração real, ainda não executável nesta candidata: inventário autorizado de chaves selecionadas, associação explicitamente conferida, manifesto de antes/depois, revisão/CAS, IDs de operação e aplicação em lote controlado. Recuperação deve desfazer somente vínculos/metadados da operação quando ainda coincidirem com o estado esperado; nunca restaurar snapshot financeiro sobre pagamentos posteriores. Mudanças de valores exigem novo evento de ajuste, não apagamento do histórico. Nenhuma migração em produção está autorizada.

## Persistência e checkout: limites importantes

**A implementação de persistência e dos endpoints contratuais é local no simulador. Não é um backend contratual pronto para deploy no Netlify.** O adaptador `scripts/contract-ledger.mjs` usa arquivo único e substituição atômica para registros financeiros fictícios, contratos, histórico e operações concluídas. Uma fila serializa requisições e a revisão detecta prévias obsoletas. Em falha de escrita, o estado visível anterior é preservado. Há comprovação de releitura após reiniciar o processo.

O endpoint local `/api/portal/contracts` reutiliza a sessão administrativa, valida origem nas escritas e não existe na produção. O simulador aplica a mesma coordenação às rotas financeiras existentes, sem editar os handlers originais de checkout/webhook. Antes de publicação real, será necessário implementar e validar adaptador persistente compartilhado entre Netlify Functions, com CAS e coordenação distribuída de todas as rotas financeiras afetadas; fila em memória/arquivo local não deve ser copiada para serverless como solução de produção.

No checkout simulado, a reserva de emissão e o valor são persistidos antes de chamar o provedor fictício. A URL/resposta é registrada após a emissão. Repetição reutiliza o link registrado; reserva sem conclusão bloqueia reemissão e edição, inclusive se a persistência posterior à resposta falhar. Cobrança legada sem registro continua classificada como desconhecida. Pagamentos do link antigo só são conciliados com o valor original mantido na cobrança.

A [documentação oficial InfinitePay](https://www.infinitepay.io/checkout-documentacao) informa que não há consulta de link apenas por `order_nsu` nem cancelamento de link criado pela API; links antigos sem expiração podem continuar válidos. `/payment_check` exige dados da transação. Portanto, a candidata não declara links desconhecidos como livres nem tenta invalidá-los. Não se adicionaram condições comerciais, credenciais, API Key ou opções de expiração ao provedor.

## Evidências técnicas

**34 testes dirigidos únicos aprovados**, sem suíte geral: 15 de contrato/calendário/legados/proteções/idempotência/concorrência/falhas; 1 do modal e confirmação; 9 de paginação; 9 dos indicadores. Incluem aumento/redução, vigência futura, atual elegível, prazo maior/menor, recorrência, múltiplos sistemas/estabelecimentos, pagos/parciais, checkout desconhecido e falha após resposta simulada do provedor. Expectativas afetadas por refinamentos foram corrigidas e reexecutadas pontualmente. Tipos, lint e build aprovados; o aviso anterior de Fast Refresh da paginação foi eliminado separando o hook.

Integração HTTP somente em localhost: acesso anônimo 401; prévia sem gravação; criação e confirmação duplicada sem duplicação; vínculo legado preservado; link simulado rastreado e reutilizado; aumento aplicado somente às duas parcelas elegíveis; pagamento pelo link anterior liquidou apenas os R$ 100,00 originais; pagamento e transação permaneceram preservados após redução posterior. Reinício manteve contrato, quatro eventos históricos e cobrança paga. Evidência em `.local-recovery/contracts11-http-result.json`.

Auditoria desse ciclo: `simulatedCheckout=1`, `simulatedVerification=1`, `realNetworkCalls=0`, sem notificações. Após reinício, contadores de processo reiniciam; a evidência anterior está preservada. Não foram consultados nem alterados dados reais.

## Homologação local

- URL: **http://localhost:5182/**; contratos em `/admin/contratos`, dashboard em `/admin`, fichas em `/admin/clientes`.
- Admin fictício: PIN **654321**.
- Aurora: telefone **85900000001**, PIN **1234**; Boreal: **85900000002**, PIN **5678**.
- Há 36 cobranças legadas fictícias por cliente e um contrato fictício de teste na Aurora, com histórico e uma parcela paga simuladamente. Novas parcelas do contrato também aparecem na ficha e na área do cliente.
- Cadastrar outro contrato: selecionar estabelecimento explicitamente, informar sistema/valor, escolher prazo e vencimento, conferir impacto e confirmar. Testar edição somente de prazo e edição de valor com vigência futura separadamente.
- Cadastrar um contrato legado marcado sem gerar: conferir que não surgem novas cobranças, selecionar cobranças legadas, visualizar impacto e confirmar o vínculo. Valores com checkout desconhecido continuam bloqueados.
- Testar paginação/filtros, histórico, temas claro/escuro e layout mobile. A conferência visual específica desta evolução fica para o proprietário; testes DOM/CSS não substituem esse aceite.
- Persistência fictícia: `.local-recovery/mensalidades11-ledger/state.json`. Build: `.local-recovery/mensalidades11-build/static`. Reinício: `node scripts/homologacao.mjs --port=5182 --mensalidades11 --commercial-only`.

Principais arquivos: `src/data/contractModel.ts`, `src/components/ContractManager.tsx`, `ClientContracts.tsx`, `BusinessManager.tsx`, `businessMetrics.ts`, estilos e testes específicos; `scripts/contract-ledger.mjs` e extensão do simulador. Arquivos da paginação preservados, com hook em `useRecordPage.ts`. Nenhum arquivo de integração financeira de produção foi modificado.

**Situação: GO para homologação local integrada; NO-GO para publicação direta/migração real.** Próxima etapa depende do aceite do proprietário e de autorização expressa para qualquer publicação ou operação real, além da adaptação distribuída descrita acima.
