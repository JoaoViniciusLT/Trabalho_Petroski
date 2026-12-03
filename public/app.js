// Tela do UIMarmita (camada de apresentação). Só chama a API; nenhuma conta é feita aqui.
// Segurança: os dados sempre entram na página com textContent, nunca com innerHTML (evita XSS).

const DIAS = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo'];
const $ = (id) => document.getElementById(id);
let marmitaAberta = null;

function mostrar(texto, tipo) {
  const el = $('mensagem');
  el.textContent = texto;
  el.className = tipo;
}

function lerNome() {
  try {
    return localStorage.getItem('usuario') || '';
  } catch {
    return '';
  }
}

function salvarNome(nome) {
  try {
    localStorage.setItem('usuario', nome);
  } catch {
    // Sem armazenamento (ex.: janela anônima): o nome vale só nesta página.
  }
}

// Chama a API. Escritas levam o nome no cabeçalho X-Usuario (RF-06), codificado para aceitar acentos.
async function api(metodo, url, corpo) {
  const opcoes = { method: metodo, headers: {} };
  if (metodo !== 'GET') {
    opcoes.headers['X-Usuario'] = encodeURIComponent($('usuario').value.trim());
  }
  if (corpo !== undefined) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(corpo);
  }
  const res = await fetch(url, opcoes);
  const dados = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(dados && dados.erro ? dados.erro : `Erro ${res.status}`);
  return dados;
}

// Executa uma ação da tela, mostra erro ou sucesso e atualiza as listas.
async function executar(acao, sucesso) {
  try {
    await acao();
    mostrar(sucesso, 'ok');
    await atualizarTudo();
  } catch (e) {
    mostrar(e.message, 'erro');
  }
}

function celula(linha, texto) {
  const td = document.createElement('td');
  td.textContent = texto;
  linha.appendChild(td);
  return td;
}

function botao(td, texto, aoClicar) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  b.addEventListener('click', aoClicar);
  td.appendChild(b);
}

function formatar(numero) {
  return Number(numero).toFixed(1).replace('.', ',');
}

// ---------- Alimentos ----------

function limparFormAlimento() {
  $('form-alimento').reset();
  $('alimento-id').value = '';
  $('alimento-salvar').textContent = 'Cadastrar';
  $('alimento-cancelar').hidden = true;
}

async function carregarAlimentos() {
  const alimentos = await api('GET', '/alimentos');
  const corpo = $('lista-alimentos');
  corpo.replaceChildren();
  const select = $('item-alimento');
  select.replaceChildren();
  for (const a of alimentos) {
    const linha = document.createElement('tr');
    celula(linha, a.nome);
    celula(linha, a.categoria);
    celula(linha, formatar(a.proteina_100g));
    const acoes = celula(linha, '');
    botao(acoes, 'Editar', () => {
      $('alimento-id').value = a.id;
      $('alimento-nome').value = a.nome;
      $('alimento-categoria').value = a.categoria;
      $('alimento-proteina').value = a.proteina_100g;
      $('alimento-salvar').textContent = 'Salvar';
      $('alimento-cancelar').hidden = false;
    });
    botao(acoes, 'Excluir', () => executar(() => api('DELETE', `/alimentos/${a.id}`), 'Alimento excluído'));
    corpo.appendChild(linha);
    select.appendChild(new Option(`${a.nome} (${formatar(a.proteina_100g)} g/100 g)`, a.id));
  }
}

$('form-alimento').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const id = $('alimento-id').value;
  const dados = {
    nome: $('alimento-nome').value,
    categoria: $('alimento-categoria').value,
    proteina_100g: Number($('alimento-proteina').value),
  };
  executar(async () => {
    await (id ? api('PUT', `/alimentos/${id}`, dados) : api('POST', '/alimentos', dados));
    limparFormAlimento();
  }, id ? 'Alimento atualizado' : 'Alimento cadastrado');
});
$('alimento-cancelar').addEventListener('click', limparFormAlimento);

// ---------- Marmitas ----------

