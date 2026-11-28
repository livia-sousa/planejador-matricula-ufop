import { carregarBase } from './base.mjs';
import { avaliar, dias, faixa } from './regras.mjs';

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

function iniciar({ curriculo, oferta, cenarios }) {
  const disciplinas = curriculo.disciplinas;
  const porCodigo = new Map(disciplinas.map(d => [d.codigo, d]));
  const turmasPorCodigo = new Map(disciplinas.map(d => [d.codigo, []]));
  oferta.turmas.forEach(t => turmasPorCodigo.get(t.codigo).push(t));
  const concluidas = new Set();
  let bloqueios = [];
  let escolhidas = [];
  const caixas = new Map();
  const diaUtil = Object.keys(dias).slice(0, 5);
  $('fonte').textContent = `Oferta ${oferta.semestre} · versão ${oferta.versao} · recorte do currículo ${curriculo.curriculo}`;
  Object.entries(dias).forEach(([id, nome]) => $('dia').add(new Option(nome, id)));
  cenarios.forEach((c, i) => $('cenario').add(new Option(c.caso, i)));
  for (const d of disciplinas) {
    const rotulo = criar('label');
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.onchange = () => {
      if (caixa.checked) concluidas.add(d.codigo);
      else concluidas.delete(d.codigo);
      atualizar();
    };
    caixas.set(d.codigo, caixa);
    rotulo.append(caixa, ` ${d.codigo} · ${d.nome}`);
    $('concluidas').append(rotulo);
  }

  function atualizar() {
    const perfil = { concluidas, horas: Number($('horas').value), bloqueios, escolhidas };
    const mantidas = escolhidas.filter(t => avaliar(porCodigo.get(t.codigo), t, perfil).status === 'compativel');
    if (mantidas.length < escolhidas.length) $('mensagem').textContent = 'A grade foi ajustada. Veja os motivos nas turmas removidas.';
    escolhidas = mantidas;
    perfil.escolhidas = escolhidas;
    $('resumo').textContent = escolhidas.length ? `${escolhidas.length} turma(s) na grade` : 'Adicione uma turma compatível para montar sua semana.';
    const aulas = escolhidas.flatMap(t => t.encontros.map(e => ({ ...e, nome: `${t.codigo} · turma ${t.turma}` })));
    const minuto = hora => Number(hora.slice(0,2))*60 + Number(hora.slice(3));
    const eventosSemana = [...aulas,...bloqueios];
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
        bloco.title=(e.nome??'Estágio')+' · '+faixa(e);
        bloco.append(criar('b',e.nome??'Estágio'),criar('small',e.inicio+'–'+e.fim));
        trilha.append(bloco);
      }
      coluna.append(trilha);
      return coluna;
    }));
    $('bloqueios').replaceChildren(...bloqueios.map(b => botao('Remover ' + faixa(b), () => {
      bloqueios = bloqueios.filter(item => item !== b);
      atualizar();
    })));
    const normalizar = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const busca = normalizar($('busca').value.trim());
    const filtro = $('filtro').value;
    const visiveis = disciplinas.filter(d => (!filtro || d.tipo === filtro) && normalizar(d.codigo + ' ' + d.nome).includes(busca));
    const linhas = visiveis.map(d => {
      const linha = criar('article', '', 'disc');
      linha.dataset.codigo = d.codigo;
      linha.append(criar('h3', `${d.codigo} · ${d.nome}`), criar('small', d.tipo));
      const turmas = turmasPorCodigo.get(d.codigo);
      if (!turmas.length) linha.append(criar('p', 'Turmas sem horário nesta base.'));
      for (const t of turmas) {
        const card = criar('div', '', 'turma');
        card.dataset.turma = t.turma;
        const resultado = avaliar(d, t, perfil);
        card.dataset.status = resultado.status;
        card.append(criar('strong', 'Turma ' + t.turma));
        if (t.encontros.length) card.append(criar('p', t.encontros.map(faixa).join(' · ')));
        for (const motivo of resultado.motivos) card.append(criar('p', motivo, 'motivo'));
        const link = criar('a', t.situacao === 'confirmada_zeppelin' ? 'Fonte: Zeppelin' : 'Fonte do registro');
        link.href = t.fonte;
        card.append(link);
        if (t.conferencia_decom?.situacao === 'divergencia_pendente_de_esclarecimento') card.append(criar('small', 'Divergência entre fontes pendente de esclarecimento. Horário exibido conforme o Zeppelin.'));
        if (t.situacao === 'confirmada_decom_cruzamento_zeppelin_pendente') card.append(criar('small', 'Confirmada pelo DECOM · conferência no Zeppelin pendente'));
        if (resultado.status === 'compativel') {
          const selecionada = escolhidas.includes(t);
          card.append(botao(selecionada ? 'Remover da grade' : 'Adicionar à grade', () => {
            escolhidas = escolhidas.filter(item => item.codigo !== t.codigo);
            if (!selecionada) escolhidas.push(t);
            atualizar();
          }));
        }
        linha.append(card);
      }
      return linha;
    });
    $('lista').replaceChildren(...(linhas.length ? linhas : [criar('p', 'Nenhuma disciplina encontrada.')]));
  }

  $('cenario').onchange = () => {
    const caso = cenarios[$('cenario').value];
    concluidas.clear();
    (caso?.concluidas ?? []).forEach(c => concluidas.add(c));
    caixas.forEach((caixa, codigo) => { caixa.checked = concluidas.has(codigo); });
    $('horas').value = caso?.horas_integralizadas ?? 0;
    $('filtro').value = caso?.caso === 'Eletiva' ? 'Eletiva' : '';
    $('busca').value = '';
    $('mensagem').textContent = '';
    bloqueios = (caso?.bloqueios ?? []).map(b => ({ ...b }));
    escolhidas = (caso?.grade ?? []).map(g => turmasPorCodigo.get(g.codigo)?.find(t => t.turma === g.turma)).filter(Boolean);
    atualizar();
  };
  for (const id of ['horas','busca','filtro']) $(id).oninput = atualizar;
  $('bloquear').onsubmit = evento => {
    evento.preventDefault();
    const inicio = $('inicio').value, fim = $('fim').value;
    if (!inicio || !fim || inicio >= fim) {
      $('mensagem').textContent = 'O fim precisa ser posterior ao início.';
      return;
    }
    const selecionado = $('dia').value;
    for (const dia of selecionado === 'todos' ? diaUtil : [selecionado]) {
      if (!bloqueios.some(b => b.dia === dia && b.inicio === inicio && b.fim === fim)) bloqueios.push({ dia, inicio, fim });
    }
    $('mensagem').textContent = 'Horário de estágio registrado.';
    atualizar();
  };
  atualizar();
}

carregarBase().then(iniciar).catch(erro => {
  $('fonte').textContent = 'Oferta indisponível';
  $('erro').hidden = false;
  $('erro').textContent = erro.message;
});
