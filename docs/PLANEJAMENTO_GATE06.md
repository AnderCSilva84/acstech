# Gate 06 — Publicação segura e verificação pós-publicação

> Planejamento aprovado pelo proprietário. Autorizada exclusivamente sua etapa preparatória **Gate 06-A**, sem mutações externas. Relatório e procedimento atualizado em `GATE06A_PREPARACAO.md`. Gate 06-B continua não autorizado; afirmações de não autorização abaixo referem-se à publicação e às condições históricas anteriores à autorização preparatória.

**Planejamento apenas. Gate não autorizado nem iniciado.** Não houve consulta ao ambiente externo, criação de preview, alteração de serviço ou deploy nesta rodada.

## Escopo original e detalhamento

A ordem original aprovada da missão define Gate 06 como **“publicação segura e verificação pós-publicação”**, após a homologação integral. Não existe nos documentos locais um procedimento original mais detalhado já aprovado. O roteiro operacional abaixo detalha esse objetivo para análise do proprietário; não representa autorização para executá-lo.

Objetivos: disponibilizar exatamente a candidata aceita, preservar portal/cliente/escritório e integrações, manter dados privados protegidos, confirmar o funcionamento no ambiente real e dispor de retorno seguro ao estado anterior. Nenhum redesenho, contrato/MRR, migração financeira, serviço pago ou funcionalidade adicional pertence a esta etapa.

## Condições de entrada

1. Autorização expressa para iniciar o Gate 06 e definição das operações permitidas. Commit, push, merge, criação de preview e deploy continuam proibidos até autorização específica que os inclua.
2. Registrar o tratamento das confirmações manuais ainda não individualizadas no encerramento do Gate 05.1. Não presumir fechamento automático dos cinco itens originais.
3. Confirmar, quando autorizado, o deploy/commit realmente ativo no Netlify, domínio, configuração de build, variáveis por contexto e permissões do operador. A baseline histórica `b30e53e` não deve ser assumida como o alvo atual de rollback sem essa conferência.
4. Congelar e identificar a candidata por manifesto/hash; preservar worktrees, fontes, lockfile, build aprovado e alterações não commitadas. Preparar artefato sem fixtures, snapshots, segredos ou scripts de simulação publicados.
5. Definir com o proprietário o conteúdo comercial oficial da primeira publicação. Não copiar automaticamente campanhas fictícias, mídias de demonstração ou extratos locais para produção. Ausência de instalador/APK/link confirmado continua apresentada como indisponibilidade.
6. Registrar deploy anterior, versão comercial ativa/anterior, mídias referenciadas e procedimento autorizado de backup. O snapshot local não substitui um backup de conteúdo real. Dados financeiros não devem ser exportados ou restaurados sem autorização própria.

## Procedimento proposto, após autorização

1. **Preparação:** inspeção somente de leitura de configuração/deploy; confirmar escopo e rollback; construir o artefato aprovado. Repetir apenas checks afetados por diferenças reais do ambiente ou mudanças desde a homologação.
2. **Validação isolada de infraestrutura, se autorizada:** confirmar functions, rotas, cookies, mídia binária, limites reais do runtime, ETags e escrita condicional em conteúdo isolado. Preview por si só não prova isolamento financeiro; verificar bindings/stores/credenciais antes de qualquer operação. Sem isolamento comprovado, interromper os testes afetados.
3. **Stores comerciais:** verificar o contexto disponível no runtime. O código escolhe `acs-site-content` e `acs-site-media` somente quando `Netlify.env.get('CONTEXT') === 'production'`; outros contextos recebem sufixo dependente também de `DEPLOY_ID`. Confirmar seleção e estabilidade corretas antes de publicar conteúdo. Não corrigir isso por migração improvisada ou alteração de credenciais.
4. **Publicação autorizada:** executar apenas o mecanismo de release aprovado, preservando o deploy anterior. `netlify.toml` atualmente declara `npm run build`, saída `dist` e functions em `netlify/functions`; confirmar essa configuração efetiva no serviço, sem promover diretórios locais de homologação por engano.
5. **Verificação imediata:** domínio/TLS, HTML/assets, navegação, portal e cliente; `/admin` abre a central, `/admin/projetos` preserva projetos e `/admin/clientes` mantém fichas. Confirmar recusa de acesso anônimo, privacidade dos indicadores e mídias privadas. Conferências autenticadas reais devem ser somente de leitura e autorizadas.
6. **Conteúdo:** conferir a configuração oficial aprovada e os links existentes. Caso seja autorizada publicação comercial inicial, tratar essa escrita separadamente do deploy e registrar a versão. Não utilizar clientes reais em testes, disparar notificações, criar checkouts reais, registrar baixas ou chamar pagamentos para “testar”.
7. **Observação e aceite:** revisar erros e comportamento de cache/atualização durante janela definida com o proprietário. Registrar evidências e obter aceite. Havendo falha crítica, aplicar somente o rollback previamente autorizado.

