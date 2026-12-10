# Requisitos — Sistema de Banco de Dados DuBodi

## 1. Objetivo do sistema

Gerenciar as informações institucionais da República DuBodi, permitindo a consulta pública de informações e a administração dos quartos, moradores, contas de acesso, eventos, depoimentos e interessados.

## 2. Atores

| Ator | Descrição |
|---|---|
| Usuário não autenticado | Pessoa que acessa as informações públicas |
| VISITANTE | Usuário cadastrado com permissões básicas |
| MORADOR | Integrante da república com acesso administrativo após aprovação |
| ADMIN | Responsável pela administração institucional do sistema |

## 3. Requisitos funcionais

| ID | Requisito |
|---|---|
| RF01 | Consultar informações institucionais da república |
| RF02 | Consultar quartos e suas características |
| RF03 | Consultar a disponibilidade de vagas |
| RF04 | Consultar moradores atuais e ex-moradores |
| RF05 | Consultar eventos históricos publicados |
| RF06 | Consultar depoimentos publicados |
| RF07 | Cadastrar interessados em conhecer a república |
| RF08 | Cadastrar contas de acesso |
| RF09 | Realizar login e logout |
| RF10 | Consultar indicadores administrativos |
| RF11 | Cadastrar, consultar, editar e excluir quartos |
| RF12 | Cadastrar, consultar e editar moradores |
| RF13 | Transferir moradores entre quartos |
| RF14 | Promover e regredir moradores na hierarquia |
| RF15 | Registrar a saída e reintegração de moradores |
| RF16 | Aprovar, recusar e revogar acessos administrativos |
| RF17 | Solicitar vínculo de uma conta existente com um morador |
| RF18 | Cadastrar e sugerir eventos |
| RF19 | Editar, aprovar, despublicar e excluir eventos |
| RF20 | Gerenciar participantes de eventos |
| RF21 | Enviar depoimentos |
| RF22 | Consultar os próprios depoimentos |
| RF23 | Aprovar, despublicar e excluir depoimentos |
| RF24 | Consultar, pesquisar, editar e excluir interessados |
| RF25 | Entrar em contato com interessados pelo WhatsApp |
| RF26 | Excluir definitivamente moradores mediante acesso ADMIN |

## 4. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF01 | Utilizar PostgreSQL como sistema gerenciador de banco de dados |
| RNF02 | Utilizar SQL diretamente por meio do driver pg, sem ORM |
| RNF03 | Disponibilizar uma interface gráfica responsiva |
| RNF04 | Manter separação entre front-end, back-end e banco de dados |
| RNF05 | Armazenar senhas utilizando hash bcrypt |
| RNF06 | Utilizar consultas SQL parametrizadas |
| RNF07 | Verificar permissões administrativas no back-end |
| RNF08 | Proteger as credenciais utilizando variáveis de ambiente |
| RNF09 | Garantir integridade referencial e consistência dos dados |
| RNF10 | Utilizar transações em operações que exigem alterações relacionadas |
| RNF11 | Permitir instalação e execução local |
| RNF12 | Disponibilizar scripts SQL e documentação técnica |

## 5. Regras de negócio

### RN01 — Hierarquia dos moradores

A hierarquia segue a seguinte ordem:

Calouro → Semi Bixo → Morador → Decano → Ex-morador.

As promoções e regressões são realizadas sequencialmente, respeitando as condições de cada mudança.

### RN02 — Saída e reintegração

Ao registrar a saída de um integrante, o sistema deverá:

- Alterar sua hierarquia para Ex-morador.
- Registrar o ano de saída.
- Remover o vínculo com o quarto.
- Retirar as permissões administrativas de sua conta vinculada.

A reintegração exige a seleção de um quarto disponível e a remoção do ano de saída.

A recuperação das permissões administrativas depende de um novo vínculo aprovado.

### RN03 — Data de aceitação

A data de aceitação é uma informação administrativa registrada no formato de mês e ano.

No PostgreSQL, utiliza-se o primeiro dia do mês para representar essa informação.

O calouro não possui data de aceitação.

