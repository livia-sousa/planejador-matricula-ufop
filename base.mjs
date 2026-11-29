const hora = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const diasValidos = ['seg','ter','qua','qui','sex','sab','dom'];
export function validarOferta(oferta, disciplinas) {
  const chaves = new Set();
  const codigos = new Set([...disciplinas, ...(oferta.consulta_externa ?? [])].map(d => d.codigo));
  if (!/^\d{4}\/[12]$/.test(oferta.semestre) || !oferta.versao || !Array.isArray(oferta.turmas)) {
    throw new Error('Metadados da oferta inválidos.');
  }
  for (const t of oferta.turmas) {
    const chave = `${t.codigo}/${t.turma}`;
    if (!codigos.has(t.codigo) || typeof t.turma !== 'string' || !t.turma.trim() ||
        chaves.has(chave) || (t.situacao !== 'confirmada_comunicado' && !/^https:\/\//.test(t.fonte)) || (t.situacao !== 'confirmada_comunicado' && !/^\d{4}-\d{2}-\d{2}$/.test(t.consulta)) ||
        !['confirmada_comunicado','confirmada_zeppelin','confirmada_decom_cruzamento_zeppelin_pendente','pendente'].includes(t.situacao) ||
        !Array.isArray(t.encontros) || (t.situacao !== 'pendente' && !t.encontros.length) ||
        t.encontros.some(e => !diasValidos.includes(e.dia) || !hora.test(e.inicio) || !hora.test(e.fim) || e.inicio >= e.fim)) {
      throw new Error('Registro de turma inválido: ' + chave);
    }
    chaves.add(chave);
  }
  return oferta;
}

export async function lerJson(caminho) {
  const resposta = await fetch(caminho + '?v=4', { cache: 'no-cache' });
  if (!resposta.ok) throw new Error('Falha ao carregar ' + caminho);
  return resposta.json();
}

export function prepararBase({ curriculos, oferta, cenarios, facultativas }, numero) {
  const matriz = curriculos[numero];
  // Matrizes publicadas antes do resumo de formatura não têm este campo.
  const atividadesAnteriores = [
    { id: 'atividades', nome: 'Atividades acadêmicas', horas: numero === '4' ? 360 : 120 }
  ];
  if (numero === '5') atividadesAnteriores.push(
    { id: 'atividadesExt', nome: 'Atividades acadêmicas extensionistas', horas: 120 },
    { id: 'extensao', nome: 'Extensão total (incluindo componentes reconhecidos)', horas: 330 }
  );
  const curriculo = {
    ...matriz,
    cargaTotal: matriz.cargaTotal ?? 3300,
    atividades: Array.isArray(matriz.atividades) ? matriz.atividades : atividadesAnteriores
  };
  const codigos = new Set(curriculo.disciplinas.map(d => d.codigo));
  const externas = numero === '5'
    ? (oferta.consulta_externa ?? []).filter(d => !codigos.has(d.codigo) && codigos.has(d.referencia))
    : [];
  const comunicado = numero === '4' && facultativas?.semestre === oferta.semestre
    ? facultativas.disciplinas : [];
  const turmas = [...oferta.turmas];
  for (const { codigo, nome, referencia, docente, local, turma, encontros, chs } of comunicado) {
    const original = curriculo.disciplinas.find(d => d.codigo === referencia);
    externas.push({
      codigo, nome, referencia, docente, local, chs, tipo: 'Facultativa',
      regra: original?.regra ?? { todos: [] }, comunicado: true
    });
    if (encontros) {
      const indice = turmas.findIndex(t => t.codigo === codigo && t.turma === turma);
      const registro = { codigo, turma, encontros, situacao: 'confirmada_comunicado' };
      if (indice < 0) turmas.push(registro);
      else turmas[indice] = { ...registro, encontrosAnteriores: turmas[indice].encontros };
    }
  }
  externas.forEach(d => codigos.add(d.codigo));
  const ofertaCurricular = {
    ...oferta,
    consulta_externa: externas,
    turmas: turmas.filter(t => codigos.has(t.codigo))
  };
  return {
    curriculo,
    oferta: validarOferta(ofertaCurricular, curriculo.disciplinas),
    cenarios: numero === '5' ? cenarios : []
  };
}

export async function carregarBase() {
  const [quatro, cinco, indice, cenarios, facultativas] = await Promise.all([
    lerJson('./dados/curriculo-4.json'),
    lerJson('./dados/curriculo-5.json'),
    lerJson('./dados/oferta-atual.json'),
    lerJson('./dados/cenarios.json'),
    lerJson('./dados/facultativas-curriculo-4.json')
  ]);
  if (!/^oferta-\d{4}-[12](?:-[\w-]+)?\.json$/.test(indice.arquivo)) throw new Error('Índice da oferta inválido.');
  const oferta = validarOferta(await lerJson('./dados/' + indice.arquivo), [...quatro.disciplinas, ...cinco.disciplinas]);
  return { curriculos: { 4: quatro, 5: cinco }, oferta, cenarios, facultativas };
}