async function carregarMarmitas() {
  const marmitas = await api('GET', '/marmitas');
  const corpo = $('lista-marmitas');
  corpo.replaceChildren();
  for (const m of marmitas) {
    const linha = document.createElement('tr');
    celula(linha, m.nome);
    celula(linha, m.dia_semana);
    celula(linha, `${formatar(m.proteina_total)} g`);
    const acoes = celula(linha, '');
    botao(acoes, 'Abrir', () => {
      marmitaAberta = m.id;
      carregarDetalhe().catch((e) => mostrar(e.message, 'erro'));
    });
    botao(acoes, 'Excluir', () => {
      if (marmitaAberta === m.id) marmitaAberta = null;
      executar(() => api('DELETE', `/marmitas/${m.id}`), 'Marmita excluída');
    });
    corpo.appendChild(linha);
  }
}

async function carregarDetalhe() {
  const painel = $('detalhe-marmita');
  if (marmitaAberta === null) {
    painel.hidden = true;
    return;
  }
  const m = await api('GET', `/marmitas/${marmitaAberta}`);
  painel.hidden = false;
  $('detalhe-titulo').textContent = `${m.nome} (${m.dia_semana})`;
  $('detalhe-total').textContent = formatar(m.proteina_total);
  const corpo = $('lista-itens');
  corpo.replaceChildren();
  for (const item of m.itens) {
    const linha = document.createElement('tr');
    celula(linha, item.alimento);
    const tdGramas = celula(linha, '');
    const campo = document.createElement('input');
    campo.type = 'number';
    campo.min = '1';
    campo.max = '2000';
    campo.value = item.gramas;
    tdGramas.appendChild(campo);
    const acoes = celula(linha, '');
    botao(acoes, 'Alterar', () => executar(
      () => api('PUT', `/marmitas/${m.id}/itens/${item.id}`, { gramas: Number(campo.value) }),
      'Quantidade alterada',
    ));
    botao(acoes, 'Remover', () => executar(
      () => api('DELETE', `/marmitas/${m.id}/itens/${item.id}`),
      'Item removido',
    ));
    corpo.appendChild(linha);
  }
}

$('form-marmita').addEventListener('submit', (ev) => {
  ev.preventDefault();
  executar(async () => {
    const criada = await api('POST', '/marmitas', { nome: $('marmita-nome').value, dia_semana: $('marmita-dia').value });
    marmitaAberta = criada.id;
    $('form-marmita').reset();
  }, 'Marmita criada');
});

$('form-item').addEventListener('submit', (ev) => {
  ev.preventDefault();
  executar(async () => {
    await api('POST', `/marmitas/${marmitaAberta}/itens`, {
      alimento_id: Number($('item-alimento').value),
      gramas: Number($('item-gramas').value),
    });
    $('item-gramas').value = '';
  }, 'Alimento adicionado');
});

// ---------- Histórico ----------

function resumirMudanca(r) {
  if (r.acao === 'criar') return JSON.stringify(r.depois);
  if (r.acao === 'excluir') return JSON.stringify(r.antes);
  const partes = [];
  for (const campo of Object.keys(r.depois)) {
    if (JSON.stringify(r.antes[campo]) !== JSON.stringify(r.depois[campo])) {
      partes.push(`${campo}: ${r.antes[campo]} → ${r.depois[campo]}`);
    }
  }
  return partes.join('\n') || 'sem mudança';
}

async function carregarHistorico() {
  const registros = await api('GET', '/historico');
  const corpo = $('lista-historico');
  corpo.replaceChildren();
  for (const r of registros) {
    const linha = document.createElement('tr');
    celula(linha, new Date(r.data_hora).toLocaleString('pt-BR'));
    celula(linha, r.usuario);
    celula(linha, r.acao);
    celula(linha, `${r.entidade} #${r.entidade_id}`);
    celula(linha, resumirMudanca(r)).className = 'mudanca';
    corpo.appendChild(linha);
  }
}

$('atualizar-historico').addEventListener('click', () => carregarHistorico().catch((e) => mostrar(e.message, 'erro')));

// ---------- Início ----------

async function atualizarTudo() {
  await carregarAlimentos();
  await carregarMarmitas();
  await carregarDetalhe();
  await carregarHistorico();
}

for (const dia of DIAS) $('marmita-dia').appendChild(new Option(dia, dia));
$('usuario').value = lerNome();
$('usuario').addEventListener('change', () => salvarNome($('usuario').value.trim()));
atualizarTudo().catch((e) => mostrar(e.message, 'erro'));
