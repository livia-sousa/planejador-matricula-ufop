const hora = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const dias = ['seg','ter','qua','qui','sex','sab','dom'];
export function validarOferta(oferta, disciplinas) {
  const chaves = new Set();
  const codigos = new Set(disciplinas.map(d => d.codigo));
  if (!/^\d{4}\/[12]$/.test(oferta.semestre) || !oferta.versao || !Array.isArray(oferta.turmas)) {
    throw new Error('Metadados da oferta inválidos.');
  }
  for (const t of oferta.turmas) {
    const chave = `${t.codigo}/${t.turma}`;
    if (!codigos.has(t.codigo) || typeof t.turma !== 'string' || !t.turma.trim() ||
        chaves.has(chave) || !/^https:\/\//.test(t.fonte) || !/^\d{4}-\d{2}-\d{2}$/.test(t.consulta) ||
        !['confirmada_zeppelin','confirmada_decom_cruzamento_zeppelin_pendente','pendente'].includes(t.situacao) ||
        !Array.isArray(t.encontros) || (t.situacao !== 'pendente' && !t.encontros.length) ||
        t.encontros.some(e => !dias.includes(e.dia) || !hora.test(e.inicio) || !hora.test(e.fim) || e.inicio >= e.fim)) {
      throw new Error('Registro de turma inválido: ' + chave);
    }
    chaves.add(chave);
  }
  return oferta;
}

export async function lerJson(caminho) {
  const resposta = await fetch(caminho, { cache: 'no-cache' });
  if (!resposta.ok) throw new Error('Falha ao carregar ' + caminho);
  return resposta.json();
}

export async function carregarBase() {
  const [curriculo, indice, cenarios, historico] = await Promise.all([
    lerJson('./dados/curriculo-recorte.json'),
    lerJson('./dados/oferta-atual.json'),
    lerJson('./dados/cenarios.json'),
    lerJson('./dados/historico-obrigatorias.json')
  ]);
  if (!/^oferta-\d{4}-[12](?:-[\w-]+)?\.json$/.test(indice.arquivo)) throw new Error('Índice da oferta inválido.');
  const oferta = validarOferta(await lerJson('./dados/' + indice.arquivo), curriculo.disciplinas);
  return { curriculo, oferta, cenarios, historico };
}
