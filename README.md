# República DuBodi — Sistema de Banco de Dados

## 1. Identificação

**Instituição:** Universidade Federal de Ouro Preto — UFOP

**Disciplina:** Banco de Dados I — CSI602

**Projeto:** Sistema de Banco de Dados da República Estudantil DuBodi

## 2. Sobre o projeto

Este projeto consiste no desenvolvimento de um Sistema de Banco de Dados para a República Estudantil DuBodi, localizada em João Monlevade — MG.

A aplicação foi desenvolvida a partir do site institucional existente da república, ampliando suas funcionalidades por meio da integração com um banco de dados relacional PostgreSQL.

O sistema possui uma interface pública, destinada à apresentação da república e ao contato com interessados, e uma interface administrativa, destinada ao gerenciamento das informações e atividades da casa.

O objetivo acadêmico é aplicar os conceitos estudados na disciplina de Banco de Dados I em um sistema funcional, utilizando modelagem conceitual, modelagem lógica, linguagem SQL, restrições de integridade, relacionamentos, funções de agregação, Views e transações.

## 3. Funcionalidades

### 3.1. Área pública

- Apresentação institucional da república.
- Consulta dos quartos e suas características.
- Consulta da disponibilidade de vagas.
- Consulta dos moradores atuais e ex-moradores.
- Linha do tempo de eventos históricos.
- Livro de visitas com depoimentos aprovados.
- Cadastro de interessados em conhecer a república.
- Cadastro e autenticação de usuários.
- Envio de sugestões de eventos e depoimentos por usuários autenticados.

### 3.2. Painel de gestão

- Dashboard com indicadores gerais.
- Gerenciamento de quartos e suas capacidades.
- Cadastro, edição, transferência e gerenciamento de moradores.
- Controle das hierarquias dos integrantes.
- Registro de saída e reintegração de moradores.
- Aprovação e gerenciamento de contas de acesso.
- Gerenciamento de eventos e participantes.
- Moderação de depoimentos.
- Gerenciamento de interessados e contato pelo WhatsApp.

## 4. Tecnologias utilizadas

### Front-end

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- Shadcn/ui.
- Lucide React.
- React Router.

### Back-end

- Node.js.
- Express.
- TypeScript.
- pg — driver nativo de conexão com PostgreSQL.
- bcryptjs — proteção das senhas.
- express-session — gerenciamento de sessões.
- express-rate-limit — limitação de requisições.
- dotenv — configuração das variáveis de ambiente.

### Banco de dados

- PostgreSQL.
- Linguagem SQL.
- pgAdmin.

### Versionamento

- Git.
- GitHub.

## 5. Arquitetura

O sistema utiliza uma arquitetura dividida em três camadas:

    Front-end — React + TypeScript
                 |
              HTTP / JSON
                 |
    Back-end — Node.js + Express
                 |
              SQL / pg
                 |
    Banco de Dados — PostgreSQL

O front-end realiza requisições HTTP ao back-end, que verifica as permissões do usuário, valida os dados recebidos, aplica as regras de negócio e executa consultas SQL no PostgreSQL.

Não é utilizado ORM. As operações no banco são realizadas diretamente por consultas SQL parametrizadas.

## 6. Modelagem do banco de dados

O banco de dados possui sete tabelas:

| Tabela | Finalidade |
|---|---|
| QUARTO | Armazenar os quartos e suas capacidades |
| MORADOR | Armazenar integrantes atuais e antigos |
| CONTA_ACESSO | Controlar autenticação e autorização |
| EVENTO | Registrar eventos da história da república |
| PARTICIPACAO_EVENTO | Relacionar moradores e eventos |
| DEPOIMENTO | Armazenar mensagens do livro de visitas |
| INTERESSADO_VISITA | Registrar solicitações de interessados |

### 6.1. Views

O sistema possui cinco Views:

- `vw_moradores_atuais`: consulta dos moradores ativos.
- `vw_ex_moradores`: consulta dos antigos integrantes.
- `vw_vagas_quartos`: cálculo da ocupação e disponibilidade.
- `vw_eventos_aprovados`: consulta dos eventos publicados.
- `vw_depoimentos_aprovados`: consulta dos depoimentos publicados.

### 6.2. Integridade dos dados

A integridade é garantida por:

