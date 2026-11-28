// Descrição da API (OpenAPI 3) usada pelo Swagger em /docs.html.
const erro = (descricao) => ({
  description: descricao,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } },
});

const parametroId = {
  name: 'id', in: 'path', required: true,
  description: 'Valor do campo _id retornado no cadastro.',
  schema: { type: 'string', example: '665f1c2a8b1e4a0012345678' },
};

const lido = { readOnly: true };
const automaticos = {
  _id: { type: 'string', example: '665f1c2a8b1e4a0012345678', ...lido },
  createdAt: { type: 'string', format: 'date-time', ...lido },
  updatedAt: { type: 'string', format: 'date-time', ...lido },
};

const recursos = [
  {
    caminho: 'pacientes', tag: 'Pacientes', nome: 'Paciente', artigo: 'o',
    required: ['nome', 'cpf', 'dataNascimento', 'telefone'],
    propriedades: {
      nome: { type: 'string', example: 'Maria Exemplo da Silva' },
      cpf: { type: 'string', description: '11 números (pontos e traço são ignorados). Único.', example: '111.222.333-44' },
      dataNascimento: { type: 'string', format: 'date', example: '1990-05-20' },
      telefone: { type: 'string', example: '(73) 90000-0000' },
      email: { type: 'string', example: 'maria@exemplo.com' },
      endereco: { type: 'string', example: 'Rua das Flores, 10, Centro, Itabuna-BA' },
    },
    filtros: [['nome', 'Parte do nome', 'maria'], ['cpf', 'CPF (só números ou com máscara)', '11122233344']],
    atualizacao: { telefone: '(73) 91111-1111' },
  },
  {
    caminho: 'profissionais', tag: 'Profissionais', nome: 'Profissional', artigo: 'o',
    required: ['nome', 'especialidade', 'registro'],
    propriedades: {
      nome: { type: 'string', example: 'Dr. João Exemplo' },
      especialidade: { type: 'string', example: 'Cardiologia' },
      registro: { type: 'string', description: 'Registro no conselho. Único.', example: 'CRM-BA 00000' },
      telefone: { type: 'string', example: '(73) 92222-2222' },
      email: { type: 'string', example: 'joao@exemplo.com' },
    },
    filtros: [['nome', 'Parte do nome', 'joao'], ['especialidade', 'Parte da especialidade', 'cardio']],
    atualizacao: { especialidade: 'Clínica geral' },
  },
  {
    caminho: 'consultas', tag: 'Consultas', nome: 'Consulta', artigo: 'a',
    required: ['paciente', 'profissional', 'dataHora', 'motivo'],
    propriedades: {
      paciente: { type: 'string', description: '_id de um paciente existente.', example: 'COLE_AQUI_O_ID_DO_PACIENTE' },
      profissional: { type: 'string', description: '_id de um profissional existente.', example: 'COLE_AQUI_O_ID_DO_PROFISSIONAL' },
      dataHora: { type: 'string', format: 'date-time', example: '2026-12-10T14:00:00-03:00' },
      motivo: { type: 'string', example: 'Consulta de rotina' },
      status: { type: 'string', enum: ['agendada', 'realizada', 'cancelada'], default: 'agendada' },
    },
    filtros: [['status', 'agendada, realizada ou cancelada', 'agendada'], ['paciente', '_id do paciente'], ['profissional', '_id do profissional']],
    atualizacao: { status: 'cancelada' },
  },
  {
    caminho: 'prontuarios', tag: 'Prontuários', nome: 'Prontuário', artigo: 'o',
    required: ['consulta', 'diagnostico'],
    propriedades: {
      consulta: { type: 'string', description: '_id de uma consulta não cancelada que ainda não tem prontuário.', example: 'COLE_AQUI_O_ID_DA_CONSULTA' },
      diagnostico: { type: 'string', example: 'Paciente sem alterações' },
      prescricao: { type: 'string', example: 'Manter hábitos saudáveis' },
      observacoes: { type: 'string', example: 'Retorno em 6 meses' },
    },
    filtros: [['consulta', '_id da consulta']],
    atualizacao: { observacoes: 'Retorno em 3 meses' },
  },
];

