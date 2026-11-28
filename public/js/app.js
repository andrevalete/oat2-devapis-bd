import { api } from './api.js';

/* ---------- utilidades ---------- */
// Cria elementos HTML de forma segura (textos nunca viram HTML).
const h = (tag, attrs = {}, ...filhos) => {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(attrs)) {
    if (valor == null || valor === false) continue;
    if (chave.startsWith('on')) el.addEventListener(chave.slice(2), valor);
    else if (valor === true) el.setAttribute(chave, '');
    else el.setAttribute(chave, valor);
  }
  for (const filho of filhos.flat()) {
    if (filho != null && filho !== false) el.append(filho.nodeType ? filho : String(filho));
  }
  return el;
};

const fmtDataHora = (v) => new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const fmtData = (v) => new Date(v).toLocaleDateString('pt-BR', { timeZone: 'UTC' }); // data sem fuso
const fmtCpf = (v) => String(v ?? '').replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
const paraInputDataHora = (v) => {
  const d = new Date(v);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const idade = (v) => {
  const nasc = new Date(v);
  const hoje = new Date();
  let anos = hoje.getFullYear() - nasc.getUTCFullYear();
  const antes = hoje.getMonth() < nasc.getUTCMonth() || (hoje.getMonth() === nasc.getUTCMonth() && hoje.getDate() < nasc.getUTCDate());
  return antes ? anos - 1 : anos;
};

const ROTULO_STATUS = { agendada: 'Agendada', realizada: 'Realizada', cancelada: 'Cancelada' };
const STATUS_OPCOES = Object.entries(ROTULO_STATUS);
const selo = (s) => h('span', { class: `status ${s}` }, ROTULO_STATUS[s] ?? s);
const resumoConsulta = (c) =>
  `${fmtDataHora(c.dataHora)} — ${c.paciente?.nome ?? 'paciente removido'} com ${c.profissional?.nome ?? 'profissional removido'}`;

let temporizador;
function aviso(mensagem, falha = false) {
  const el = document.getElementById('aviso');
  el.textContent = mensagem;
  el.className = falha ? 'erro-aviso' : '';
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { el.textContent = ''; }, 3500);
}

/* ---------- opções dos campos que apontam para outro cadastro ---------- */
const opcoes = {
  async pacientes() {
    return (await api.listar('pacientes')).map((p) => [p._id, `${p.nome} (CPF ${fmtCpf(p.cpf)})`]);
  },
  async profissionais() {
    return (await api.listar('profissionais')).map((p) => [p._id, `${p.nome} — ${p.especialidade}`]);
  },
  // livres: só consultas que ainda aceitam prontuário (não canceladas e sem prontuário)
  async consultas({ livres = false, atual = '' } = {}) {
    let lista = await api.listar('consultas');
    if (livres) {
      const usadas = new Set((await api.listar('prontuarios')).map((p) => p.consulta?._id));
      lista = lista.filter((c) => c._id === atual || (c.status !== 'cancelada' && !usadas.has(c._id)));
    }
    return lista.map((c) => [c._id, resumoConsulta(c)]);
  },
};

