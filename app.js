import curriculo from './curriculo.js';
import { oficial, demonstracao } from './oferta.js';
import { avaliar } from './regras.mjs';

const $ = id => document.getElementById(id);
const dias = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const porCodigo = new Map(curriculo.map(d => [d.code, d]));
const concluidas = new Set(['BCC201','MTM131']);
const bloqueios = [];
let escolhidas = [];
const elemento = (tag, texto, classe) => {
  const e = document.createElement(tag);
  e.textContent = texto;
  if (classe) e.className = classe;
  return e;
};
function botao(texto, acao) {
  const e = elemento('button', texto);
  e.type = 'button';
  e.onclick = acao;
  return e;
}
dias.forEach((d, i) => $('dia').add(new Option(d, i)));
for (const d of curriculo) {
  const rotulo = elemento('label', '');
  const caixa = document.createElement('input');
  caixa.type = 'checkbox';
  caixa.checked = concluidas.has(d.code);
  caixa.onchange = () => {
    if (caixa.checked) concluidas.add(d.code);
    else concluidas.delete(d.code);
    atualizar();
  };
  rotulo.append(caixa, ' ' + d.code + ' · ' + d.name);
  $('concluidas').append(rotulo);
}
function atualizar() {
  const demo = $('modo').value === 'demo';
  const turmas = demo ? demonstracao : oficial.turmas;
  const horas = Number($('horas').value);
  const avaliarDisciplina = d => avaliar(d, concluidas, horas, turmas.filter(t => t.codigo === d.code), bloqueios, escolhidas);
  escolhidas = escolhidas.filter(t => avaliarDisciplina(porCodigo.get(t.codigo)).opcoes.includes(t));
  const fonte = demo ? 'Dados simulados para demonstrar a interface e as regras.' : 'Zeppelin · ' + oficial.semestre + ' · consulta em ' + oficial.consulta + '. Cobertura parcial. Confira a disponibilidade com a UFOP.';
  $('fonte').textContent = fonte;
  $('resumo').textContent = escolhidas.length + ' turma(s) na grade';
  $('semana').replaceChildren(...dias.map((nome, dia) => {
    const coluna = elemento('div', '', 'dia');
    coluna.append(elemento('h3', nome));
    const aulas = escolhidas.flatMap(t => t.encontros.map(e => ({...e, nome: t.codigo + ' · ' + t.id})));
    const eventos = [...aulas, ...bloqueios].filter(e => e.dia === dia).sort((a,b) => a.inicio.localeCompare(b.inicio));
    for (const e of eventos) coluna.append(elemento('span', e.inicio + '–' + e.fim + ' · ' + (e.nome ?? 'Indisponível'), e.nome ? 'aula' : 'ocupado'));
    return coluna;
  }));
  $('bloqueios').replaceChildren(...bloqueios.map(b => botao('Remover ' + dias[b.dia] + ' ' + b.inicio, () => {
    bloqueios.splice(bloqueios.indexOf(b),1);
    atualizar();
  })));
  const normalizar = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  const filtro = $('filtro').value;
  const busca = normalizar($('busca').value.trim());
  const disciplinas = curriculo.filter(d => (!filtro || d.kind === filtro) && normalizar(d.code + ' ' + d.name).includes(busca));
  disciplinas.sort((a,b) => Number(turmas.some(t => t.codigo === b.code)) - Number(turmas.some(t => t.codigo === a.code)));
  $('lista').replaceChildren(...disciplinas.map(d => {
    const linha = elemento('article', '', 'disc');
    const { motivo, opcoes } = avaliarDisciplina(d);
    linha.append(elemento('strong', d.code + ' · ' + d.name), elemento('small', d.kind + ' · ' + motivo));
    for (const t of opcoes) {
      const selecionada = escolhidas.includes(t);
      linha.append(botao((selecionada ? 'Remover ' : 'Adicionar ') + t.id, () => {
        escolhidas = escolhidas.filter(item => item.codigo !== t.codigo);
        if (!selecionada) escolhidas.push(t);
        atualizar();
      }));
    }
    return linha;
  }));
}
$('modo').onchange = () => { escolhidas = []; atualizar(); };
for (const id of ['horas','busca','filtro']) $(id).oninput = atualizar;
$('bloquear').onsubmit = evento => {
  evento.preventDefault();
  const inicio = $('inicio').value, fim = $('fim').value;
  if (inicio >= fim) {
    $('mensagem').textContent = 'O fim precisa ser posterior ao início.';
    return;
  }
  const indices = $('dia').value === 'todos' ? [0,1,2,3,4] : [Number($('dia').value)];
  for (const dia of indices) if (!bloqueios.some(b => b.dia === dia && b.inicio === inicio && b.fim === fim)) bloqueios.push({dia,inicio,fim});
  $('mensagem').textContent = 'Horário bloqueado.';
  atualizar();
};
atualizar();
