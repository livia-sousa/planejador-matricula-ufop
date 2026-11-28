import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { avaliar, cruza } from '../regras.mjs';
import { validarOferta } from '../base.mjs';

const ler = async nome => JSON.parse(await readFile(new URL('../dados/' + nome, import.meta.url)));
const { disciplinas } = await ler('curriculo-recorte.json');
const indice = await ler('oferta-atual.json');
const oferta = validarOferta(await ler(indice.arquivo), disciplinas);
const casos = await ler('cenarios.json');
const obter = (codigo, turma) => oferta.turmas.find(t => t.codigo === codigo && t.turma === turma);
const resultados = { 'compatível': 'compativel', 'bloqueada por pré-requisito': 'prerequisito', conflito: 'conflito' };
for (const caso of casos) {
  const perfil = {
    concluidas: new Set(caso.concluidas),
    horas: caso.horas_integralizadas,
    bloqueios: caso.bloqueios,
    escolhidas: caso.grade.map(g => obter(g.codigo, g.turma))
  };
  for (const e of caso.esperado) {
    const turma = obter(e.codigo, e.turma);
    assert.ok(turma, e.codigo + '/' + e.turma);
    const observado = avaliar(disciplinas.find(d => d.codigo === e.codigo), turma, perfil);
    assert.equal(observado.status, resultados[e.resultado_esperado]);
    if (caso.caso === 'Estágio' && e.turma === '1') {
      assert.equal(observado.motivos.length, 1);
      assert.match(observado.motivos[0], /segunda-feira, 15:30–16:30/);
    }
    console.log(caso.caso, e.codigo, e.turma, '→', observado.motivos.join(' | '));
  }
}
assert.equal(cruza({dia:'ter',inicio:'14:00',fim:'15:00'}, {dia:'ter',inicio:'15:00',fim:'16:00'}), false);
assert.equal(cruza({dia:'ter',inicio:'14:00',fim:'15:01'}, {dia:'ter',inicio:'15:00',fim:'16:00'}), true);
const eletiva = disciplinas.find(d => d.codigo === 'BCC466');
const alternativa = { ...eletiva, regra: { todos: [
  { tipo:'horas_integralizadas', minimo:720 },
  { qualquer: ['BCC137','BCC203'].map(codigo => ({ tipo:'disciplina_concluida', codigo })) }
] } };
const perfil = { concluidas:new Set(['BCC203']), horas:720, escolhidas:[], bloqueios:[] };
assert.equal(avaliar(alternativa, obter('BCC466','11'), perfil).status, 'compativel');
assert.equal(avaliar(alternativa, obter('BCC466','11'), { ...perfil, horas:719 }).status, 'prerequisito');
assert.throws(() => validarOferta({ ...oferta, turmas:[...oferta.turmas, oferta.turmas[0]] }, disciplinas), /inválido/);
console.log('Intervalos contíguos, alternativas curriculares e duplicidade de turma conferidos.');