/* ---------- descrição das telas (colunas, campos e filtros) ---------- */
const telas = {
  pacientes: {
    titulo: 'Pacientes', singular: 'Paciente', novo: 'Novo paciente',
    msgSalvo: 'Paciente salvo.', msgExcluido: 'Paciente excluído.',
    vazio: 'Nenhum paciente cadastrado. Use "Novo paciente" para começar.',
    nome: (r) => r.nome,
    filtros: [
      { nome: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { nome: 'cpf', rotulo: 'CPF', tipo: 'texto' },
    ],
    colunas: [
      { rotulo: 'Nome', valor: (r) => r.nome },
      { rotulo: 'CPF', valor: (r) => fmtCpf(r.cpf), classe: 'num' },
      { rotulo: 'Nascimento', valor: (r) => `${fmtData(r.dataNascimento)} (${idade(r.dataNascimento)} anos)` },
      { rotulo: 'Telefone', valor: (r) => r.telefone },
    ],
    campos: [
      { nome: 'nome', rotulo: 'Nome completo', tipo: 'text', obrigatorio: true },
      { nome: 'cpf', rotulo: 'CPF', tipo: 'text', obrigatorio: true, dica: 'Pode digitar só os números.', ver: fmtCpf },
      { nome: 'dataNascimento', rotulo: 'Data de nascimento', tipo: 'date', obrigatorio: true, ver: (v) => `${fmtData(v)} (${idade(v)} anos)` },
      { nome: 'telefone', rotulo: 'Telefone', tipo: 'tel', obrigatorio: true },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email' },
      { nome: 'endereco', rotulo: 'Endereço', tipo: 'text' },
    ],
  },

  profissionais: {
    titulo: 'Profissionais', singular: 'Profissional', novo: 'Novo profissional',
    msgSalvo: 'Profissional salvo.', msgExcluido: 'Profissional excluído.',
    vazio: 'Nenhum profissional cadastrado. Use "Novo profissional" para começar.',
    nome: (r) => r.nome,
    filtros: [
      { nome: 'nome', rotulo: 'Nome', tipo: 'texto' },
      { nome: 'especialidade', rotulo: 'Especialidade', tipo: 'texto' },
    ],
    colunas: [
      { rotulo: 'Nome', valor: (r) => r.nome },
      { rotulo: 'Especialidade', valor: (r) => r.especialidade },
      { rotulo: 'Registro', valor: (r) => r.registro },
      { rotulo: 'Telefone', valor: (r) => r.telefone ?? '' },
    ],
    campos: [
      { nome: 'nome', rotulo: 'Nome', tipo: 'text', obrigatorio: true },
      { nome: 'especialidade', rotulo: 'Especialidade', tipo: 'text', obrigatorio: true },
      { nome: 'registro', rotulo: 'Registro profissional', tipo: 'text', obrigatorio: true, dica: 'Exemplo: CRM-BA 00000. Não pode repetir.' },
      { nome: 'telefone', rotulo: 'Telefone', tipo: 'tel' },
      { nome: 'email', rotulo: 'E-mail', tipo: 'email' },
    ],
  },

  consultas: {
    titulo: 'Consultas', singular: 'Consulta', novo: 'Nova consulta',
    msgSalvo: 'Consulta salva.', msgExcluido: 'Consulta excluída.',
    vazio: 'Nenhuma consulta cadastrada. Cadastre um paciente e um profissional antes de agendar.',
    nome: (r) => resumoConsulta(r),
    filtros: [
      { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: STATUS_OPCOES },
      { nome: 'paciente', rotulo: 'Paciente', tipo: 'ref', ref: 'pacientes' },
      { nome: 'profissional', rotulo: 'Profissional', tipo: 'ref', ref: 'profissionais' },
    ],
    colunas: [
      { rotulo: 'Data e hora', valor: (r) => fmtDataHora(r.dataHora), classe: 'num' },
      { rotulo: 'Paciente', valor: (r) => r.paciente?.nome ?? '' },
      { rotulo: 'Profissional', valor: (r) => r.profissional?.nome ?? '' },
      { rotulo: 'Motivo', valor: (r) => r.motivo },
      { rotulo: 'Status', valor: (r) => selo(r.status) },
    ],
    campos: [
      { nome: 'paciente', rotulo: 'Paciente', tipo: 'ref', ref: 'pacientes', obrigatorio: true, ver: (v) => `${v.nome} (CPF ${fmtCpf(v.cpf)})` },
      { nome: 'profissional', rotulo: 'Profissional', tipo: 'ref', ref: 'profissionais', obrigatorio: true, ver: (v) => `${v.nome} — ${v.especialidade}` },
      { nome: 'dataHora', rotulo: 'Data e hora', tipo: 'datetime', obrigatorio: true, ver: fmtDataHora },
      { nome: 'motivo', rotulo: 'Motivo', tipo: 'text', obrigatorio: true },
      { nome: 'status', rotulo: 'Status', tipo: 'select', opcoes: STATUS_OPCOES, padrao: 'agendada', obrigatorio: true, ver: selo },
    ],
  },

  prontuarios: {
    titulo: 'Prontuários', singular: 'Prontuário', novo: 'Novo prontuário',
    msgSalvo: 'Prontuário salvo.', msgExcluido: 'Prontuário excluído.',
    vazio: 'Nenhum prontuário cadastrado. Ele é criado a partir de uma consulta.',
    nome: (r) => resumoConsulta(r.consulta ?? {}),
    filtros: [],
    colunas: [
      { rotulo: 'Consulta', valor: (r) => (r.consulta ? fmtDataHora(r.consulta.dataHora) : ''), classe: 'num' },
      { rotulo: 'Paciente', valor: (r) => r.consulta?.paciente?.nome ?? '' },
      { rotulo: 'Profissional', valor: (r) => r.consulta?.profissional?.nome ?? '' },
      { rotulo: 'Diagnóstico', valor: (r) => r.diagnostico },
    ],
    campos: [
      { nome: 'consulta', rotulo: 'Consulta', tipo: 'ref', ref: 'consultas', livres: true, obrigatorio: true, travado: true, ver: resumoConsulta,
        dica: 'Só aparecem consultas não canceladas e sem prontuário. Ao salvar, a consulta passa para "realizada".' },
      { nome: 'diagnostico', rotulo: 'Diagnóstico', tipo: 'textarea', obrigatorio: true },
      { nome: 'prescricao', rotulo: 'Prescrição', tipo: 'textarea' },
      { nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' },
    ],
  },
};

/* ---------- janela (cadastro, detalhes e exclusão) ---------- */
const janela = document.getElementById('janela');
janela.addEventListener('click', (e) => { if (e.target === janela) janela.close(); });

function abrirJanela(...conteudo) {
  janela.replaceChildren(h('div', { class: 'janela-corpo' }, conteudo));
  if (!janela.open) janela.showModal();
}

function mostrarErro(caixa, erro) {
  caixa.replaceChildren(erro.message, erro.detalhes?.length ? h('ul', {}, erro.detalhes.map((d) => h('li', {}, d))) : null);
  caixa.hidden = false;
}

let recarregar = () => {};

async function criarEntrada(campo, registro, editando) {
  const bruto = registro?.[campo.nome];
  const valor = campo.tipo === 'ref' ? (bruto?._id ?? bruto ?? '') : (bruto ?? campo.padrao ?? '');
  const comum = { id: `campo-${campo.nome}`, name: campo.nome, required: campo.obrigatorio, disabled: editando && campo.travado };

  if (campo.tipo === 'textarea') return h('textarea', { ...comum, rows: 3 }, valor);

  if (campo.tipo === 'select' || campo.tipo === 'ref') {
    const lista = campo.tipo === 'select' ? campo.opcoes : await opcoes[campo.ref]({ livres: campo.livres, atual: valor });
    return h('select', comum,
      campo.tipo === 'ref' ? h('option', { value: '' }, 'Selecione') : null,
      lista.map(([v, rotulo]) => h('option', { value: v, selected: v === valor }, rotulo)));
  }

  let texto = valor;
  if (valor && campo.tipo === 'date') texto = String(valor).slice(0, 10);
  if (valor && campo.tipo === 'datetime') texto = paraInputDataHora(valor);
  return h('input', { ...comum, type: campo.tipo === 'datetime' ? 'datetime-local' : campo.tipo, value: texto });
}

async function abrirFormulario(chave, registro) {
  const t = telas[chave];
  const editando = Boolean(registro);
  const caixaErro = h('div', { class: 'erro', role: 'alert', hidden: true });
  const entradas = {};
  const blocos = [];

  try {
    for (const campo of t.campos) {
      const el = await criarEntrada(campo, registro, editando);
      entradas[campo.nome] = el;
      blocos.push(h('div', { class: 'campo' },
        h('label', { for: el.id }, campo.rotulo, campo.obrigatorio ? h('span', { class: 'obrigatorio', 'aria-hidden': 'true' }, ' *') : null),
        el,
        campo.dica ? h('span', { class: 'dica' }, campo.dica) : null));
    }
  } catch (erro) {
    aviso(erro.message, true);
    return;
  }

  const salvar = h('button', { class: 'botao primario', type: 'submit' }, editando ? 'Salvar alterações' : `Cadastrar ${t.singular.toLowerCase()}`);

  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      caixaErro.hidden = true;
      salvar.disabled = true;
      try {
        const dados = {};
        for (const campo of t.campos) {
          const el = entradas[campo.nome];
          if (el.disabled) continue;
          let v = el.value.trim();
          if (campo.tipo === 'datetime' && v) v = new Date(v).toISOString();
          if (v === '' && !editando) continue; // campo opcional vazio no cadastro: não envia
          dados[campo.nome] = v;
        }
        if (editando) await api.atualizar(chave, registro._id, dados);
        else await api.criar(chave, dados);
        janela.close();
        aviso(t.msgSalvo);
        await recarregar();
      } catch (erro) {
        mostrarErro(caixaErro, erro);
      } finally {
        salvar.disabled = false;
      }
    },
  },
  caixaErro, blocos,
  h('div', { class: 'rodape' }, h('button', { class: 'botao', type: 'button', onclick: () => janela.close() }, 'Cancelar'), salvar));

  abrirJanela(h('h3', {}, editando ? `Editar ${t.singular.toLowerCase()}` : t.novo), form);
  entradas[t.campos.find((c) => !(editando && c.travado)).nome].focus();
}