## Riscos e controles

| Risco | Controle/condição de interrupção |
| --- | --- |
| Contexto errado ou store comercial diferente a cada deploy | Confirmar runtime e nomes efetivos; interromper se conteúdo oficial não persistir/for selecionado incorretamente. |
| Preview acessando financeiro/credenciais reais | Não assumir isolamento pelo nome de branch; conferir segregação antes de testes. Nenhuma operação financeira real. |
| Fictícios/simulador no artefato ou conteúdo público | Manifesto, inspeção do build e origem do conteúdo; não promover dados do simulador. |
| Regras reais de Blobs/functions diferirem do harness | Verificação isolada autorizada de binários, validação, CAS/ETag e falha parcial; bloquear publicação se incompatíveis. |
| Sessão, redirect SPA ou domínio quebrar acesso | Validar rotas e atributos de cookie, sem enfraquecer autenticação para contornar falhas. |
| Mídias/links ausentes, agendamento/fuso e cache atrasado | Conferir referências e elegibilidade. O cliente público revalida a cada 30 s/foco e conserva marketing por até cinco minutos em falha; considerar essa tolerância nos checks. |
| Indicadores interpretados como MRR ou caixa completo por mês | Manter limitações explícitas de contratos e pagamentos sem data. Não corrigir registros históricos nesta etapa. |
| Rollback de código confundido com rollback de dados | Tratar deploy e conteúdo separadamente. Nunca restaurar registros financeiros a partir de snapshot antigo para desfazer um deploy. |

Custos: nenhuma contratação prevista. Quotas, disponibilidade do plano, permissões e eventual custo de uso devem ser conferidos no ambiente vigente apenas quando autorizado; qualquer necessidade de gasto exige decisão do proprietário.

## Critérios de aceite propostos

- Artefato identificável e correspondente à candidata aprovada, sem simulador, segredos ou fixtures indevidas.
- Portal, cliente e central administrativa acessíveis pelas rotas corretas, com identidade/temas preservados.
- Sessão e autorização originais mantidas; API pública e mídias não expõem dados privados ou rascunhos.
- Conteúdo oficial, versões, referências e nomes de stores confirmados; rollback possível sem migração ou alteração financeira.
- Funcionalidades administrativas existentes preservadas; nenhuma cobrança, baixa, notificação ou modificação de cliente real provocada pelos testes.
- Sem erro crítico de rota/function/mídia após publicação; diferenças ambientais e limitações conhecidas documentadas.
- Evidências de observação e aceite expresso do proprietário; destino de rollback registrado e disponível.

## Rollback proposto

**Antes de publicar:** capturar o identificador do deploy realmente ativo e seu artefato; registrar versões comerciais atual/anterior e referências; confirmar a disponibilidade da função de restauração no Netlify e a autorização para usá-la. Não prometer tempo de recuperação sem ensaio isolado autorizado.

**Gatilhos críticos:** falha de autenticação, vazamento de dados, risco financeiro, erro generalizado de functions/rotas, mídia oficial inacessível ou quebra operacional. Interromper as ações afetadas e comunicar o proprietário. Uma autorização futura de publicação deve esclarecer se inclui rollback emergencial; não presumir essa permissão.

**Somente código:** restaurar o deploy anterior registrado pelo mecanismo do Netlify autorizado; manter os stores intactos. Conferir domínio, assets, login e rotas. O deploy antigo pode não consumir os novos stores comerciais; isso deve ser conhecido antes da promoção.

**Somente conteúdo:** com autenticação administrativa e ETag atual, selecionar versão válida e retida em `/api/site-admin/rollback`, mantendo mídias/referências e rascunho. O histórico atual retém 20 entradas; confirmar que o alvo segue disponível. Não apagar mídia nem restaurar o controle inteiro com ETag antigo. Despublicação é alternativa apenas se explicitamente apropriada/autorizada.

**Código e conteúdo:** registrar ambos os estados e restaurá-los em ordem compatível, verificando a disponibilidade da API de rollback antes de retornar a um deploy que não a possua. Se não houver alvo íntegro ou compatível, parar e submeter um plano de recuperação; não improvisar migração.

**Depois:** conferir APIs/rotas somente de leitura, privacidade e acesso; observar a atualização de cache; registrar deploy/versão efetivos e a causa. O rollback não desfaz transações financeiras externas ou operações reais: por isso elas não fazem parte dos testes. Nenhum restore de registros financeiros é previsto.

**Situação atual:** documento de planejamento entregue. Nenhuma preparação externa, nova implementação, commit, push, merge ou deploy iniciados. Aguardar autorização expressa do proprietário para iniciar o Gate 06.
