# Hotfix 01 — R1 aprovado para publicação

Aceite manual do proprietário: **9/9 aprovados, sem ressalvas**. Validação técnica: 20 testes dirigidos, lint, tipos e build local aprovados. Autorizada uma única publicação de produção.

Escopo: exclusão elegível com confirmação e motivo; regularização individual documentada de checkout desconhecido; histórico e supressão contratual no mesmo documento CAS para impedir regeneração. Pagamentos, comprovantes e integrações preservados. Não há migração geral nem fixtures no artefato de produção.

Build frontend homologado reutilizado de `.local-recovery/hotfix01-r1-build/static`. Empacotamento das Functions inclui exclusivamente fontes de produção. Referência anterior: deploy `6b2197c451e9b88137b1e3ae`. Rollback de código exige ausência de novas exclusões/marcadores após o corte; se houver operações posteriores, suspender escritores e reconciliar os dados, sem restauração automática de backup ou retorno a gerador que ignore marcadores.

Resultado operacional e identificador final registrados em `.local-recovery/hotfix01-r1-production-result.json`, sem dados pessoais ou segredos. Encerramento depende da conferência final do proprietário.