function abrirDetalhes(chave, registro) {
  const t = telas[chave];
  const valorVisivel = (campo) => {
    const v = registro[campo.nome];
    if (v == null || v === '') return '—';
    return campo.ver ? campo.ver(v, registro) : v;
  };
  const linhas = t.campos.map((c) => h('div', {}, h('dt', {}, c.rotulo), h('dd', {}, valorVisivel(c))));
  linhas.push(h('div', {}, h('dt', {}, 'Cadastrado em'), h('dd', {}, fmtDataHora(registro.createdAt))));
  linhas.push(h('div', {}, h('dt', {}, 'Código (_id)'), h('dd', {}, registro._id)));

  abrirJanela(
    h('h3', {}, `Detalhes de ${t.singular.toLowerCase()}`),
    h('dl', { class: 'detalhes' }, linhas),
    h('div', { class: 'rodape' },
      h('button', { class: 'botao', type: 'button', onclick: () => janela.close() }, 'Fechar'),
      h('button', { class: 'botao primario', type: 'button', onclick: () => abrirFormulario(chave, registro) }, 'Editar'))
  );
}

function confirmarExclusao(chave, registro) {
  const t = telas[chave];
  const caixaErro = h('div', { class: 'erro', role: 'alert', hidden: true });
  const excluir = h('button', {
    class: 'botao perigo', type: 'button',
    onclick: async () => {
      excluir.disabled = true;
      caixaErro.hidden = true;
      try {
        await api.excluir(chave, registro._id);
        janela.close();
        aviso(t.msgExcluido);
        await recarregar();
      } catch (erro) {
        mostrarErro(caixaErro, erro);
        excluir.disabled = false;
      }
    },
  }, `Excluir ${t.singular.toLowerCase()}`);

  abrirJanela(
    h('h3', {}, `Excluir ${t.singular.toLowerCase()}?`),
    caixaErro,
    h('p', {}, `${t.nome(registro)} será removido. Essa ação não pode ser desfeita.`),
    h('div', { class: 'rodape' }, h('button', { class: 'botao', type: 'button', onclick: () => janela.close() }, 'Cancelar'), excluir)
  );
}

