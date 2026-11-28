// Fábrica de CRUD: gera listar, buscar, criar, atualizar e excluir para qualquer model.
const mongoose = require('mongoose');
const { ErroHttp } = require('../middlewares/erros');

const idValido = (id) => mongoose.isValidObjectId(id) && /^[a-f\d]{24}$/i.test(String(id));

function criarCrud({ Model, naoEncontrado, campos, popular = [], ordem = {}, filtros = () => ({}), regras = {} }) {
  const lerCorpo = (req) => {
    const corpo = req.body;
    if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
      throw new ErroHttp(400, 'Envie um objeto JSON no corpo da requisição.');
    }
    // só aceita os campos permitidos (ignora _id, createdAt etc.)
    return Object.fromEntries(Object.entries(corpo).filter(([chave]) => campos.includes(chave)));
  };

  const carregar = async (id) => {
    if (!idValido(id)) throw new ErroHttp(400, 'ID inválido.');
    const doc = await Model.findById(id);
    if (!doc) throw new ErroHttp(404, naoEncontrado);
    return doc;
  };

  return {
    async listar(req, res) {
      const consulta = Model.find(filtros(req.query)).sort(ordem);
      popular.forEach((p) => consulta.populate(p));
      res.json(await consulta);
    },

    async buscar(req, res) {
      const doc = await carregar(req.params.id);
      await doc.populate(popular);
      res.json(doc);
    },

    async criar(req, res) {
      const doc = new Model(lerCorpo(req));
      await doc.validate();
      if (regras.criar) await regras.criar(doc);
      await doc.save();
      if (regras.depoisDeCriar) await regras.depoisDeCriar(doc);
      await doc.populate(popular);
      res.status(201).json(doc);
    },

    async atualizar(req, res) {
      const dados = lerCorpo(req);
      if (Object.keys(dados).length === 0) {
        throw new ErroHttp(400, `Envie ao menos um campo para atualizar: ${campos.join(', ')}.`);
      }
      const doc = await carregar(req.params.id);
      const original = doc.toObject();
      doc.set(dados);
      await doc.validate();
      if (regras.atualizar) await regras.atualizar(doc, original);
      await doc.save();
      await doc.populate(popular);
      res.json(doc);
    },

    async excluir(req, res) {
      const doc = await carregar(req.params.id);
      if (regras.excluir) await regras.excluir(doc);
      await doc.deleteOne();
      res.json({ mensagem: 'Excluído com sucesso.', _id: doc._id });
    },
  };
}

module.exports = { criarCrud, idValido };
