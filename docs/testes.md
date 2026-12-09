# Relatório de Testes — Sistema de Banco de Dados DuBodi

**Universidade Federal de Ouro Preto — UFOP**

**Disciplina:** Banco de Dados I — CSI602

**Data da validação:** 09/12/2026

## 1. Objetivo

Este documento apresenta os resultados dos testes realizados no Sistema de Banco de Dados da República DuBodi, com o objetivo de validar suas funcionalidades, a integridade dos dados, as regras de negócio, o controle de acesso e a comunicação entre o front-end, o back-end e o PostgreSQL.

## 2. Ambiente de testes

- Sistema operacional: Windows.
- Front-end: React, TypeScript e Vite.
- Back-end: Node.js e Express.
- SGBD: PostgreSQL.
- Driver de conexão: pg.
- Ferramenta de administração do banco: pgAdmin.
- Controle de versionamento: Git e GitHub.
- Ambiente de execução: local.

## 3. Testes funcionais

| Módulo | Funcionalidades verificadas | Resultado |
|---|---|---|
| Site público | Exibição dos dados, quartos, vagas, moradores, eventos e depoimentos | Aprovado |
| Autenticação | Cadastro, login, logout e manutenção da sessão | Aprovado |
| Painel de gestão | Navegação e indicadores administrativos | Aprovado |
| Quartos | Cadastro, consulta, edição, exclusão e controle de capacidade | Aprovado |
| Moradores | Cadastro, consulta, edição, transferência e exclusão | Aprovado |
| Hierarquias | Promoção, regressão, saída e reintegração | Aprovado |
| Contas de acesso | Aprovação, recusa, revogação e solicitação de vínculo | Aprovado |
| Eventos | Cadastro, edição, aprovação, despublicação e exclusão | Aprovado |
| Participações | Inclusão e remoção de participantes em eventos | Aprovado |
| Depoimentos | Envio, consulta, aprovação, despublicação e exclusão | Aprovado |
| Interessados | Cadastro, consulta, pesquisa, edição, exclusão e contato | Aprovado |

Todos os módulos funcionais foram testados no ambiente local, apresentando os comportamentos esperados.

## 4. Testes de integridade do banco de dados

Os testes de banco de dados estão disponíveis no arquivo `database/testes.sql`, que contém 47 consultas destinadas à verificação da estrutura, dos dados, dos relacionamentos e das regras de negócio.

| Categoria | Resultado |
|---|---|
| Estrutura das tabelas | Aprovado |
| Povoamento das tabelas | Aprovado |
| Chaves primárias | Aprovado |
| Chaves estrangeiras | Aprovado |
| Restrições de unicidade | Aprovado |
| Restrições de integridade | Aprovado |
| Funcionamento das Views | Aprovado |
| Relacionamentos entre entidades | Aprovado |
| Capacidade e ocupação dos quartos | Aprovado |
| Consistência das hierarquias | Aprovado |
| Datas de aceitação e saída | Aprovado |
| Vínculos das contas de acesso | Aprovado |
| Unicidade da conta ADMIN | Aprovado |
| Participações em eventos | Aprovado |
| Privacidade dos dados públicos | Aprovado |

Os testes realizados não apresentaram inconsistências que comprometessem o funcionamento do sistema.

## 5. Testes de segurança

### 5.1. Autenticação e autorização

Foram verificadas as permissões dos usuários de acordo com os tipos de conta definidos no sistema.

| Operação | Sem autenticação | VISITANTE | MORADOR aprovado | ADMIN |
|---|---|---|---|---|
| Consultar informações públicas | Permitido | Permitido | Permitido | Permitido |
| Cadastrar interesse | Permitido | Permitido | Permitido | Permitido |
| Enviar depoimentos | Bloqueado | Permitido | Permitido | Permitido |
| Sugerir eventos | Bloqueado | Permitido | Permitido | Permitido |
| Acessar o painel de gestão | Bloqueado | Bloqueado | Permitido | Permitido |
| Aprovar contas | Bloqueado | Bloqueado | Permitido | Permitido |
| Gerenciar quartos | Bloqueado | Bloqueado | Permitido | Permitido |
| Gerenciar moradores | Bloqueado | Bloqueado | Permitido | Permitido |
| Excluir definitivamente moradores | Bloqueado | Bloqueado | Bloqueado | Permitido |
| Moderar eventos e depoimentos | Bloqueado | Bloqueado | Permitido | Permitido |
| Gerenciar interessados | Bloqueado | Bloqueado | Permitido | Permitido |

**Resultado:** Aprovado.

### 5.2. Mecanismos de segurança

| Mecanismo | Resultado |
|---|---|
| Armazenamento de senhas utilizando bcrypt | Aprovado |
| Consultas SQL parametrizadas | Aprovado |
| Controle de acesso pelo back-end | Aprovado |
| Autenticação por sessão | Aprovado |
| Proteção do cookie com HttpOnly | Aprovado |
| Encerramento de sessão após logout | Aprovado |
| Validação dos dados recebidos | Aprovado |
| Proteção das credenciais do banco | Aprovado |
| Proteção da conta institucional ADMIN | Aprovado |
| Limitação de requisições | Aprovado |
| Restrição do tamanho das requisições JSON | Aprovado |
| Proteção das informações administrativas | Aprovado |

### 5.3. Testes de acesso à API

Foram verificadas as respostas das rotas administrativas de acordo com a autenticação e as permissões do usuário.

