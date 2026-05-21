# AtlasBank API

Backend do AtlasBank, uma API REST para uma aplicacao bancaria academica com autenticacao, contas, transacoes, Pix, boletos, cartoes, faturas, emprestimos e investimentos.

O projeto foi construido com foco em regras de negocio bancarias, organizacao por camadas e documentacao via Swagger.

## Visao Geral

O AtlasBank simula operacoes comuns de uma conta digital:

- cadastro e login de usuarios;
- criacao e consulta de contas;
- deposito, saque e extrato;
- Pix por chave;
- boletos e cobrancas;
- cartoes, compras no cartao e faturas;
- simulacao e contratacao de emprestimos;
- aplicacao e resgate de investimentos;
- registro de transacoes com saldo antes e depois.

## Stack

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- JWT
- Bcrypt
- Socket.IO
- Swagger / OpenAPI
- Dotenv

## Arquitetura

```mermaid
flowchart LR
  Client[FrontEnd / APK] --> API[Express API]
  API --> Routes[Routes]
  Routes --> Controllers[Controllers]
  Controllers --> Services[Services]
  Services --> Models[Mongoose Models]
  Models --> Mongo[(MongoDB Atlas)]
  API --> Swagger[Swagger Docs]
```

Estrutura principal:

```text
src/
  config/        configuracao de banco e swagger
  controllers/   entrada das requisicoes
  middlewares/   autenticacao e configuracoes auxiliares
  models/        schemas do MongoDB
  routes/        rotas REST
  services/      regras de negocio
server.js        bootstrap da API
```

## Modulos da API

| Modulo | Descricao |
| --- | --- |
| Usuarios | Cadastro, verificacao e dados do usuario |
| Auth | Login e emissao de token JWT |
| Contas | Criacao, saldo, deposito e saque |
| Transacoes | Historico financeiro da conta |
| Pix | Cadastro de chaves e transferencias |
| Boletos | Geracao, consulta e pagamento |
| Cobrancas | Criacao e controle de cobrancas |
| Cartoes | Criacao, limite total, limite usado e limite disponivel |
| Compras no cartao | Lancamento de compras e impacto em fatura/limite |
| Faturas | Fechamento, pagamento e acompanhamento |
| Emprestimos | Simulacao, contratacao e pagamento de parcelas |
| Investimentos | Produtos, aplicacao e resgate |

## Endpoints Principais

```text
POST   /usuarios
POST   /auth/login
GET    /contas
GET    /transacoes
POST   /chaves-pix
POST   /boletos
POST   /cartoes
POST   /compras-cartao
GET    /faturas
PATCH  /faturas/:id/pagar
POST   /emprestimos/simular
POST   /emprestimos
PATCH  /emprestimos/:id/pagar-parcela
GET    /investimentos/produtos
POST   /investimentos
PATCH  /investimentos/:id/resgatar
```

A documentacao completa fica disponivel no Swagger:

```text
http://localhost:8000/api-docs
```

## Variaveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
PORT=8000
MONGO_URI=mongodb+srv://usuario:senha@cluster.mongodb.net/banco
JWT_SECRET=sua_chave_secreta
MONGO_TLS_ALLOW_INVALID=true
```

Observacao: `MONGO_TLS_ALLOW_INVALID=true` foi mantido para ambientes Windows/rede onde a cadeia de certificado do MongoDB Atlas pode falhar durante testes locais. Em producao, prefira corrigir a cadeia de certificados do ambiente quando possivel.

## Rodar Localmente

Instale as dependencias:

```bash
npm install
```

Inicie a API:

```bash
node server.js
```

A API ficara disponivel em:

```text
http://localhost:8000
```

Swagger:

```text
http://localhost:8000/api-docs
```

## Deploy no Render

Configuracao sugerida:

```text
Environment: Node
Build Command: npm install
Start Command: node server.js
```

Environment Variables:

```env
MONGO_URI=sua_string_do_mongodb_atlas
JWT_SECRET=sua_chave_secreta
MONGO_TLS_ALLOW_INVALID=true
```

Depois do deploy, teste:

```text
https://sua-api.onrender.com/
https://sua-api.onrender.com/api-docs
```

## Integracao com FrontEnd

O front deve apontar para a URL desta API usando:

```env
NEXT_PUBLIC_API_URL=https://sua-api.onrender.com
```

Fluxo de producao:

```text
APK / Navegador -> FrontEnd publicado -> API Render -> MongoDB Atlas
```

## Destaques de Portfolio

- API REST organizada em rotas, controllers, services e models.
- Regras de negocio centralizadas nos services.
- MongoDB Atlas com schemas Mongoose.
- Autenticacao via JWT.
- Swagger documentando os recursos da API.
- Modulos bancarios alem do CRUD basico, incluindo cartao, fatura, emprestimo e investimento.
- Registro de transacoes com rastreabilidade de saldo antes/depois.

## Status

Projeto academico funcional, preparado para integracao com front Next.js e wrapper APK em Expo WebView.