- Chaves primárias.
- Chaves estrangeiras.
- Restrições UNIQUE.
- Restrições NOT NULL.
- Restrições CHECK.
- Índice único parcial para a conta institucional.
- Transações.
- Bloqueios de registros durante operações de ocupação.

## 7. Controle de acesso

O sistema possui três tipos de conta:

| Tipo | Permissões |
|---|---|
| VISITANTE | Acesso público, envio de depoimentos e sugestões de eventos |
| MORADOR | Funcionalidades de visitante e acesso administrativo após aprovação |
| ADMIN | Administração institucional, incluindo exclusão definitiva de moradores |

O cadastro público permite somente contas VISITANTE e MORADOR.

A conta ADMIN é criada separadamente por um script administrativo.

As permissões são verificadas no back-end, independentemente dos controles existentes na interface.

## 8. Estrutura do projeto

    Trabalho_Banco_de_Dados/
    ├── database/
    │   ├── schema.sql
    │   ├── seed.sql
    │   ├── views.sql
    │   ├── queries.sql
    │   ├── testes.sql
    │   └── modelo_logico.txt
    ├── docs/
    │   ├── DER.pdf
    │   ├── requisitos.md
    │   └── testes.md
    ├── public/
    │   └── moradores/
    ├── server/
    │   ├── src/
    │   │   ├── middlewares/
    │   │   ├── routes/
    │   │   ├── scripts/
    │   │   ├── types/
    │   │   ├── database.ts
    │   │   └── index.ts
    │   ├── .env.example
    │   └── package.json
    ├── src/
    │   ├── components/
    │   ├── contexts/
    │   ├── hooks/
    │   ├── lib/
    │   ├── pages/
    │   ├── App.tsx
    │   └── main.tsx
    ├── package.json
    └── README.md

## 9. Instalação e configuração

### 9.1. Pré-requisitos

- Node.js em versão compatível com as dependências do projeto.
- npm.
- PostgreSQL.
- pgAdmin ou outro cliente PostgreSQL.
- Git.

### 9.2. Clonar o repositório

    git clone https://github.com/faelpereira10/Trabalho_Banco_de_Dados.git

    cd Trabalho_Banco_de_Dados

### 9.3. Instalar as dependências do front-end

Na raiz do projeto:

    npm ci

### 9.4. Instalar as dependências do back-end

    cd server
    npm ci
    cd ..

### 9.5. Criar o banco de dados

Utilizando o pgAdmin, conecte-se ao servidor PostgreSQL com uma conta administrativa.

Execute o comando abaixo estando conectado ao banco postgres:

    CREATE DATABASE dubodi_sbd;

Abra o Query Tool do banco dubodi_sbd.

Execute os arquivos da pasta database na seguinte ordem:

1. schema.sql — criação das tabelas e restrições.
2. seed.sql — inserção dos dados iniciais.
3. views.sql — criação das Views.
4. testes.sql — verificação da estrutura e dos dados.

Os arquivos de criação e povoamento devem ser executados em um banco novo, evitando duplicação de tabelas ou registros.

O arquivo queries.sql contém consultas de referência utilizadas pela aplicação. Ele não deve ser executado integralmente, pois possui operações parametrizadas e comandos de alteração de dados.

O teste de unicidade do ADMIN deverá ser executado novamente após a criação da conta institucional. A verificação do formato dos hashes também deverá ser repetida após a preparação das contas de teste.

### 9.6. Criar o usuário da aplicação

No PostgreSQL, crie um usuário específico para o back-end.

Substitua SUA_SENHA_SEGURA por uma senha de sua escolha.

    CREATE ROLE dubodi_app
    WITH LOGIN PASSWORD 'SUA_SENHA_SEGURA';

Conectado ao banco dubodi_sbd, execute:

    GRANT CONNECT ON DATABASE dubodi_sbd TO dubodi_app;

    GRANT USAGE ON SCHEMA public TO dubodi_app;

    GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA public
    TO dubodi_app;

    GRANT USAGE, SELECT
    ON ALL SEQUENCES IN SCHEMA public
    TO dubodi_app;

O usuário da aplicação não precisa possuir privilégios de superusuário.

### 9.7. Configurar as variáveis de ambiente

Na pasta server, copie o arquivo .env.example para .env.

No PowerShell:

    cd server
    Copy-Item .env.example .env