| Código HTTP | Comportamento esperado | Resultado |
|---|---|---|
| 200 | Operação realizada com sucesso | Aprovado |
| 201 | Registro criado com sucesso | Aprovado |
| 400 | Dados inválidos | Aprovado |
| 401 | Usuário não autenticado | Aprovado |
| 403 | Usuário sem permissão | Aprovado |
| 404 | Registro não encontrado | Aprovado |
| 409 | Conflito com uma regra de negócio | Aprovado |

## 6. Auditoria das dependências

A auditoria das dependências foi realizada utilizando o comando `npm audit`, separadamente no front-end e no back-end.

### 6.1. Front-end

Na auditoria inicial, foram identificadas 23 vulnerabilidades nas dependências do projeto.

Após a execução do comando `npm audit fix`, foram aplicadas as atualizações compatíveis com a estrutura existente.

| Gravidade | Antes | Depois |
|---|---:|---:|
| Moderada | 6 | 11 |
| Alta | 16 | 3 |
| Crítica | 1 | 0 |
| Total | 23 | 14 |

Houve uma redução de aproximadamente 39,13% na quantidade total reportada de vulnerabilidades, incluindo a eliminação da vulnerabilidade crítica.

A operação adicionou um pacote e atualizou 32 pacotes.

A auditoria realizada com o comando `npm audit --omit=dev` apresentou três vulnerabilidades restantes na árvore de dependências de produção, sendo uma moderada e duas altas.

As vulnerabilidades restantes estão relacionadas principalmente às seguintes dependências:

- Vite e esbuild.
- Minimatch e ferramentas ESLint.
- Tailwind Typography e postcss-selector-parser.
- React Router.
- Zod.

Optou-se por não executar o comando `npm audit fix --force`, pois as atualizações sugeridas poderiam introduzir incompatibilidades e comprometer funcionalidades já implementadas.

Essa decisão considera o escopo acadêmico e a execução local da aplicação. As vulnerabilidades restantes deverão ser tratadas antes de uma eventual disponibilização em produção.

### 6.2. Back-end

A auditoria das dependências do back-end apresentou o seguinte resultado:

`found 0 vulnerabilities`

Nenhuma vulnerabilidade conhecida foi reportada pelo npm durante a auditoria.

Esse resultado não representa uma garantia absoluta de segurança, mas indica que não foram identificadas vulnerabilidades conhecidas nas dependências auditadas naquele momento.

## 7. Testes de compilação

### 7.1. Front-end

Comandos executados:

- `npm run build`
- `npx tsc --noEmit -p tsconfig.app.json`

Resultados:

- Compilação concluída com sucesso.
- 1.777 módulos processados.
- Tempo de compilação: 17,52 segundos.
- Nenhum erro de tipagem TypeScript.
- Funcionamento da aplicação confirmado após a atualização das dependências.

O Vite apresentou um aviso relacionado ao tamanho do arquivo JavaScript principal, de 529,96 kB após minificação e 150,32 kB com compressão gzip.

Esse aviso está relacionado à otimização de desempenho e não impediu a compilação ou a execução da aplicação.

### 7.2. Back-end

Comando executado:

`npm run build`

A compilação realizada pelo TypeScript foi concluída sem erros.

| Componente | Resultado |
|---|---|
| Compilação do front-end | Aprovado |
| Verificação de tipagem | Aprovado |
| Compilação do back-end | Aprovado |
| Comunicação com PostgreSQL | Aprovado |
| Funcionamento após atualização das dependências | Aprovado |

## 8. Limitações conhecidas

Embora o sistema tenha apresentado resultados satisfatórios nos testes realizados, algumas limitações foram identificadas:

- Existência de vulnerabilidades remanescentes nas dependências do front-end.
- Armazenamento das sessões em memória.
- Utilização de HTTP no ambiente local.
- Controle de capacidade dos quartos realizado pelas transações do back-end.
- Necessidade de configuração específica de hospedagem para disponibilização pública do back-end e do PostgreSQL.

Essas limitações não impediram a execução das funcionalidades previstas para o trabalho acadêmico, mas deverão ser consideradas em futuras evoluções do sistema.

## 9. Resultado geral

| Categoria | Resultado |
|---|---|
| Testes funcionais | Aprovado |
| Testes de integridade do banco | Aprovado |
| Testes das regras de negócio | Aprovado |
| Testes de autenticação | Aprovado |
| Testes de autorização | Aprovado |
| Testes de comunicação entre aplicação e banco | Aprovado |
| Compilação do front-end | Aprovado |
| Compilação do back-end | Aprovado |
| Auditoria do back-end | Sem vulnerabilidades reportadas |
| Auditoria do front-end | Aprovado com ressalvas |

## 10. Conclusão

O Sistema de Banco de Dados da República DuBodi apresentou resultados satisfatórios durante os testes realizados no ambiente local.

As funcionalidades implementadas atenderam aos comportamentos esperados, incluindo o gerenciamento dos dados, os relacionamentos entre entidades, as regras de negócio, o controle de acesso e a integração entre o front-end, o back-end e o PostgreSQL.

O sistema utiliza consultas SQL diretamente por meio do driver pg, sem a utilização de ORM, permitindo a aplicação prática dos conceitos estudados na disciplina de Banco de Dados I.

Com base nos testes realizados, o sistema encontra-se funcional e adequado para a demonstração acadêmica, ressalvadas as limitações documentadas e a necessidade de melhorias adicionais antes de uma eventual utilização em produção.