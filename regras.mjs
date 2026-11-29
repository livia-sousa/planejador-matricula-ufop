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

export function estimarSemestres(obrigatorias, concluidas, horas, cargaTotal, ritmo) {
  const restantes = obrigatorias.filter(d => !concluidas.has(d.codigo));
  const peso = new Map(restantes.map(d => [d.codigo, 0]));
  for (const d of restantes) {
    for (const codigo of new Set(codigosDaRegra(d.regra))) {
      if (peso.has(codigo)) peso.set(codigo, peso.get(codigo) + 1);
    }
  }
  const comparar = (a, b) => peso.get(b.codigo) - peso.get(a.codigo) || a.periodo - b.periodo;
  const prontas = (feitas, carga) => restantes.filter(d => !feitas.has(d.codigo) &&
    !pendencias(d.regra, feitas, carga).length).sort(comparar);
  const prioridade = prontas(concluidas, horas);
  if (!Number.isFinite(ritmo) || ritmo <= 0) return { prioridade, semestres: null };
  if (restantes.some(d => d.chs > ritmo)) return { prioridade, semestres: null, cargaInsuficiente: true };

  const feitas = new Set(concluidas);
  const etapas = [];
  let carga = horas;
  while (feitas.size < concluidas.size + restantes.length) {
    const etapa = [];
    let ocupado = 0;
    for (const d of prontas(feitas, carga)) {
      if (ocupado + d.chs > ritmo) continue;
      ocupado += d.chs;
      etapa.push(d);
    }
    if (!etapa.length && carga >= cargaTotal) return { prioridade, semestres: null, etapas };
    etapa.forEach(d => feitas.add(d.codigo));
    etapas.push(etapa);
    carga = Math.max(carga + ocupado, Math.min(cargaTotal, carga + ritmo));
  }
  const pelaCarga = Math.ceil(Math.max(0, cargaTotal - horas) / ritmo);
  return { prioridade, semestres: Math.max(pelaCarga, etapas.length), etapas };
}
