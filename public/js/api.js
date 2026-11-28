// Comunicação com a API (mesmo endereço do site, caminho /api).
async function requisicao(metodo, caminho, corpo) {
  let resposta;
  try {
    resposta = await fetch('/api' + caminho, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Confira sua internet e tente de novo.');
  }
  let dados = null;
  try { dados = await resposta.json(); } catch { /* resposta sem corpo */ }
  if (!resposta.ok) {
    const erro = new Error(dados?.erro || `Erro ${resposta.status}`);
    erro.detalhes = dados?.detalhes;
    throw erro;
  }
  return dados;
}

export const api = {
  listar: (recurso, filtros = {}) => {
    const busca = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v)).toString();
    return requisicao('GET', `/${recurso}${busca ? '?' + busca : ''}`);
  },
  criar: (recurso, dados) => requisicao('POST', `/${recurso}`, dados),
  atualizar: (recurso, id, dados) => requisicao('PUT', `/${recurso}/${id}`, dados),
  excluir: (recurso, id) => requisicao('DELETE', `/${recurso}/${id}`),
};
