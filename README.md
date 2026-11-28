# Planejador de matrícula · Ciência da Computação da UFOP

Protótipo estático para o recorte do currículo 5 definido no Dia 1.
Inclui 8 disciplinas e 12 turmas de 2026/2, com procedência por turma.

## Executar e verificar

Na raiz, execute `python3 -m http.server 8000` e acesse
http://localhost:8000/. Use o seletor de cenários para reproduzir
reprovação, estágio ou eletiva. Testes das regras: `node docs/testes.mjs`.

## Atualizar a oferta

1. No Zeppelin, selecione o semestre e consulte os departamentos do recorte.
   Use o DECOM como conferência. Copie cada turma pelo código da disciplina,
   com o identificador e todos os encontros. Use o formato de `dados/oferta-2026-2.json`.
2. Crie outro JSON em `dados/`, por exemplo `oferta-2027-1-2027-03-15.json`.
   Preencha `semestre`, `versao` e, em cada turma, `fonte`, `consulta` (AAAA-MM-DD),
   `situacao`, `codigo`, `turma` e `encontros`. Dias: seg, ter, qua, qui, sex, sab e dom.
   Registros incompletos ou divergentes usam `situacao: "pendente"`.
   Use `confirmada_zeppelin` quando conferida no portal, ou
   `confirmada_decom_cruzamento_zeppelin_pendente` para uma turma conferida no DECOM.
3. Atualize `dados/oferta-atual.json` com o nome do novo arquivo. Ajuste os
   cenários em `dados/cenarios.json` para a oferta nova, ou mantenha os
   cenários antigos arquivados e use `[]` até preparar os novos. Confira
   no navegador o semestre, os encontros e os conflitos. Rode os testes
   de regressão com o conjunto original ou atualize as asserções conforme
   os cenários documentados para a nova oferta. Preserve o JSON anterior.
4. Envie os arquivos ao repositório. No GitHub Pages, publique pela raiz
   da branch escolhida e confira o endereço publicado.

O GET ao Zeppelin com origem `https://livia-sousa.github.io` respondeu HTTP
200 em 27/11/2026, sem `Access-Control-Allow-Origin`. A página usa
formulário POST com estado de sessão. A versão atual usa os JSONs da
própria origem para atualizar a oferta mediante publicação de nova versão.
O semestre, a versão e as fontes são identificados no site.

## Versão semanal vinho e publicação
Em 28/11/2026, a página pública abriu sem login e mostrou a oferta 2026/2 da versão anterior. O teste público selecionou Estágio e adicionou MTM112, turma 2. A versão deste pacote usa a revisão do Zeppelin indicada por dados/oferta-atual.json. As três capturas da monografia correspondem a esta versão executada localmente.

Para publicar, extraia o ZIP e envie o conteúdo da pasta diretamente à raiz da branch main, preservando dados/ e docs/. Faça commit e aguarde o deploy em Actions. Pages já está configurado para main e /(root). Abra uma janela privada e confira o cabeçalho Planejador semanal, o semestre 2026/2 e a turma 2 no calendário após selecionar Estágio.