A apresentação dos moradores considera sua hierarquia e data de aceitação, sem divulgar publicamente a data.

### RN04 — Capacidade dos quartos

Um quarto não poderá possuir mais moradores ativos do que sua capacidade máxima.

O cadastro, transferência e reintegração de moradores devem verificar a disponibilidade de vagas.

A capacidade de um quarto não poderá ser reduzida para um valor inferior à ocupação atual.

### RN05 — Contas de acesso

O cadastro de uma conta VISITANTE possui aprovação automática.

O cadastro de uma conta MORADOR exige vínculo com um integrante ativo e aprovação administrativa.

Cada morador poderá possuir, no máximo, uma conta vinculada.

Somente contas autorizadas poderão acessar as funcionalidades administrativas.

### RN06 — Moderação de conteúdo

Todos os depoimentos começam pendentes de aprovação, independentemente do tipo de conta do autor.

Eventos sugeridos por visitantes começam pendentes.

Eventos cadastrados por gestores autorizados são publicados automaticamente.

Somente eventos e depoimentos aprovados são apresentados publicamente.

### RN07 — Acesso ao banco de dados

As operações no PostgreSQL são realizadas por meio do driver pg, utilizando comandos SQL parametrizados.

Não é permitida a utilização de ORM na implementação do projeto.

### RN08 — Conta institucional

O sistema possui uma única conta do tipo ADMIN.

Essa conta não está vinculada a um morador específico e possui aprovação automática durante sua criação administrativa.

A conta não poderá ser criada pelo formulário público de cadastro.

A exclusão definitiva de moradores é exclusiva do ADMIN.

## 6. Regras complementares

- O interessado pode realizar seu cadastro sem possuir conta de acesso.
- O registro de interesse não representa reserva ou ocupação de uma vaga.
- A preferência por um quarto é opcional.
- Os dados de contato dos interessados são restritos aos gestores.
- Um morador não pode possuir participações duplicadas em um mesmo evento.
- A exclusão de um evento remove também seus vínculos de participação.
- A exclusão definitiva de um morador trata seus relacionamentos para preservar a integridade referencial.
- A autoria dos depoimentos e eventos está associada à conta autenticada.
- Uma publicação despublicada permanece armazenada no banco com aprovação falsa.

## 7. Controle de permissões

| Operação | Sem login | VISITANTE | MORADOR aprovado | ADMIN |
|---|---|---|---|---|
| Consultar informações públicas | Sim | Sim | Sim | Sim |
| Cadastrar interesse | Sim | Sim | Sim | Sim |
| Enviar depoimento | Não | Sim | Sim | Sim |
| Consultar próprios depoimentos | Não | Sim | Sim | Sim |
| Sugerir evento | Não | Sim | Sim | Sim |
| Acessar painel de gestão | Não | Não | Sim | Sim |
| Gerenciar quartos | Não | Não | Sim | Sim |
| Gerenciar moradores | Não | Não | Sim | Sim |
| Excluir definitivamente moradores | Não | Não | Não | Sim |
| Gerenciar contas de acesso | Não | Não | Sim | Sim |
| Gerenciar eventos | Não | Não | Sim | Sim |
| Moderar depoimentos | Não | Não | Sim | Sim |
| Gerenciar interessados | Não | Não | Sim | Sim |

## 8. Rastreabilidade

| Funcionalidade | Tabelas utilizadas |
|---|---|
| Gerenciamento de quartos | QUARTO, MORADOR |
| Gerenciamento de moradores | MORADOR, QUARTO |
| Controle de acesso | CONTA_ACESSO, MORADOR |
| Eventos históricos | EVENTO, CONTA_ACESSO, MORADOR |
| Participações em eventos | PARTICIPACAO_EVENTO, MORADOR, EVENTO |
| Livro de visitas | DEPOIMENTO, CONTA_ACESSO, MORADOR |
| Cadastro de interessados | INTERESSADO_VISITA, QUARTO |

## 9. Validação

Os requisitos foram utilizados como referência para os testes funcionais e de integridade registrados em docs/testes.md.

A implementação encontra-se disponível no código-fonte da aplicação e nos scripts SQL da pasta database.