/* ---------- telas ---------- */
const conteudo = document.getElementById('conteudo');

async function mostrarLista(chave) {
  const t = telas[chave];
  const filtros = {};
  const corpo = h('tbody');
  const vazio = h('p', { class: 'vazio', hidden: true });

  // barra de filtros
  const controles = [];
  try {
    for (const f of t.filtros) {
      let controle;
      if (f.tipo === 'texto') {
        let espera;
        controle = h('input', { type: 'search', oninput: (e) => {
          clearTimeout(espera);
          espera = setTimeout(() => { filtros[f.nome] = e.target.value.trim(); carregar(); }, 300);
        } });
      } else {
        const lista = f.tipo === 'select' ? f.opcoes : await opcoes[f.ref]();
        controle = h('select', { onchange: (e) => { filtros[f.nome] = e.target.value; carregar(); } },
          h('option', { value: '' }, 'Todos'), lista.map(([v, rotulo]) => h('option', { value: v }, rotulo)));
      }
      controles.push(h('label', {}, f.rotulo, controle));
    }
  } catch (erro) {
    aviso(erro.message, true);
  }

  const linha = (r) => h('tr', {},
    t.colunas.map((c) => h('td', { class: c.classe }, c.valor(r))),
    h('td', { class: 'acoes' },
      h('button', { class: 'texto', type: 'button', onclick: () => abrirDetalhes(chave, r) }, 'Detalhes'),
      h('button', { class: 'texto', type: 'button', onclick: () => abrirFormulario(chave, r) }, 'Editar'),
      h('button', { class: 'texto perigo', type: 'button', onclick: () => confirmarExclusao(chave, r) }, 'Excluir')));

  let ultima = 0;
  async function carregar() {
    const numero = ++ultima;
    try {
      const dados = await api.listar(chave, filtros);
      if (numero !== ultima) return; // chegou uma resposta mais nova
      corpo.replaceChildren(...dados.map(linha));
      vazio.textContent = Object.values(filtros).some(Boolean) ? 'Nenhum resultado para esses filtros.' : t.vazio;
      vazio.hidden = dados.length > 0;
    } catch (erro) {
      corpo.replaceChildren();
      vazio.textContent = erro.message;
      vazio.hidden = false;
    }
  }

  conteudo.replaceChildren(
    h('div', { class: 'topo' },
      h('h2', {}, t.titulo),
      h('button', { class: 'botao primario', type: 'button', onclick: () => abrirFormulario(chave) }, t.novo)),
    controles.length ? h('div', { class: 'filtros' }, controles) : null,
    h('div', { class: 'tabela-caixa' },
      h('table', {},
        h('thead', {}, h('tr', {}, t.colunas.map((c) => h('th', { scope: 'col' }, c.rotulo)), h('th', { 'aria-label': 'Ações' }))),
        corpo),
      vazio));

  recarregar = carregar;
  await carregar();
}

