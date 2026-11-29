import { carregarBase, prepararBase } from './base.mjs?v=6';
import { avaliar, dias, faixa, estimarSemestres, saldoCurricular } from './regras.mjs?v=6';

const $ = id => document.getElementById(id);
const criar = (tag, texto = '', classe = '') => {
  const e = document.createElement(tag);
  e.textContent = texto;
  e.className = classe;
  return e;
};
function botao(texto, acao) {
  const e = criar('button', texto);
  e.type = 'button';
  e.onclick = acao;
  return e;
}

const normalizar = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function baixarGrade(semestre, curriculo, escolhidas, porCodigo) {
  const documento = document.implementation.createHTMLDocument('Grade de horários · UFOP');
  documento.documentElement.lang = 'pt-BR';
  const estilo = documento.createElement('style');
  estilo.textContent = [...document.styleSheets]
    .flatMap(folha => [...folha.cssRules].map(regra => regra.cssText)).join('\n');
  documento.head.append(estilo);
  const meta = documento.createElement('meta');
  meta.setAttribute('charset', 'utf-8');
  documento.head.prepend(meta);
  const viewport = documento.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  documento.head.append(viewport);
  const main = documento.createElement('main');
  main.append(criar('h1', 'Grade de horários'), criar('p', $('fonte').textContent),
    criar('p', $('resumo').textContent), $('semana').cloneNode(true));
  if (escolhidas.length) {
    const tabela = criar('table', '', 'legenda-grade');
    tabela.createCaption().textContent = 'Disciplinas da grade';
    const cabecalho = tabela.createTHead().insertRow();
    for (const titulo of ['Código', 'Turma', 'Disciplina', 'Prédio']) {
      const coluna = criar('th', titulo);
      coluna.scope = 'col';
      cabecalho.append(coluna);
    }
    const corpo = tabela.createTBody();
    for (const turma of escolhidas) {
      const disciplina = porCodigo.get(turma.codigo);
      const linha = corpo.insertRow();
      for (const valor of [turma.codigo, turma.turma, disciplina.nome,
        turma.predio ?? turma.docentes?.local ?? disciplina.local ?? '—']) {
        linha.insertCell().textContent = valor;
      }
    }
    main.append(tabela);
  }
  documento.body.append(main);
  const url = URL.createObjectURL(new Blob(['<!doctype html>', documento.documentElement.outerHTML],
    { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'grade-ufop-' + semestre.replace('/', '-') + '-curriculo-' + curriculo + '.html';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function iniciar({ curriculo, oferta, cenarios }) {
  const disciplinas = [...curriculo.disciplinas, ...(oferta.consulta_externa ?? [])];
  const porCodigo = new Map(disciplinas.map(d => [d.codigo, d]));
  const turmasPorCodigo = new Map(disciplinas.map(d => [d.codigo, []]));
  oferta.turmas.forEach(t => turmasPorCodigo.get(t.codigo).push(t));
  const concluidas = new Set();
  let bloqueios = [];
  let escolhidas = [];
  const caixas = new Map();
  const demonstracao = new URLSearchParams(location.search).get('modo') === 'demonstracao';
  $('demonstracao').hidden = !demonstracao || !cenarios.length;
  const chave = 'ufop-curriculo-' + curriculo.curriculo + '-historico';
  const obrigatorias = curriculo.disciplinas.filter(d => d.tipo === 'Obrigatória');
  const eletivas = curriculo.disciplinas.filter(d => d.tipo === 'Eletiva');
  const grupos = new Map();
  const porcentagem = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
  const diaUtil = Object.keys(dias).slice(0, 5);
  $('fonte').textContent = `Período ${oferta.semestre} · Currículo ${curriculo.curriculo}`;
  $('fonte').title = 'Versão da oferta: ' + oferta.versao;
  $('concluidas').replaceChildren();
  $('cenario').length = 1;
  $('cenario').value = '';
  $('dia').length = 1;
  $('dia').value = 'todos';
  $('horas').value = '0';
  $('somenteHorarios').checked = false;
  $('busca').value = '';
  $('filtro').value = '';
  $('filtroFacultativas').hidden = !disciplinas.some(d => d.comunicado);
  $('mensagem').textContent = '';
  $('compromisso').reset();
  $('diaCompromisso').length = 1;
  $('mensagemCompromisso').textContent = '';
  Object.entries(dias).forEach(([id, nome]) => {
    $('dia').add(new Option(nome, id));
    $('diaCompromisso').add(new Option(nome, id));
  });
  $('baixarGrade').onclick = () => baixarGrade(oferta.semestre, curriculo.curriculo, escolhidas, porCodigo);
  cenarios.forEach((c, i) => $('cenario').add(new Option(c.caso, i)));
  for (const d of [...obrigatorias, ...eletivas]) {
    const titulo = d.periodo ? d.periodo + 'º período' : 'Eletivas';
    if (!grupos.has(titulo)) {
      const grupo = criar('details');
      grupo.open = d.periodo === 1;
      const resumo = criar('summary', titulo);
      const contador = criar('small', '', 'progresso-periodo');
      resumo.append(contador);
      grupo.append(resumo);
      $('concluidas').append(grupo);
      const codigos = [];
      const alternar = d.periodo ? botao('', () => {
        const marcar = !codigos.every(codigo => concluidas.has(codigo));
        codigos.forEach(codigo => definirConclusao(codigo, marcar));
        atualizar();
      }) : null;
      if (alternar) {
        alternar.className = 'marcar-periodo';
        grupo.append(alternar);
      }
      grupos.set(titulo, { grupo, contador, codigos, alternar, titulo });
    }
    const rotulo = criar('label');
    rotulo.dataset.disciplina = normalizar(d.codigo + ' ' + d.nome);
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.value = d.codigo;
    caixa.onchange = () => {
      definirConclusao(d.codigo, caixa.checked);
      atualizar();
    };
    caixas.set(d.codigo, caixa);
    rotulo.append(caixa, ` ${d.codigo} · ${d.nome} (${porCodigo.get(d.codigo).chs} h)`);
    const grupo = grupos.get(titulo);
    grupo.codigos.push(d.codigo);
    grupo.grupo.append(rotulo);
  }

  const grupoEletivas = grupos.get('Eletivas')?.grupo;
  if (grupoEletivas) {
    const busca = criar('input');
    busca.type = 'search';
    busca.placeholder = 'Buscar eletivas';
    busca.setAttribute('aria-label', 'Buscar eletivas no histórico');
    grupoEletivas.insertBefore(busca, grupoEletivas.children[1]);
    busca.oninput = () => {
      const termo = normalizar(busca.value.trim());
      for (const rotulo of grupoEletivas.querySelectorAll('label')) {
        rotulo.hidden = !rotulo.dataset.disciplina.includes(termo);
      }
    };
  }

  function definirConclusao(codigo, marcada) {
    caixas.get(codigo).checked = marcada;
    if (marcada) concluidas.add(codigo);
    else concluidas.delete(codigo);
  }

  function somarHoras(codigos) {
    return [...codigos].reduce((total, codigo) => total + porCodigo.get(codigo).chs, 0);
  }

  const requisitos = new Map();
  let horasAvulsasLegadas = 0;
  let extensaoConfirmada = 0;
  const camposHoras = [
    { id: 'atv', nome: 'Atividades acadêmicas (ATV)' },
    { id: 'facultativas', nome: 'Disciplinas facultativas' }
  ];
  $('requisitosFormatura').replaceChildren();
  $('ajustesGrade').hidden = true;
  for (const componente of camposHoras) {
    const linha = criar('label', componente.nome + ' · horas registradas');
    const entrada = criar('input');
    entrada.type = 'number';
    entrada.min = '0';
    entrada.value = '0';
    entrada.oninput = atualizar;
    const saldo = criar('small');
    linha.append(entrada, saldo);
    $('requisitosFormatura').append(linha);
    requisitos.set(componente.id, { entrada, saldo });
  }
  const resumoComponentes = criar('p');
  $('requisitosFormatura').prepend(resumoComponentes);

  function atualizar() {
    for (const { contador, codigos, alternar, titulo } of grupos.values()) {
      const feitas = codigos.filter(codigo => concluidas.has(codigo));
      if (alternar) {
        const total = somarHoras(codigos);
        const feitasHoras = somarHoras(feitas);
        contador.textContent = porcentagem.format(feitasHoras / total) + ' · ' + feitasHoras + '/' + total + ' h';
        alternar.textContent = feitas.length === codigos.length ? 'Desmarcar todo o período' : 'Marcar todo o período';
        alternar.setAttribute('aria-label', alternar.textContent + ' · ' + titulo);
      } else {
        contador.textContent = feitas.length + '/' + codigos.length + ' concluídas';
      }
    }
    const horasDisciplinas = somarHoras(concluidas);
    const perfil = { concluidas, horas: horasDisciplinas + Math.max(0, Number($('horas').value) || 0), somenteHorarios: $('somenteHorarios').checked, bloqueios, escolhidas, porCodigo };
    const registradas = Object.fromEntries([...requisitos].map(([id, { entrada }]) =>
      [id, Math.max(0, Number(entrada.value) || 0)]));
    const { componentes, horasValidas } = saldoCurricular(curriculo, concluidas, { ...registradas, extensao: extensaoConfirmada });
    const horasOutras = Math.max(0, Number($('horas').value) || 0);
    perfil.horas += Math.min(curriculo.atividades.filter(d => d.id !== 'extensao').reduce((total, d) => total + d.horas, 0), registradas.atv) + Math.min(60, registradas.facultativas);
    const horasProgresso = Math.min(curriculo.cargaTotal, horasValidas + horasOutras);
    $('percentualCurso').textContent = porcentagem.format(horasProgresso / curriculo.cargaTotal);
    $('progressoCurso').max = curriculo.cargaTotal;
    $('progressoCurso').value = horasProgresso;
    $('totalHoras').textContent = horasProgresso + ' de ' + curriculo.cargaTotal + ' h contabilizadas';
    const faltam = obrigatorias.filter(d => !concluidas.has(d.codigo));
    $('resumoPendencias').textContent = faltam.length === 1
      ? '1 obrigatória pendente' : faltam.length + ' obrigatórias pendentes';
    resumoComponentes.textContent = componentes.slice(0, 2).map(c => c.nome + ': ' + c.falta + ' h restantes').join(' · ');
    requisitos.get('atv').saldo.textContent = componentes[2].falta + ' h restantes';
    requisitos.get('facultativas').saldo.textContent = componentes[3].falta + ' h restantes';
    const extensao = componentes[4];
    if (extensao?.falta) resumoComponentes.textContent += ' · Extensão: ' + extensao.falta + ' h a confirmar no histórico';
    const horasRestantes = curriculo.cargaTotal - horasProgresso;
    const minimoComponentes = Math.max(
      componentes.filter(c => !c.nome.startsWith('Extensão total')).reduce((total, c) => total + c.falta, 0),
      ...componentes.map(c => c.falta)
    );
    const ritmo = $('horasSemestre').valueAsNumber;
    const { prioridade, semestres, cargaInsuficiente, etapas, bloqueios: bloqueiosProjecao } = estimarSemestres(
      obrigatorias, concluidas, perfil.horas, horasRestantes, ritmo, minimoComponentes
    );
    const elegiveis = new Set(prioridade.map(d => d.codigo));
    const ordenadas = [...prioridade, ...faltam.filter(d => !elegiveis.has(d.codigo))];
    $('listaPendencias').replaceChildren(...(ordenadas.length
      ? ordenadas.map(d => criar('li', d.codigo + ' · ' + d.nome +
        (elegiveis.has(d.codigo) ? '' : ' · aguarda pré-requisito')))
      : [criar('li', 'Todas as obrigatórias foram marcadas como concluídas.')]));
    let textoEstimativa = 'Informe uma carga prevista maior que zero.';
    if (ritmo > 0) {
      if (cargaInsuficiente) textoEstimativa = 'A carga prevista é menor que a de uma obrigatória pendente.';
      else if (semestres === null) textoEstimativa = 'A sequência depende de cumprir: ' + bloqueiosProjecao.join(', ') + '.';
      else textoEstimativa = semestres +
        (semestres === 1 ? ' semestre estimado' : ' semestres estimados');
    }
    $('estimativa').textContent = textoEstimativa;
    $('etapasFormatura').replaceChildren(...etapas.map((etapa, i) => criar('li',
      'Semestre ' + (i + 1) + ': ' + etapa.map(d => d.nome).join(', '))));
    const removidas = [];
    escolhidas = escolhidas.filter(t => {
      const d = porCodigo.get(t.codigo);
      const resultado = avaliar(d, t, perfil);
      if (resultado.status === 'compativel') return true;
      removidas.push(t.codigo + ' · ' + d.nome + ' (turma ' + t.turma + '): ' + resultado.motivos.join('; '));
      return false;
    });
    if (removidas.length) {
      $('ajustesGrade').hidden = false;
      $('ajustesGrade').textContent = 'Removidas da grade: ' + removidas.join(' | ');
    }
    perfil.escolhidas = escolhidas;
    if (!demonstracao) {
      try {
        localStorage.setItem(chave, JSON.stringify({ concluidas: [...concluidas], horas: perfil.horas, horasAdicionais: horasAvulsasLegadas,
          horasPorComponente: { ...registradas, extensao: extensaoConfirmada }, somenteHorarios: perfil.somenteHorarios, semestre: oferta.semestre, oferta: oferta.versao, bloqueios, grade: escolhidas.map(({ codigo, turma }) => ({ codigo, turma })) }));
      } catch { /* O planejamento também funciona sem armazenamento local. */ }
    }
    const cargas = escolhidas.map(t => {
      const disciplina = porCodigo.get(t.codigo);
      return porCodigo.get(disciplina.referencia ?? disciplina.codigo)?.chs ?? disciplina.chs;
    });
    const horasGrade = cargas.reduce((total, carga) => total + (carga ?? 0), 0);
    const cargasPendentes = cargas.filter(carga => carga == null).length;
    $('resumo').textContent = escolhidas.length ? `${escolhidas.length} ${escolhidas.length === 1 ? 'disciplina' : 'disciplinas'} na grade` : 'Adicione uma disciplina compatível para montar sua grade.';
    $('resumo').textContent += ' · ' + horasGrade + ' h na grade';
    if (cargasPendentes) $('resumo').textContent += ' · Falta informar a carga horária de ' + cargasPendentes + (cargasPendentes === 1 ? ' disciplina' : ' disciplinas');
    if (perfil.somenteHorarios || escolhidas.some(t => porCodigo.get(t.codigo).referencia)) $('resumo').textContent += ' · Simulação de horários';
    const aulas = escolhidas.flatMap(t => t.encontros.map(e => ({ ...e, nome: `${t.codigo} · turma ${t.turma}${porCodigo.get(t.codigo).referencia ? ' · simulação' : ''}` })));
    const minuto = hora => Number(hora.slice(0,2))*60 + Number(hora.slice(3));
    const eventosSemana = [...aulas,...bloqueios];
    $('baixarGrade').disabled = eventosSemana.length === 0;
    const primeiro = Math.min(8, ...eventosSemana.map(e=>Math.floor(minuto(e.inicio)/60)));
    const ultimo = Math.max(18, ...eventosSemana.map(e=>Math.ceil(minuto(e.fim)/60)));
    const alturas = ultimo-primeiro;
    const eixo = criar('div','','eixo');
    eixo.append(criar('h3','Hora'));
    for(let h=primeiro; h<ultimo; h++) eixo.append(criar('div',String(h).padStart(2,'0')+'h'));
    const colunas = Object.entries(dias).filter(([dia])=>diaUtil.includes(dia)||eventosSemana.some(e=>e.dia===dia));
    $('semana').style.setProperty('--dias',colunas.length);
    $('semana').replaceChildren(eixo,...colunas.map(([dia,nome])=>{
      const coluna=criar('div','','coluna');
      coluna.append(criar('h3',nome.replace('-feira','')));
      const trilha=criar('div','','trilha');
      trilha.style.height=(alturas*40)+'px';
      for(const e of eventosSemana.filter(e=>e.dia===dia)){
        const bloco=criar('div','',e.nome?'aula':'ocupado');
        bloco.style.top=((minuto(e.inicio)/60-primeiro)*40)+'px';
        bloco.style.height=((minuto(e.fim)-minuto(e.inicio))*40/60)+'px';
        bloco.title=(e.nome ?? e.compromisso ?? 'Estágio')+' · '+faixa(e);
        bloco.append(criar('b',e.nome ?? e.compromisso ?? 'Estágio'),criar('small',e.inicio+'–'+e.fim));
        trilha.append(bloco);
      }
      coluna.append(trilha);
      return coluna;
    }));
    for (const id of ['bloqueios', 'compromissos']) {
      const itens = bloqueios.filter(b => Boolean(b.compromisso) === (id === 'compromissos'));
      $(id).replaceChildren(...itens.map(b => botao(
        'Remover ' + (b.compromisso ? b.compromisso + ' · ' : '') + faixa(b), () => {
          bloqueios = bloqueios.filter(item => item !== b);
          atualizar();
        }
      )));
    }
    const busca = normalizar($('busca').value.trim());
    const filtro = $('filtro').value;
    const pendentes = disciplinas.filter(d => !concluidas.has(d.referencia ?? d.codigo));
    const comTurmas = pendentes.filter(d => turmasPorCodigo.get(d.codigo).length);
    const totalDisciplinas = new Set(comTurmas.map(d => d.referencia ?? d.codigo)).size;
    $('cobertura').textContent = totalDisciplinas === 1
      ? '1 disciplina ofertada ainda não concluída'
      : totalDisciplinas + ' disciplinas ofertadas ainda não concluídas';
    const visiveis = pendentes.filter(d => {
      const codigoMatriz = d.referencia ?? d.codigo;
      const exibir = busca || d.tipo === 'Obrigatória' || turmasPorCodigo.get(d.codigo).length;
      return exibir && (!filtro || d.tipo === filtro) && normalizar(d.codigo + ' ' + codigoMatriz + ' ' + d.nome).includes(busca);
    });
    visiveis.sort((a, b) => Number(!turmasPorCodigo.get(a.codigo).length) - Number(!turmasPorCodigo.get(b.codigo).length));
    const linhas = visiveis.map(d => {
      const linha = criar('article', '', 'disc');
      linha.dataset.codigo = d.codigo;
      linha.append(criar('h3', `${d.codigo} · ${d.nome}`), criar('small', d.comunicado ? (d.referencia ? 'Facultativa · equivalente a ' + d.referencia : 'Facultativa · disciplina nova') : d.referencia ? 'Oferta com outro código · equivalência com ' + d.referencia + ' a confirmar' : d.periodo ? d.periodo + 'º período · ' + d.tipo : d.tipo));
      const turmas = turmasPorCodigo.get(d.codigo);
      if (d.comunicado) {
        const orientacao = d.referencia
          ? 'Solicite matrícula como facultativa. Depois, peça ao Colegiado o reconhecimento da equivalência com ' + d.referencia + '.'
          : 'Solicite matrícula como facultativa. Após concluir, você pode pedir ao Colegiado a alteração para eletiva mediante requerimento.';
        linha.append(criar('p', orientacao));
      }

      if (!turmas.length) {
        const outros = disciplinas.filter(item => item.referencia === d.codigo).map(item => item.codigo);
        linha.append(criar('p', outros.length
          ? 'Sem turma pelo código ' + d.codigo + '. Oferta com o mesmo nome: ' + outros.join(', ') + '. Veja as orientações na ficha da turma.'
          : 'Nenhuma turma deste código foi localizada na oferta consultada de ' + oferta.semestre + '.'));
      }
      for (const t of turmas) {
        const card = criar('div', '', 'turma');
        card.dataset.turma = t.turma;
        const resultado = avaliar(d, t, perfil);
        card.dataset.status = resultado.status;
        card.append(criar('strong', 'Turma ' + t.turma));
        const nomes = t.docentes?.nomes ?? (d.docente ? [d.docente] : []);
        const docentes = criar('small', nomes.length
          ? [...nomes, t.predio ?? t.docentes?.local ?? d.local].filter(Boolean).join(' · ')
          : t.docentes?.fonte ? 'Docente não informado no Zeppelin' : 'Docência não confirmada na fonte consultada');
        if (t.docentes?.fonte) {
          const fonteDocentes = criar('a', 'Fonte dos docentes');
          fonteDocentes.href = t.docentes.fonte;
          docentes.append(' · ', fonteDocentes);
        }
        card.append(docentes);
        if (t.encontros.length) card.append(criar('p', t.encontros.map(faixa).join(' · ')));
        for (const motivo of resultado.motivos) card.append(criar('p', motivo, 'motivo'));
        if (t.situacao === 'confirmada_comunicado') card.append(criar('small', 'Horário informado no comunicado do DECOM.'));
        if (t.fonte) {
          const link = criar('a', t.situacao === 'confirmada_zeppelin' ? 'Fonte: Zeppelin' : 'Fonte do registro');
          link.href = t.fonte;
          card.append(link);
        }
        if (t.situacao === 'confirmada_decom_cruzamento_zeppelin_pendente') card.append(criar('small', 'Confirmada pelo DECOM · conferência no Zeppelin pendente'));
        if (resultado.status === 'compativel') {
          const selecionada = escolhidas.includes(t);
          card.append(botao(selecionada ? 'Remover da grade' : (perfil.somenteHorarios || d.referencia) ? 'Adicionar à simulação' : 'Adicionar à grade', () => {
            const codigoCurricular = d.referencia ?? d.codigo;
            escolhidas = escolhidas.filter(item => {
              const outra = porCodigo.get(item.codigo);
              return (outra.referencia ?? outra.codigo) !== codigoCurricular;
            });
            if (!selecionada) escolhidas.push(t);
            atualizar();
          }));
        }
        linha.append(card);
      }
      return linha;
    });
    $('lista').replaceChildren(...(linhas.length ? linhas : [criar('p', 'Nenhuma turma corresponde aos filtros e às disciplinas que faltam.')]));
  }

  $('cenario').onchange = () => {
    const caso = cenarios[$('cenario').value];
    concluidas.clear();
    (caso?.concluidas ?? []).forEach(c => concluidas.add(c));
    caixas.forEach((caixa, codigo) => { caixa.checked = concluidas.has(codigo); });
    $('somenteHorarios').checked = false;
    $('horas').value = Math.max(0, (caso?.horas_integralizadas ?? 0) - somarHoras(concluidas));
    $('filtro').value = caso?.caso === 'Eletiva' ? 'Eletiva' : '';
    $('busca').value = '';
    $('mensagem').textContent = '';
    bloqueios = (caso?.bloqueios ?? []).map(b => ({ ...b }));
    escolhidas = (caso?.grade ?? []).map(g => turmasPorCodigo.get(g.codigo)?.find(t => t.turma === g.turma)).filter(Boolean);
    atualizar();
  };
  for (const id of ['horas','horasSemestre','busca','filtro','somenteHorarios']) $(id).oninput = atualizar;
  function registrarBloqueio(evento, diaId, inicioId, fimId, mensagemId, compromisso) {
    evento.preventDefault();
    const inicio = $(inicioId).value;
    const fim = $(fimId).value;
    if (compromisso === '') {
      $(mensagemId).textContent = 'Informe o nome do compromisso.';
      return;
    }
    if (!inicio || !fim || inicio >= fim) {
      $(mensagemId).textContent = 'O fim precisa ser posterior ao início.';
      return;
    }
    const selecionado = $(diaId).value;
    for (const dia of selecionado === 'todos' ? diaUtil : [selecionado]) {
      if (!bloqueios.some(b => b.dia === dia && b.inicio === inicio && b.fim === fim && b.compromisso === compromisso)) {
        bloqueios.push({ dia, inicio, fim, compromisso });
      }
    }
    $(mensagemId).textContent = compromisso ? 'Compromisso registrado.' : 'Horário de estágio registrado.';
    atualizar();
  }

  $('bloquear').onsubmit = evento => registrarBloqueio(evento, 'dia', 'inicio', 'fim', 'mensagem');
  $('compromisso').onsubmit = evento => registrarBloqueio(
    evento, 'diaCompromisso', 'inicioCompromisso', 'fimCompromisso', 'mensagemCompromisso',
    $('nomeCompromisso').value.trim()
  );
  if (!demonstracao) {
    try {
      const salvo = JSON.parse(localStorage.getItem(chave));
      if (salvo) {
        for (const codigo of salvo.concluidas ?? []) {
          if (!caixas.has(codigo)) continue;
          concluidas.add(codigo);
          caixas.get(codigo).checked = true;
        }
        horasAvulsasLegadas = salvo.horasAdicionais ?? Math.max(0, (salvo.horas || 0) - somarHoras(concluidas));
        const anteriores = salvo.horasPorComponente ?? {};
        requisitos.get('atv').entrada.value = anteriores.atv ??
          (Number(anteriores.atividades ?? 0) + Number(anteriores.atividadesExt ?? 0));
        requisitos.get('facultativas').entrada.value = anteriores.facultativas ?? 0;
        extensaoConfirmada = Number(anteriores.extensao) || 0;
        $('somenteHorarios').checked = salvo.somenteHorarios === true;
        if (salvo.semestre === oferta.semestre || salvo.oferta === oferta.versao || (oferta.semestre === '2026/2' && salvo.oferta === '2026-2-2026-11-27-zeppelin')) {
          bloqueios = salvo.bloqueios ?? [];
          escolhidas = (salvo.grade ?? []).map(g => turmasPorCodigo.get(g.codigo)?.find(t => t.turma === g.turma)).filter(Boolean);
        }
      }
    } catch { /* Primeiro acesso ou histórico indisponível. */ }
  }
  atualizar();
}

carregarBase().then(base => {
  const seletor = $('curriculo');
  seletor.disabled = false;
  seletor.value = '';
  $('fonte').textContent = 'Período ' + base.oferta.semestre;
  seletor.onchange = () => {
    $('erro').hidden = true;
    $('planejamento').hidden = true;
    try {
      iniciar(prepararBase(base, seletor.value));
      $('planejamento').hidden = false;
    } catch (erro) {
      $('erro').textContent = 'Não foi possível abrir este currículo. ' + erro.message;
      $('erro').hidden = false;
      console.error(erro);
    }
  };
  if (new URLSearchParams(location.search).get('modo') === 'demonstracao') {
    seletor.value = '5';
    seletor.onchange();
  }
}).catch(erro => {
  $('fonte').textContent = 'Período indisponível';
  $('erro').hidden = false;
  $('erro').textContent = erro.message;
});
