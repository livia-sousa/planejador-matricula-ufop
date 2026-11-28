"""Extrai encontros de páginas departamentais HTML salvas do Zeppelin."""
import html
import json
import re
import sys
from pathlib import Path

dias = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM']
curriculo = json.loads(Path('curriculo.js').read_text().removeprefix('export default ').strip().removesuffix(';'))
codigos = {d['code'] for d in curriculo}
turmas = {}
for arquivo in sys.argv[1:]:
    pagina = Path(arquivo).read_text()
    if '2026/2' not in pagina:
        raise ValueError(f'Semestre não confirmado em {arquivo}')
    registros = re.findall(r'id="formPrincipal:tabela:(\d+):(codigo|turma|horario)"[^>]*>([^<]*)', pagina)
    linhas = {}
    for i, campo, valor in registros:
        linhas.setdefault(i, {})[campo] = html.unescape(valor).strip()
    if not linhas:
        raise ValueError(f'Nenhuma linha de oferta em {arquivo}')
    for linha in linhas.values():
        codigo = linha.get('codigo')
        if codigo not in codigos:
            continue
        turma = linha['turma']
        bruto = linha.get('horario', '')
        tokens = bruto.split(' / ')
        encontros = []
        for token in tokens:
            m = re.fullmatch(r'(SEG|TER|QUA|QUI|SEX|SAB|DOM) (\d\d:\d\d)-(\d\d:\d\d)\(([TP])\)', token)
            if m and m[2] < m[3]:
                encontros.append(dict(dia=dias.index(m[1]), inicio=m[2], fim=m[3], tipo=m[4]))
        atual = dict(codigo=codigo, id=turma, encontros=encontros, confirmada=bool(turma and len(encontros) == len(tokens)), horarioOriginal=bruto)
        chave = (codigo, turma)
        if chave in turmas and turmas[chave] != atual:
            atual['confirmada'] = False
            atual['divergencia'] = True
        turmas[chave] = atual
print('export default ' + json.dumps(list(turmas.values()), ensure_ascii=False, indent=2) + ';')
