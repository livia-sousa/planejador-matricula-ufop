export const dias = {
  seg: 'segunda-feira', ter: 'terça-feira', qua: 'quarta-feira',
  qui: 'quinta-feira', sex: 'sexta-feira', sab: 'sábado', dom: 'domingo'
};
export const faixa = e => `${dias[e.dia]}, ${e.inicio}–${e.fim}`;
export const cruza = (a, b) => a.dia === b.dia && a.inicio < b.fim && b.inicio < a.fim;

function pendencias(regra, concluidas, horas) {
  if (regra.todos) return regra.todos.flatMap(r => pendencias(r, concluidas, horas));
  if (regra.qualquer) {
    const alternativas = regra.qualquer.map(r => pendencias(r, concluidas, horas));
    return alternativas.some(r => !r.length) ? [] :
      [alternativas.map(r => r.join(' e ')).join(' ou ')];
  }
  if (regra.tipo === 'disciplina_concluida') return concluidas.has(regra.codigo) ? [] : [regra.codigo];
  if (regra.tipo === 'horas_integralizadas') return horas >= regra.minimo ? [] : [`${regra.minimo} horas integralizadas`];
  return ['regra curricular pendente de conferência'];
}

export function avaliar(disciplina, turma, { concluidas, horas, bloqueios, escolhidas, porCodigo, somenteHorarios = false }) {
  if (concluidas.has(disciplina.referencia ?? disciplina.codigo)) return { status: 'concluida', motivos: ['Disciplina já concluída'] };
  const faltantes = pendencias(disciplina.regra, concluidas, horas);
  if (faltantes.length && !somenteHorarios) return { status: 'prerequisito', motivos: faltantes.map(item => 'Pré-requisito pendente: ' + item) };
  if (!turma || !turma.situacao.startsWith('confirmada_') || !turma.encontros.length) {
    return { status: 'pendente', motivos: ['Horário pendente de confirmação'] };
  }
  const motivos = [];
  for (const encontro of turma.encontros) {
    for (const bloqueio of bloqueios) {
      if (cruza(encontro, bloqueio)) motivos.push(`Conflito com ${bloqueio.compromisso ?? 'estágio'}: ${faixa(bloqueio)} (aula ${encontro.inicio}–${encontro.fim})`);
    }
    for (const outra of escolhidas) {
      if ((porCodigo?.get(outra.codigo)?.referencia ?? outra.codigo) === (disciplina.referencia ?? turma.codigo)) continue;
      if (outra.encontros.some(e => cruza(encontro, e))) {
        motivos.push(`Conflito com ${outra.codigo}, turma ${outra.turma}: ${faixa(encontro)}`);
      }
    }
  }
  if (motivos.length) return { status: 'conflito', motivos };
  const avisos = faltantes.map(item => 'Simulação · Pré-requisito pendente: ' + item);
  if (disciplina.referencia && !disciplina.comunicado) avisos.push('Simulação · aproveitamento como ' + disciplina.referencia + ' a confirmar');
  return { status: 'compativel', motivos: avisos.length ? avisos : ['Disponível para a grade'] };
}

function codigosDaRegra(regra) {
  if (regra.tipo === 'disciplina_concluida') return [regra.codigo];
  return (regra.todos ?? regra.qualquer ?? []).flatMap(codigosDaRegra);
}

export function saldoCurricular(curriculo, concluidas, registradas) {
  const feitas = curriculo.disciplinas.filter(d => concluidas.has(d.codigo));
  const somar = tipo => feitas.filter(d => d.tipo === tipo).reduce((soma, d) => soma + d.chs, 0);
  const eletivas = somar('Eletiva');
  const totalAtv = curriculo.atividades.filter(d => d.id !== 'extensao').reduce((total, d) => total + d.horas, 0);
  const atv = Math.min(totalAtv, registradas.atv);
  const facultativas = Math.min(60, registradas.facultativas);
  const componentes = [
    { nome: 'Obrigatórias', falta: curriculo.disciplinas.filter(d => d.tipo === 'Obrigatória' && !concluidas.has(d.codigo)).reduce((soma, d) => soma + d.chs, 0) },
    { nome: 'Eletivas', falta: Math.max(0, 360 - eletivas) },
    { nome: 'Atividades acadêmicas', falta: totalAtv - atv },
    { nome: 'Facultativas', falta: 60 - facultativas },
    ...curriculo.atividades.filter(d => d.id === 'extensao')
      .map(d => ({ nome: d.nome, falta: Math.max(0, d.horas - registradas.extensao) }))
  ];
  const horasValidas = somar('Obrigatória') + Math.min(360, eletivas) + atv + facultativas;
  return { componentes, horasValidas };
}

export function estimarSemestres(obrigatorias, concluidas, horas, horasRestantes, ritmo, minimoComponentes = 0) {
  const restantes = obrigatorias.filter(d => !concluidas.has(d.codigo));
  const dependentes = new Map(restantes.map(d => [d.codigo, new Set()]));
  for (const d of restantes) {
    for (const codigo of codigosDaRegra(d.regra)) dependentes.get(codigo)?.add(d.codigo);
  }
  function profundidade(codigo, visitados = new Set()) {
    if (visitados.has(codigo)) return 0;
    const caminho = new Set([...visitados, codigo]);
    return Math.max(0, ...[...dependentes.get(codigo)].map(filho => 1 + profundidade(filho, caminho)));
  }
  const profundidades = new Map(restantes.map(d => [d.codigo, profundidade(d.codigo)]));
  const comparar = (a, b) => profundidades.get(b.codigo) - profundidades.get(a.codigo) ||
    dependentes.get(b.codigo).size - dependentes.get(a.codigo).size || a.periodo - b.periodo;
  const prontas = (feitas, carga) => restantes.filter(d => !feitas.has(d.codigo) &&
    !pendencias(d.regra, feitas, carga).length).sort(comparar);
  const prioridade = prontas(concluidas, horas);
  const etapas = [];
  if (!Number.isFinite(ritmo) || ritmo <= 0) return { prioridade, semestres: null, etapas };
  if (restantes.some(d => d.chs > ritmo)) return { prioridade, semestres: null, cargaInsuficiente: true, etapas };

  const feitas = new Set(concluidas);
  let carga = horas;
  while (feitas.size < concluidas.size + restantes.length) {
    const etapa = [];
    let ocupado = 0;
    for (const d of prontas(feitas, carga)) {
      if (ocupado + d.chs > ritmo) continue;
      ocupado += d.chs;
      etapa.push(d);
    }
    if (!etapa.length) {
      const bloqueios = [...new Set(restantes.filter(d => !feitas.has(d.codigo))
        .flatMap(d => pendencias(d.regra, feitas, carga)))];
      return { prioridade, semestres: null, etapas, bloqueios };
    }
    etapa.forEach(d => feitas.add(d.codigo));
    etapas.push(etapa);
    carga += ocupado;
  }
  return { prioridade, etapas, semestres: Math.max(
    Math.ceil(Math.max(horasRestantes, minimoComponentes) / ritmo), etapas.length
  ) };
}