async function mostrarInicio() {
  recarregar = mostrarInicio;
  const topo = h('div', { class: 'topo' }, h('div', {}, h('h2', {}, 'Início'), h('p', { class: 'sub' }, 'Consultas agendadas a partir de hoje.')));
  conteudo.replaceChildren(topo);

  try {
    const [pacientes, profissionais, consultas, prontuarios] =
      await Promise.all(['pacientes', 'profissionais', 'consultas', 'prontuarios'].map((r) => api.listar(r)));

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);
    const proximas = consultas.filter((c) => c.status === 'agendada' && new Date(c.dataHora) >= hoje);

    const grupos = new Map();
    for (const c of proximas) {
      const dia = new Date(c.dataHora);
      dia.setHours(0, 0, 0, 0);
      if (!grupos.has(dia.getTime())) grupos.set(dia.getTime(), []);
      grupos.get(dia.getTime()).push(c);
    }
    const nomeDoDia = (ms) => {
      if (ms === hoje.getTime()) return 'Hoje';
      if (ms === amanha.getTime()) return 'Amanhã';
      return new Date(ms).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    };

    const resumo = h('dl', { class: 'resumo' },
      [['Pacientes', pacientes.length], ['Profissionais', profissionais.length], ['Consultas', consultas.length], ['Prontuários', prontuarios.length]]
        .map(([rotulo, total]) => h('div', {}, h('dt', {}, rotulo), h('dd', {}, total))));

    const agenda = grupos.size
      ? [...grupos].map(([ms, itens]) => h('section', { class: 'dia' },
          h('h4', {}, nomeDoDia(ms)),
          h('ul', { class: 'agenda' }, itens.map((c) => h('li', {},
            h('span', { class: 'hora' }, new Date(c.dataHora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })),
            h('div', {},
              h('div', { class: 'quem' }, c.paciente?.nome ?? 'Paciente removido'),
              h('div', { class: 'detalhe' }, `${c.motivo} · ${c.profissional?.nome ?? 'Profissional removido'}`)))))))
      : h('p', { class: 'vazio' }, 'Nenhuma consulta agendada. ', h('a', { href: '#consultas' }, 'Agende uma consulta.'));

    conteudo.replaceChildren(topo, resumo, agenda);
  } catch (erro) {
    conteudo.append(h('p', { class: 'erro' }, erro.message));
  }
}

/* ---------- menu e navegação ---------- */
const secoes = { inicio: { titulo: 'Início', mostrar: mostrarInicio } };
for (const chave of Object.keys(telas)) secoes[chave] = { titulo: telas[chave].titulo, mostrar: () => mostrarLista(chave) };

const nav = document.getElementById('nav');
for (const [chave, s] of Object.entries(secoes)) nav.append(h('a', { href: `#${chave}`, 'data-chave': chave }, s.titulo));

async function rotear() {
  const pedida = location.hash.slice(1);
  const chave = pedida in secoes ? pedida : 'inicio';
  nav.querySelectorAll('a').forEach((a) => {
    if (a.dataset.chave === chave) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = `${secoes[chave].titulo} · Controle de Consultas Médicas`;
  await secoes[chave].mostrar();
}

window.addEventListener('hashchange', rotear);
rotear();
