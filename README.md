# planejador-matricula-ufop
Aplicação web para planejar a matrícula em Ciência da Computação na UFOP com base no currículo 5, nos pré-requisitos e nos horários das turmas.

## Executar

Na pasta do projeto, rode `python3 -m http.server 8000` e acesse
http://localhost:8000. Abra o modo de demonstração para reproduzir os
três cenários. Rode `node docs/testes.mjs` para executar os testes das regras.

A base oficial contém apenas o DEMAT de 2026/2, consultado em 27/11/2026
(horário de Brasília). O portal retornou erro na solicitação da tabela detalhada
do DECOM. Os horários da demonstração são simulados.

Para incorporar uma nova extração do mesmo semestre, salve as páginas
departamentais de oferta em HTML e execute
`python3 docs/importar.py DEMAT.html DECOM.html > turmas-novas.js`.
Confira as turmas, os encontros e as divergências antes de substituir
`turmas-oficiais.js`. O importador atual valida o semestre 2026/2.

## Publicar

Depois de enviar os arquivos a um repositório com GitHub Pages habilitado,
configure a raiz da branch publicada como fonte. Abra o endereço gerado,
troque a base de horários e verifique a inclusão de uma turma na semana.
