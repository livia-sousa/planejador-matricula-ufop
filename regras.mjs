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

export function avaliar(disciplina, turma, { concluidas, horas, bloqueios, escolhidas }) {
  if (concluidas.has(disciplina.codigo)) return { status: 'concluida', motivos: ['Disciplina já concluída'] };
  const faltantes = pendencias(disciplina.regra, concluidas, horas);
  if (faltantes.length) return { status: 'prerequisito', motivos: faltantes.map(item => 'Pré-requisito pendente: ' + item) };
  if (!turma || !turma.situacao.startsWith('confirmada_') || !turma.encontros.length) {
    return { status: 'pendente', motivos: ['Horário pendente de confirmação'] };
  }
  const motivos = [];
  for (const encontro of turma.encontros) {
    for (const bloqueio of bloqueios) {
      if (cruza(encontro, bloqueio)) motivos.push(`Conflito com estágio: ${faixa(bloqueio)} (aula ${encontro.inicio}–${encontro.fim})`);
    }
    for (const outra of escolhidas) {
      if (outra.codigo === turma.codigo) continue;
      if (outra.encontros.some(e => cruza(encontro, e))) {
        motivos.push(`Conflito com ${outra.codigo}, turma ${outra.turma}: ${faixa(encontro)}`);
      }
    }
  }
  return motivos.length ? { status: 'conflito', motivos } : { status: 'compativel', motivos: ['Cabe na grade'] };
}