const paths = {};
const schemas = {
  Erro: {
    type: 'object',
    properties: {
      erro: { type: 'string', example: 'Dados inválidos.' },
      detalhes: { type: 'array', items: { type: 'string' }, example: ['CPF deve ter 11 números.'] },
    },
  },
};

for (const r of recursos) {
  const ref = { $ref: `#/components/schemas/${r.nome}` };
  const exemplo = Object.fromEntries(Object.entries(r.propriedades).map(([k, v]) => [k, v.example ?? v.default]));
  const lista = { type: 'array', items: ref };
  const json = (schema, example) => ({ 'application/json': { schema, ...(example && { example }) } });

  schemas[r.nome] = {
    type: 'object',
    required: r.required,
    properties: { ...automaticos, ...r.propriedades },
  };

  paths[`/${r.caminho}`] = {
    get: {
      tags: [r.tag], summary: `Listar ${r.caminho}`,
      parameters: r.filtros.map(([name, description, example]) => ({
        name, in: 'query', required: false, description, schema: { type: 'string', ...(example && { example }) },
      })),
      responses: { 200: { description: 'Lista (pode vir vazia).', content: json(lista) }, 400: erro('Filtro inválido.'), 503: erro('Banco indisponível.') },
    },
    post: {
      tags: [r.tag], summary: `Cadastrar ${r.nome.toLowerCase()}`,
      requestBody: { required: true, content: json(ref, exemplo) },
      responses: { 201: { description: 'Cadastrad' + r.artigo + '. Retorna o registro com o _id.', content: json(ref) }, 400: erro('Dados inválidos.'), 409: erro('Conflito com uma regra do sistema.'), 503: erro('Banco indisponível.') },
    },
  };

  paths[`/${r.caminho}/{id}`] = {
    get: {
      tags: [r.tag], summary: `Buscar ${r.nome.toLowerCase()} pelo ID`, parameters: [parametroId],
      responses: { 200: { description: 'Registro encontrado.', content: json(ref) }, 400: erro('ID inválido.'), 404: erro('Não encontrado.'), 503: erro('Banco indisponível.') },
    },
    put: {
      tags: [r.tag], summary: `Atualizar ${r.nome.toLowerCase()}`,
      description: 'Envie apenas os campos que deseja alterar.',
      parameters: [parametroId],
      requestBody: {
        required: true,
        content: json({ type: 'object', minProperties: 1, properties: r.propriedades }, r.atualizacao),
      },
      responses: { 200: { description: 'Registro atualizado.', content: json(ref) }, 400: erro('Dados inválidos.'), 404: erro('Não encontrado.'), 409: erro('Conflito com uma regra do sistema.'), 503: erro('Banco indisponível.') },
    },
    delete: {
      tags: [r.tag], summary: `Excluir ${r.nome.toLowerCase()}`, parameters: [parametroId],
      responses: {
        200: { description: 'Excluído.', content: json({ type: 'object', properties: { mensagem: { type: 'string' }, _id: { type: 'string' } } }) },
        400: erro('ID inválido.'), 404: erro('Não encontrado.'), 409: erro('Existem registros vinculados.'), 503: erro('Banco indisponível.'),
      },
    },
  };
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Controle de Consultas Médicas',
    version: '1.0.0',
    description:
      'API CRUD de pacientes, profissionais, consultas e prontuários (Express + MongoDB).\n\n' +
      '**Ordem para testar:** paciente → profissional → consulta → prontuário. O `_id` retornado em cada cadastro é usado no seguinte.\n\n' +
      'Projeto acadêmico, sem login: use somente dados fictícios.',
  },
  servers: [{ url: '/api' }],
  tags: recursos.map((r) => ({ name: r.tag })),
  paths,
  components: { schemas },
};
