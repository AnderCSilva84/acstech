# Hotfix 01 — R1 corretiva local

A rodada anterior foi reprovada pelo proprietário: 3/8 aprovados, 5/8 reprovados. As duas cobranças HOTFIX anteriores retornaram elegíveis na leitura técnica desta rodada (sem contrato e checkout `none`); não foi reproduzida nelas a recusa relatada. O bloqueio de vínculo contratual existia e foi removido em favor da supressão persistente. O ambiente anterior misturava exemplos com outras parcelas; a R1 possui um cliente fictício exclusivo e exemplos conferidos individualmente.

Exclusão de aberta/vencida, inclusive contratual, gera `excludedCharges` com cliente, contrato quando existente, vencimento, data e motivo. O marcador, a remoção e o histórico são gravados no mesmo documento CAS. Geração/ampliação respeita o marcador por ID e competência contratual; o resumo não volta a projetar o valor excluído. Contrato/vínculo ambíguo continua protegido. APIs e prévia frontend recebem os marcadores existentes. O legado não é apagado.

Legado desconhecido sem outros sinais: conferência individual documentada no painel/suporte InfinitePay, registro da declaração e confirmação final de exclusão no mesmo fluxo, com releitura da revisão. Não basta ausência de registro local. Checkout emitido/reservado ou com sinais, pagamentos/comprovantes e valores parciais permanecem protegidos. A aplicação não consulta nem invalida links reais automaticamente.

20 testes dirigidos aprovados (19 regras/concorrência/falha/supressão e um teste de API). Um teste novo precisou completar o cadastro fictício requerido pelo motor antes de passar. Lint dos módulos afetados e tipos financeiro/frontend aprovados; um build local R1. Releitura pelo endpoint local e armazenamento confirmou exclusão de uma cobrança descartável, com histórico e marcador persistidos. Sem navegador automatizado.

## Homologação manual

http://localhost:5182/admin/clientes?cliente=936379d5-ac34-47c8-ab86-a1f2538103c9 — PIN fictício `654321`. Cliente **HOTFIX R1 - FICTICIO**:

1. `R1 01 - CANCELAR`: solicitar exclusão e cancelar; deve permanecer.
2. `R1 02 - EXCLUIR ABERTA` e `R1 03 - EXCLUIR VENCIDA`: informar motivo, confirmar e recarregar.
3. `R1 04 - LEGADO`: confirmar conferência e informar evidência fictícia de ao menos 15 caracteres; seguir até a confirmação final de exclusão. Cancelar nessa confirmação mantém a cobrança regularizada, com histórico da conferência.
4. `Mensalidade R1 05 - PARCELA CONTRATUAL EXCLUIVEL`: excluir uma parcela; ampliar o contrato e conferir que a mesma competência não reaparece.
5. Conferir bloqueio de pagas/parciais/checkout nas parcelas de demonstração anteriores, sem alterar pagamentos.

São exemplos fictícios locais, com R$ 10 por mensalidade, sem integração financeira real. Evidência das prévias em `.local-recovery/hotfix-r1-fixtures-result.json`. Nenhum dado real, provedor, produção, commit ou deploy foi alterado. Aguardar homologação manual.
