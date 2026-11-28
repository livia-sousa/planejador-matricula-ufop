# Verificação do Dia 2

| Caso | Esperado | Observado |
|---|---|---|
| Reprovação | BCC137 turmas 1–4 compatíveis. BCC138 e BCC203, turma 11, bloqueadas por BCC137. | Os seis estados coincidiram. No Chromium, a turma 1 de BCC137 apareceu com três encontros. Marcar sua conclusão liberou BCC138 e removeu BCC137 da grade. |
| Estágio | Bloquear segunda, 15:30–16:30, exclui somente MTM112 turma 1. | A interface exibiu um único encontro em conflito. Turmas 2, 3 e 4 ficaram compatíveis. O bloqueio a partir de 17:00 não afetou a turma 1. A partir de 16:59, afetou. |
| Escolha de eletiva | BCC463 conflita com MTM112 turma 1. BCC466 é compatível. | As duas sobreposições de BCC463 apareceram em tela e BCC466 pôde ser adicionada. O calendário apresentou os quatro encontros das duas turmas selecionadas. |
| Atualização do arquivo | Um índice apontando para uma versão diferente muda o semestre apresentado. | No Chromium, uma resposta de teste para o índice e outra oferta exibiu 2027/1. A oferta entregue continua sendo 2026/2. |

Os 12 resultados por turma foram conferidos com `node docs/testes.mjs`. Também foram verificadas a interpretação de alternativas curriculares em dados sintéticos e a rejeição de identificadores de turma duplicados. A execução da interface ocorreu em servidor HTTP local. As turmas do DECOM ainda aguardam conferência cruzada no Zeppelin.
