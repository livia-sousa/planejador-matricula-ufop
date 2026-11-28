# Dia 1 · Base e desenho da avaliação

| Fonte | Edição ou semestre | Consulta | Evidência usada |
|---|---|---|---|
| Matriz oficial da PROGRAD, arquivo matrizCOM52026_1(1).pdf | 2026/1, currículo 5 | 27/11/2026 | Páginas 1 e 3. Código, nome, classificação e pré-requisitos literais. |
| [Zeppelin](https://zeppelin10.ufop.br/HorarioAulas/#) | 2026/2, opção mais recente confirmada na página inicial | 27/11/2026 | Quatro turmas de MTM112 na extração oficial do DEMAT preservada no protótipo anterior em turmas-oficiais.js. |
| [Quadro geral do DECOM](https://www3.decom.ufop.br/decom/ensino/horarios_alunos/) | 2026/2 | 27/11/2026 | Conferência da lista de disciplinas com a versão indexada no domínio institucional. |
| Páginas de disciplina do DECOM, links por turma no JSON | 2026/2 | 27/11/2026 | Turmas e encontros publicados para BCC137, BCC138, BCC203, BCC463 e BCC466. |

Datas em horário de Brasília. A consulta detalhada direta no Zeppelin retornou HTTP 503 nas quatro tentativas por departamento desta etapa. A extração anterior sustenta o registro do DEMAT. As turmas do DECOM foram obtidas nas páginas institucionais do departamento, com cruzamento no Zeppelin pendente. BCC201 e MTM131 entram como histórico do estudante e suas turmas ficaram fora do recorte. Nenhuma equivalência foi inferida a partir de nomes.

## Regras e integridade

- O campo de pré-requisito mantém os códigos, a carga mínima e as quebras entre linhas da coluna do PDF. A grafia dos nomes foi normalizada em português. Não foi identificada alternativa explícita no recorte. Uma futura regra alternativa pode ser representada por um grupo `qualquer` dentro de `todos`, mantendo a expressão original para conferência.
- A chave de uma turma é o par código e identificador, no semestre indicado. Um conflito ocorre quando dois intervalos do mesmo dia se sobrepõem. Intervalos que apenas se tocam são permitidos.
- Foram conferidas 8 linhas curriculares, 12 turmas distintas e 12 expectativas com referência a turmas da base. Os perfis são fictícios. A compatibilidade esperada ignora disponibilidade de vagas, reserva de turma e regras administrativas da matrícula.
- A coluna de resultado observado está pendente. O próximo passo é carregar esta base na aplicação, executar cada cenário e registrar o resultado observado com evidência. A validação dos arquivos do Dia 1 não equivale a um teste da aplicação.
