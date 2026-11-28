# Controle de Consultas Médicas

API (back-end) e front-end com CRUD de **pacientes, profissionais, consultas e prontuários**.

**Tecnologias:** Node.js, Express, MongoDB (banco de documentos), Mongoose, Swagger e HTML/CSS/JavaScript.

> Projeto acadêmico: a API não tem login, qualquer pessoa com o link pode ler, alterar e excluir. **Use somente dados fictícios.**

## 1. Preparar o banco (MongoDB Atlas)

1. No [MongoDB Atlas](https://cloud.mongodb.com), use um cluster gratuito.
2. Em **Database Access**, crie um usuário com permissão de **leitura e escrita** (*Read and write to any database*).
3. Em **Network Access**, libere `0.0.0.0/0` (a Vercel usa endereços de IP variáveis).
4. Em **Connect > Drivers**, copie a string de conexão, troque usuário e senha e acrescente o nome do banco `clinica` antes do `?`:

```
mongodb+srv://USUARIO:SENHA@SEU-CLUSTER.mongodb.net/clinica?retryWrites=true&w=majority
```

## 2. Rodar no computador

Precisa do [Node.js](https://nodejs.org) (versão LTS).

1. Copie o arquivo `.env.example` com o nome `.env` e cole sua string em `MONGODB_URI`.
2. No terminal, dentro da pasta do projeto:

```
npm install
npm start
```

3. Abra `http://localhost:3000` (sistema) ou `http://localhost:3000/docs.html` (Swagger).

Se aparecer o erro `querySrv ECONNREFUSED` no seu computador, use no Atlas a string no formato sem SRV (começa com `mongodb://`).

## 3. Publicar (GitHub + Vercel)

O GitHub Pages só publica páginas estáticas e **não executa a API**. Por isso o código fica no GitHub e o sistema roda na Vercel.

1. Crie um repositório no GitHub e envie o conteúdo desta pasta (o `package.json` deve ficar na raiz). **Não envie** o arquivo `.env` nem a pasta `node_modules`.
2. Em [vercel.com](https://vercel.com), entre com o GitHub e clique em **Add New > Project**.
3. Importe o repositório.
4. Em **Environment Variables**, crie `MONGODB_URI` com a sua string de conexão.
5. Clique em **Deploy**.
6. Teste o link: abra `/`, `/docs.html` e `/api/pacientes`.

Se mudar a variável depois do deploy, faça um novo deploy (**Redeploy**).

## 4. Endpoints

| Recurso | Listar (GET) | Buscar (GET) | Cadastrar (POST) | Atualizar (PUT) | Excluir (DELETE) |
|---|---|---|---|---|---|
| Pacientes | `/api/pacientes` | `/api/pacientes/{id}` | `/api/pacientes` | `/api/pacientes/{id}` | `/api/pacientes/{id}` |
| Profissionais | `/api/profissionais` | `/api/profissionais/{id}` | `/api/profissionais` | `/api/profissionais/{id}` | `/api/profissionais/{id}` |
| Consultas | `/api/consultas` | `/api/consultas/{id}` | `/api/consultas` | `/api/consultas/{id}` | `/api/consultas/{id}` |
| Prontuários | `/api/prontuarios` | `/api/prontuarios/{id}` | `/api/prontuarios` | `/api/prontuarios/{id}` | `/api/prontuarios/{id}` |

Filtros opcionais da listagem:

- `/api/pacientes?nome=maria` ou `?cpf=11122233344`
- `/api/profissionais?nome=joao` ou `?especialidade=cardio`
- `/api/consultas?status=agendada`, `?paciente={id}` ou `?profissional={id}`
- `/api/prontuarios?consulta={id}`

## 5. Exemplos de parâmetros

Envie com o cabeçalho `Content-Type: application/json`. Campos com `*` são obrigatórios no cadastro.

### Paciente
Campos: `nome*`, `cpf*` (11 números, único), `dataNascimento*`, `telefone*`, `email`, `endereco`

```json
{
  "nome": "Maria Exemplo da Silva",
  "cpf": "111.222.333-44",
  "dataNascimento": "1990-05-20",
  "telefone": "(73) 90000-0000",
  "email": "maria@exemplo.com",
  "endereco": "Rua das Flores, 10, Centro, Itabuna-BA"
}
```

### Profissional
Campos: `nome*`, `especialidade*`, `registro*` (único), `telefone`, `email`

```json
{
  "nome": "Dr. João Exemplo",
  "especialidade": "Cardiologia",
  "registro": "CRM-BA 00000",
  "telefone": "(73) 92222-2222",
  "email": "joao@exemplo.com"
}
```

### Consulta
Campos: `paciente*` (ID), `profissional*` (ID), `dataHora*`, `motivo*`, `status` (`agendada`, `realizada`, `cancelada`)

```json
{
  "paciente": "COLE_AQUI_O_ID_DO_PACIENTE",
  "profissional": "COLE_AQUI_O_ID_DO_PROFISSIONAL",
  "dataHora": "2026-12-10T14:00:00-03:00",
  "motivo": "Consulta de rotina",
  "status": "agendada"
}
```

### Prontuário
Campos: `consulta*` (ID), `diagnostico*`, `prescricao`, `observacoes`

```json
{
  "consulta": "COLE_AQUI_O_ID_DA_CONSULTA",
  "diagnostico": "Paciente sem alterações",
  "prescricao": "Manter hábitos saudáveis",
  "observacoes": "Retorno em 6 meses"
}
```

### Atualização
No PUT, envie apenas o que deseja mudar:

```json
{ "telefone": "(73) 91111-1111" }
```

**Ordem para testar:** paciente → profissional → consulta → prontuário. O `_id` retornado em cada cadastro é usado no seguinte.

## 6. Regras do sistema

- CPF, registro profissional e prontuário por consulta não se repetem.
- Um paciente ou profissional não pode ter duas consultas ativas (não canceladas) na mesma data e hora.
- Consulta cancelada não recebe prontuário.
- Ao criar o prontuário, a consulta passa para `realizada` e não pode mais mudar de status, paciente ou profissional.
- Não é possível excluir paciente ou profissional com consultas, nem consulta com prontuário.

| Código | Significado |
|---|---|
| 200 / 201 | Sucesso / cadastrado |
| 400 | Dados inválidos |
| 404 | Não encontrado |
| 409 | Conflito com uma regra |
| 503 | Banco de dados indisponível |

## 7. Organização do código

```
clinica-api/
├── iniciar.js              liga o servidor no computador
├── src/
│   ├── app.js              monta o Express (a Vercel usa este arquivo)
│   ├── config/banco.js     conexão com o MongoDB
│   ├── models/             formato dos documentos (4 coleções)
│   ├── controllers/        crud.js (criar, listar, buscar, atualizar, excluir) e index.js (um por recurso)
│   ├── regras/             regras específicas de cada recurso
│   ├── routes/             endereços da API
│   ├── middlewares/        tratamento de erros
│   └── docs/openapi.js     descrição usada pelo Swagger
└── public/                 front-end e página do Swagger (docs.html)
    ├── index.html          estrutura da página
    ├── css/estilo.css      aparência
    └── js/
        ├── app.js          telas, tabelas, formulários, detalhes e exclusão
        └── api.js          comunicação com a API
```

## 8. Texto para a entrega

Troque `SEU-PROJETO` pelo endereço gerado pela Vercel.

> **Sistema de Controle de Consultas Médicas**
> Front-end: https://SEU-PROJETO.vercel.app
> API: https://SEU-PROJETO.vercel.app/api
> Documentação (métodos e exemplos de parâmetros): https://SEU-PROJETO.vercel.app/docs.html
> Código-fonte: (link do repositório no GitHub)