Edite o arquivo .env:

    PORT=3001

    DB_HOST=localhost
    DB_PORT=5432
    DB_NAME=dubodi_sbd
    DB_USER=dubodi_app
    DB_PASSWORD=SUA_SENHA_SEGURA

    SESSION_SECRET=SEU_SEGREDO_DE_SESSAO

O SESSION_SECRET deve possuir pelo menos 32 caracteres.

Para gerar um segredo aleatório:

    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Copie o valor gerado para SESSION_SECRET.

O arquivo .env contém informações privadas e não deve ser enviado ao GitHub.

### 9.8. Preparar as contas de teste

Ainda na pasta server, execute:

    npx tsx src/scripts/prepararContasTeste.ts

O script substitui os hashes provisórios das contas de demonstração por hashes bcrypt e apresenta as respectivas senhas temporárias no terminal.

As senhas geradas devem ser armazenadas de maneira privada.

### 9.9. Criar a conta ADMIN

No PowerShell, dentro da pasta server:

    $env:ADMIN_EMAIL="admin-institucional@example.com"
    npx tsx src/scripts/criarAdmin.ts

O script cria a conta institucional com aprovação automática e gera uma senha segura.

O e-mail utilizado deve ser diferente dos e-mails das contas existentes.

A conta institucional é única e não possui vínculo com um morador específico.

## 10. Executar o sistema

São necessários dois terminais.

### Terminal 1 — Back-end

Na pasta server:

    npm run dev

Endereço do servidor:

http://localhost:3001

### Terminal 2 — Front-end

Na raiz do projeto:

    npm run dev

Endereço da aplicação:

http://localhost:8080

O Vite realiza o encaminhamento das requisições /api para o back-end.

### Verificar a conexão

Acesse:

http://localhost:8080/api/status

Resultado esperado:

    {
        "status": "online",
        "mensagem": "Conexão realizada com sucesso!"
    }

## 11. Contas para demonstração

O povoamento inicial possui contas fictícias destinadas aos testes.

| E-mail | Tipo | Situação inicial |
|---|---|---|
| admin@dubodi.example | MORADOR | Aprovada |
| dory@dubodi.example | MORADOR | Pendente |
| taliba@dubodi.example | MORADOR | Aprovada |
| visitante@dubodi.example | VISITANTE | Aprovada |
| veterano@dubodi.example | VISITANTE | Aprovada |

Apesar do e-mail admin@dubodi.example, essa conta possui o tipo MORADOR. A conta institucional ADMIN é criada separadamente.

As senhas são geradas pelos scripts de preparação e não são disponibilizadas no repositório.

## 12. Compilação e testes

Para verificar a compilação do front-end:

    npm run build

Para verificar a tipagem:

    npx tsc --noEmit -p tsconfig.app.json

Para compilar o back-end:

    cd server
    npm run build
    cd ..

Os testes SQL estão disponíveis em database/testes.sql.

O relatório dos resultados encontra-se em docs/testes.md.

## 13. Segurança

O sistema utiliza:

- Hash bcrypt para armazenamento de senhas.
- Consultas SQL parametrizadas.
- Validação dos dados recebidos.
- Sessões autenticadas com cookie HttpOnly.
- Controle de acesso pelo back-end.
- Limitação de requisições.
- Proteção das credenciais por variáveis de ambiente.
- Restrição das informações administrativas.
- Transações para operações que envolvem alterações relacionadas.

## 14. Limitações

O projeto foi desenvolvido para execução local e demonstração acadêmica.

O GitHub Pages não hospeda o servidor Node.js ou o PostgreSQL necessários para a execução completa do sistema.

Uma eventual implantação em produção deverá considerar HTTPS, armazenamento persistente de sessões, proteção das informações pessoais, configuração de hospedagem e tratamento das vulnerabilidades remanescentes das dependências do front-end.

## 15. Documentação complementar

- Diagrama Entidade-Relacionamento: docs/DER.pdf.
- Modelo lógico: database/modelo_logico.txt.
- Requisitos e regras de negócio: docs/requisitos.md.
- Relatório de testes: docs/testes.md.
- Scripts SQL: database/.

## 16. Considerações finais

O projeto apresenta uma aplicação prática dos conceitos estudados na disciplina de Banco de Dados I, utilizando um domínio real e uma interface gráfica integrada a um banco de dados relacional.

O sistema possibilita a consulta e manipulação das informações da República DuBodi, respeitando os relacionamentos, as restrições de integridade e as regras de negócio estabelecidas.