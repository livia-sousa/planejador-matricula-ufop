# Dia 3 · Conferência e publicação

## Conferência das fontes · 27/11/2026

- Matriz oficial do currículo 5 (2026/1), páginas 1 e 3. Oito códigos e textos de pré-requisitos comparados com o PDF. BCC201 e MTM131 aparecem como histórico; as outras seis disciplinas foram avaliadas por turma.
- [Zeppelin, 2026/2](https://zeppelin10.ufop.br/HorarioAulas/). A tabela detalhada do DEMAT respondeu HTTP 200. Os registros originais das quatro turmas de MTM112 coincidiram integralmente com a oferta usada.
- DECOM, 2026/2. A tabela detalhada do Zeppelin retornou HTTP 503. As turmas abaixo foram conferidas nas páginas oficiais das disciplinas e a conferência cruzada no portal continua pendente.

| Código | Turma(s) | Encontros conferidos |
|---|---|---|
| [BCC137](https://decom.ufop.br/decom/decom.wsgi/ensino/disciplina/bcc137/2026-2) | 1 | Ter 10:10–11:50 e 15:20–17:00; qui 10:10–11:50 |
| BCC137 | 2 e 3 | Ter 10:10–11:50; qui 10:10–11:50 e 15:20–17:00 |
| BCC137 | 4 | Ter 10:10–11:50; qui 10:10–11:50 e 17:10–18:50 |
| [BCC138](https://decom.ufop.br/decom/decom.wsgi/ensino/disciplina/bcc138/2026-2) | 11 | Ter e qui 15:20–17:00 |
| [BCC203](https://decom.ufop.br/decom/decom.wsgi/ensino/disciplina/bcc203/2026-2) | 11 | Ter e qui 10:10–11:50 |
| MTM112 | 1 | Seg e qua 15:20–17:00 |
| MTM112 | 2 | Ter e qui 10:10–12:00 |
| MTM112 | 3 | Ter e qui 13:30–15:10 |
| MTM112 | 4 | Ter 21:00–22:40; qui 19:00–20:40 |
| [BCC463](https://decom.ufop.br/decom/decom.wsgi/ensino/disciplina/bcc463/2026-2) | 11 | Seg e qua 15:20–17:00 |
| [BCC466](https://decom.ufop.br/decom/decom.wsgi/ensino/disciplina/bcc466/2026-2) | 11 | Qua e sex 10:10–11:50 |

## Execução

Chromium com servidor HTTP local. Os três perfis foram selecionados na interface. Conferiram-se os valores carregados, o estado por turma, os motivos de bloqueio e a disponibilidade da ação de adicionar. Os 12 estados corresponderam às expectativas. As capturas ampliam a área rolável da interface para mostrar todos os cartões na mesma imagem. Nenhuma divergência funcional exigiu correção nos três casos. Os testes de regras também foram repetidos.

## Publicação pendente

A consulta pública a https://livia-sousa.github.io/planejador-matricula-ufop/ retornou HTTP 404. A pessoa com acesso de escrita e configuração ao repositório precisa:

1. Extrair o ZIP da aplicação e fazer commit dos arquivos na branch `main`, com `index.html` e a pasta `dados/` na raiz.
2. Abrir **Settings → Pages → Build and deployment**. Selecionar **Deploy from a branch**, **main** e **/(root)** e salvar.
3. Após o deploy, abrir a URL exibida em Pages e conferir **Oferta 2026/2**. Selecionar o cenário Estágio e confirmar o conflito de MTM112, turma 1, e a possibilidade de adicionar outra turma.
