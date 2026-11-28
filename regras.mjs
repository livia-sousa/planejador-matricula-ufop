const cruza = (a, b) => a.dia === b.dia && a.inicio < b.fim && b.inicio < a.fim;
export function avaliar(disciplina, concluidas, horas, turmas, bloqueios, escolhidas) {
  if (concluidas.has(disciplina.code)) return { motivo: 'Já concluída', opcoes: [] };
  const faltantes = disciplina.requires.filter(codigo => !concluidas.has(codigo));
  if (faltantes.length) return { motivo: 'Pré-requisito pendente: ' + faltantes.join(', '), opcoes: [] };
  if (disciplina.hours > horas) return { motivo: 'Exige ' + disciplina.hours + ' horas integralizadas', opcoes: [] };
  if (!turmas.length) return { motivo: 'Horário pendente de confirmação', opcoes: [] };
  const ocupados = escolhidas.filter(t => t.codigo !== disciplina.code).flatMap(t => t.encontros);
  const candidatas = turmas.filter(t => t.encontros.length && t.confirmada);
  const livres = candidatas.filter(t => !t.encontros.some(e => bloqueios.some(b => cruza(e, b))));
  const opcoes = livres.filter(t => !t.encontros.some(e => ocupados.some(b => cruza(e, b))));
  return { opcoes, motivo: opcoes.length ? 'Cabe na grade' : !candidatas.length ? 'Horário pendente de confirmação' : !livres.length ? 'Conflito com indisponibilidade' : 'Conflito com turma selecionada' };
}
