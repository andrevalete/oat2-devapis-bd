// Arquivo usado para rodar o sistema no SEU computador (npm start).
// Na Vercel ele não é necessário: ela usa diretamente o src/app.js.
require('dotenv').config({ quiet: true }); // lê o arquivo .env
const app = require('./src/app');

const porta = process.env.PORT || 3000;

app.listen(porta, () => {
  console.log(`Front-end:  http://localhost:${porta}`);
  console.log(`Swagger:    http://localhost:${porta}/docs.html`);
});
