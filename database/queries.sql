
-- =====================================================
-- Sistema de Banco de Dados - República DuBodi
-- Disciplina: Banco de Dados I - CSI602
-- Universidade Federal de Ouro Preto - UFOP
-- SGBD: PostgreSQL
-- Arquivo: queries.sql
-- =====================================================

-- Consultas utilizadas pelo back-end do sistema.
-- Os parâmetros $1, $2, $3... serão preenchidos
-- pela aplicação durante a execução.
--
-- Não executar este arquivo integralmente no pgAdmin.


-- =====================================================
-- 1. CONSULTAS PÚBLICAS
-- Consultas utilizadas na página inicial do site
-- =====================================================


-- 1.1. Consultar moradores atuais
-- Ordenação por hierarquia e antiguidade.
-- A data de aceitação não é retornada publicamente.

SELECT id_morador,
       nome_completo,
       apelido,
       curso,
       ano_ingresso,
       foto_url,
       status_hierarquia,
       periodo_ingresso,
       instituicao,
       cidade_origem
FROM MORADOR
WHERE status_hierarquia <> 'Ex-morador'
ORDER BY
    CASE status_hierarquia
        WHEN 'Decano' THEN 1
        WHEN 'Morador' THEN 2
        WHEN 'Semi Bixo' THEN 3
        WHEN 'Calouro' THEN 4
    END,
    data_aceitacao ASC NULLS LAST;


-- 1.2. Consultar ex-moradores
-- Ordenados pela data de aceitação.

SELECT id_morador,
       nome_completo,
       apelido,
       curso,
       ano_ingresso,
       ano_saida,
       foto_url,
       status_hierarquia,
       periodo_ingresso,
       instituicao,
       cidade_origem
FROM MORADOR
WHERE status_hierarquia = 'Ex-morador'
ORDER BY data_aceitacao ASC NULLS LAST;


-- 1.3. Consultar todos os quartos e suas vagas

SELECT *
FROM vw_vagas_quartos
ORDER BY id_quarto;


-- 1.4. Consultar somente quartos com vagas disponíveis

SELECT *
FROM vw_vagas_quartos
WHERE vagas_disponiveis > 0
ORDER BY id_quarto;


-- 1.5. Consultar o total de vagas disponíveis

SELECT SUM(vagas_disponiveis) AS total_vagas
FROM vw_vagas_quartos;


-- 1.6. Consultar a quantidade de moradores atuais

SELECT COUNT(*) AS total_moradores
FROM vw_moradores_atuais;


-- 1.7. Consultar a quantidade de ex-moradores

SELECT COUNT(*) AS total_ex_moradores
FROM vw_ex_moradores;


-- 1.8. Consultar eventos históricos aprovados

SELECT *
FROM vw_eventos_aprovados
ORDER BY ano ASC;


-- 1.9. Consultar depoimentos aprovados

SELECT *
FROM vw_depoimentos_aprovados
ORDER BY data_envio DESC;


-- =====================================================
-- 2. GESTÃO DE QUARTOS
-- Operações destinadas ao painel administrativo
-- =====================================================


-- 2.1. Consultar um quarto específico
-- $1 = identificador do quarto

SELECT *
FROM QUARTO
WHERE id_quarto = $1;


-- 2.2. Cadastrar um novo quarto

INSERT INTO QUARTO
(nome_identificador, capacidade_maxima,
 descricao, comodidades)
VALUES ($1, $2, $3, $4);


-- 2.3. Alterar os dados de um quarto
-- Validar a nova capacidade antes da alteração.

UPDATE QUARTO
SET nome_identificador = $1,
    capacidade_maxima = $2,
    descricao = $3,
    comodidades = $4
WHERE id_quarto = $5;


-- 2.4. Consultar moradores ativos de determinado quarto

SELECT id_morador,
       nome_completo,
       apelido,
       status_hierarquia
FROM MORADOR
WHERE id_quarto = $1
AND status_hierarquia <> 'Ex-morador';


-- 2.5. Consultar a quantidade de ocupantes de um quarto

SELECT COUNT(*) AS ocupantes
FROM MORADOR
WHERE id_quarto = $1
AND status_hierarquia <> 'Ex-morador';


-- 2.6. Verificar as vagas de um quarto específico

SELECT vagas_disponiveis
FROM vw_vagas_quartos
WHERE id_quarto = $1;

-- 2.7. Excluir um quarto
-- A exclusão será bloqueada pelas chaves estrangeiras
-- caso existam moradores ou interessados vinculados.

DELETE FROM QUARTO
WHERE id_quarto = $1
RETURNING id_quarto;


-- 2.8. Bloquear um quarto durante uma transação
-- Utilizado nas operações de alteração de capacidade
-- e vinculação de moradores.

SELECT id_quarto
FROM QUARTO
WHERE id_quarto = $1
FOR UPDATE;


-- =====================================================
-- 3. GESTÃO DE MORADORES
-- Cadastro, edição e evolução hierárquica
-- =====================================================


-- 3.1. Consultar todos os integrantes
-- Consulta exclusiva do painel administrativo.

SELECT *
FROM MORADOR
ORDER BY
    CASE status_hierarquia
        WHEN 'Decano' THEN 1
        WHEN 'Morador' THEN 2
        WHEN 'Semi Bixo' THEN 3
        WHEN 'Calouro' THEN 4
        WHEN 'Ex-morador' THEN 5
    END,
    data_aceitacao ASC NULLS LAST;


-- 3.2. Consultar um morador específico

SELECT *
FROM MORADOR
WHERE id_morador = $1;


-- 3.3. Cadastrar um novo calouro
-- O quarto deve possuir vaga disponível.
-- Calouros ainda não possuem data de aceitação.

INSERT INTO MORADOR
(nome_completo, apelido, curso, ano_ingresso,
 ano_saida, data_aceitacao, foto_url,
 status_hierarquia, periodo_ingresso,
 instituicao, cidade_origem, id_quarto)
VALUES
($1, $2, $3, $4,
 NULL, NULL, $5,
 'Calouro', $6,
 $7, $8, $9);


-- 3.4. Alterar os dados pessoais de um morador
-- Não modifica sua hierarquia ou quarto.

UPDATE MORADOR
SET nome_completo = $1,
    apelido = $2,
    curso = $3,
    ano_ingresso = $4,
    foto_url = $5,
    periodo_ingresso = $6,
    instituicao = $7,
    cidade_origem = $8
WHERE id_morador = $9;


-- 3.5. Alterar a fotografia de um morador

UPDATE MORADOR
SET foto_url = $1
WHERE id_morador = $2;


-- 3.6. Alterar a data de aceitação
-- A data deve seguir o padrão AAAA-MM-01.
-- Somente integrantes já aceitos.

UPDATE MORADOR
SET data_aceitacao = $1
WHERE id_morador = $2
AND status_hierarquia <> 'Calouro';


-- 3.7. Transferir um morador para outro quarto
-- Verificar a disponibilidade do quarto de destino.

UPDATE MORADOR
SET id_quarto = $1
WHERE id_morador = $2
AND status_hierarquia <> 'Ex-morador';


-- -----------------------------------------------------
-- PROMOÇÕES HIERÁRQUICAS
-- -----------------------------------------------------


-- 3.8. Promover Calouro para Semi Bixo
-- Registra a data de aceitação.

UPDATE MORADOR
SET status_hierarquia = 'Semi Bixo',
    data_aceitacao = $1
WHERE id_morador = $2
AND status_hierarquia = 'Calouro';


-- 3.9. Promover Semi Bixo para Morador

UPDATE MORADOR
SET status_hierarquia = 'Morador'
WHERE id_morador = $1
AND status_hierarquia = 'Semi Bixo';


-- 3.10. Promover Morador para Decano

UPDATE MORADOR
SET status_hierarquia = 'Decano'
WHERE id_morador = $1
AND status_hierarquia = 'Morador';


-- 3.11. Alterar Decano para Ex-morador
-- Registra o ano de saída e libera o quarto.
-- Executar juntamente com a operação 4.9.

UPDATE MORADOR
SET status_hierarquia = 'Ex-morador',
    ano_saida = $1,
    id_quarto = NULL
WHERE id_morador = $2
AND status_hierarquia = 'Decano';


-- -----------------------------------------------------
-- REGRESSÕES HIERÁRQUICAS
-- -----------------------------------------------------


-- 3.12. Regredir Ex-morador para Decano
-- É necessário selecionar um quarto com vaga.

UPDATE MORADOR
SET status_hierarquia = 'Decano',
    ano_saida = NULL,
    id_quarto = $1
WHERE id_morador = $2
AND status_hierarquia = 'Ex-morador';


-- 3.13. Regredir Decano para Morador

UPDATE MORADOR
SET status_hierarquia = 'Morador'
WHERE id_morador = $1
AND status_hierarquia = 'Decano';


-- 3.14. Regredir Morador para Semi Bixo

UPDATE MORADOR
SET status_hierarquia = 'Semi Bixo'
WHERE id_morador = $1
AND status_hierarquia = 'Morador';


-- 3.15. Regredir Semi Bixo para Calouro
-- Limpa a data de aceitação.

UPDATE MORADOR
SET status_hierarquia = 'Calouro',
    data_aceitacao = NULL
WHERE id_morador = $1
AND status_hierarquia = 'Semi Bixo';

-- 3.16. Consultar integrantes juntamente com seus quartos

SELECT M.id_morador,
       M.nome_completo,
       M.apelido,
       M.curso,
       M.status_hierarquia,
       M.id_quarto,
       Q.nome_identificador AS nome_quarto

FROM MORADOR M

LEFT JOIN QUARTO Q

ON M.id_quarto = Q.id_quarto;


-- 3.17. Bloquear um morador durante uma transação
-- Utilizado para edição, transferência e mudanças
-- de hierarquia.

SELECT *
FROM MORADOR
WHERE id_morador = $1
FOR UPDATE;

-- =====================================================
-- 3.18. Exclusão definitiva de um morador
-- Operação exclusiva da conta ADMIN.
-- Executar na mesma transação.
-- =====================================================

BEGIN;


SELECT id_morador
FROM MORADOR
WHERE id_morador = $1
FOR UPDATE;


UPDATE CONTA_ACESSO
SET tipo_conta = 'VISITANTE',
    conta_aprovada = FALSE,
    id_morador = NULL,
    id_aprovador = NULL
WHERE id_morador = $1;


UPDATE CONTA_ACESSO
SET id_aprovador = NULL
WHERE id_aprovador = $1;


DELETE FROM PARTICIPACAO_EVENTO
WHERE id_morador = $1;


UPDATE EVENTO
SET id_morador_moderador = NULL
WHERE id_morador_moderador = $1;


UPDATE DEPOIMENTO
SET id_morador_moderador = NULL
WHERE id_morador_moderador = $1;


DELETE FROM MORADOR
WHERE id_morador = $1;


COMMIT;

-- 3.19. Alterar hierarquia sem mudanças adicionais
-- Validar previamente se a mudança é permitida.
-- $1 = nova hierarquia
-- $2 = identificador do morador
-- $3 = hierarquia atual

UPDATE MORADOR
SET status_hierarquia = $1
WHERE id_morador = $2
AND status_hierarquia = $3;
-- =====================================================
-- 4. CONTAS DE ACESSO
-- Cadastro, autenticação e aprovação
-- =====================================================


-- 4.1. Verificar se um e-mail já está cadastrado

SELECT id_conta
FROM CONTA_ACESSO
WHERE email = $1;


-- 4.2. Cadastrar uma conta de visitante
-- Visitantes possuem aprovação imediata.
-- A senha deve ser convertida em hash pelo back-end.

INSERT INTO CONTA_ACESSO
(nome_exibicao, email, senha_hash, tipo_conta,
 conta_aprovada, id_morador, id_aprovador)
VALUES
($1, $2, $3, 'VISITANTE',
 TRUE, NULL, NULL);


-- 4.3. Consultar moradores disponíveis para vinculação
-- Retorna moradores ativos que ainda não possuem conta.

SELECT M.id_morador,
       M.nome_completo,
       M.apelido
FROM MORADOR M
WHERE M.status_hierarquia <> 'Ex-morador'
AND M.id_morador NOT IN
    (SELECT C.id_morador
     FROM CONTA_ACESSO C
     WHERE C.id_morador IS NOT NULL)
ORDER BY M.nome_completo;


-- 4.4. Solicitar uma conta de morador
-- A conta inicia aguardando aprovação.
-- O integrante deve estar ativo e sem conta vinculada.

INSERT INTO CONTA_ACESSO
(nome_exibicao, email, senha_hash, tipo_conta,
 conta_aprovada, id_morador, id_aprovador)
VALUES
($1, $2, $3, 'MORADOR',
 FALSE, $4, NULL);


-- 4.5. Buscar uma conta para autenticação
-- O back-end compara a senha com o hash armazenado.
-- O hash nunca deve ser enviado ao front-end.

SELECT C.id_conta,
       C.nome_exibicao,
       C.email,
       C.senha_hash,
       C.tipo_conta,
       C.conta_aprovada,
       C.id_morador,
       M.status_hierarquia
FROM CONTA_ACESSO C LEFT JOIN MORADOR M
ON C.id_morador = M.id_morador
WHERE C.email = $1;


-- 4.6. Verificar acesso ao painel de gestão

SELECT C.id_conta,
       C.id_morador,
       C.tipo_conta

FROM CONTA_ACESSO C
LEFT JOIN MORADOR M
ON C.id_morador = M.id_morador
WHERE C.id_conta = $1
AND C.conta_aprovada = TRUE
AND (
    C.tipo_conta = 'ADMIN'
    OR (
        C.tipo_conta = 'MORADOR'
        AND M.status_hierarquia <> 'Ex-morador'
    )
);


-- 4.7. Consultar contas aguardando aprovação

SELECT C.id_conta,
       C.nome_exibicao,
       C.email,
       C.data_criacao,
       M.apelido,
       M.status_hierarquia
FROM CONTA_ACESSO C, MORADOR M
WHERE C.id_morador = M.id_morador
AND C.tipo_conta = 'MORADOR'
AND C.conta_aprovada = FALSE
AND M.status_hierarquia <> 'Ex-morador'
ORDER BY C.data_criacao;


-- 4.8. Aprovar uma conta de morador
-- $1 = ID do aprovador (NULL para ADMIN)
-- $2 = ID da conta que será aprovada
-- $3 = ID do morador vinculado
-- Validar autorização e vínculo antes do UPDATE.

UPDATE CONTA_ACESSO
SET conta_aprovada = TRUE,
    id_aprovador = $1
WHERE id_conta = $2
AND tipo_conta = 'MORADOR'
AND conta_aprovada = FALSE
AND id_morador = $3
RETURNING id_conta;


-- 4.9. Retirar o acesso administrativo de um ex-morador
-- Converte a conta administrativa em conta comum.
-- Executar juntamente com a operação 3.11,
-- na mesma transação.

UPDATE CONTA_ACESSO
SET tipo_conta = 'VISITANTE',
    id_morador = NULL,
    id_aprovador = NULL
WHERE id_morador = $1
AND tipo_conta = 'MORADOR';


-- 4.10. Consultar contas de moradores e seus aprovadores

SELECT C.id_conta,
       C.nome_exibicao,
       C.email,
       C.conta_aprovada,
       M.apelido AS aprovador
FROM CONTA_ACESSO C LEFT JOIN MORADOR M
ON C.id_aprovador = M.id_morador
WHERE C.tipo_conta = 'MORADOR';

-- 4.11. Consultar contas de moradores e aprovadores

SELECT C.id_conta,
       C.nome_exibicao,
       C.email,
       C.conta_aprovada,
       C.data_criacao,
       C.id_morador,
       M.apelido,
       M.status_hierarquia,
       A.apelido AS aprovador

FROM CONTA_ACESSO C

INNER JOIN MORADOR M
ON C.id_morador = M.id_morador

LEFT JOIN MORADOR A
ON C.id_aprovador = A.id_morador

WHERE C.tipo_conta = 'MORADOR'

AND M.status_hierarquia <> 'Ex-morador'

ORDER BY C.conta_aprovada ASC,
         C.data_criacao ASC;


-- 4.12. Recusar solicitação de morador

UPDATE CONTA_ACESSO
SET tipo_conta = 'VISITANTE',
    conta_aprovada = TRUE,
    id_morador = NULL,
    id_aprovador = NULL
WHERE id_conta = $1
AND tipo_conta = 'MORADOR'
AND conta_aprovada = FALSE;


-- 4.13. Revogar acesso administrativo

UPDATE CONTA_ACESSO
SET tipo_conta = 'VISITANTE',
    conta_aprovada = TRUE,
    id_morador = NULL,
    id_aprovador = NULL
WHERE id_conta = $1
AND tipo_conta = 'MORADOR'
AND conta_aprovada = TRUE;


-- 4.14. Solicitar vínculo utilizando conta existente
-- Validar e bloquear o morador previamente.
-- $1 = ID do morador
-- $2 = ID da conta autenticada

UPDATE CONTA_ACESSO
SET tipo_conta = 'MORADOR',
    conta_aprovada = FALSE,
    id_morador = $1,
    id_aprovador = NULL
WHERE id_conta = $2
AND tipo_conta = 'VISITANTE'
AND conta_aprovada = TRUE
AND id_morador IS NULL;


-- =====================================================
-- 5. EVENTOS HISTÓRICOS
-- Cadastro, sugestões e moderação
-- =====================================================


-- 5.1. Consultar todos os eventos
-- Consulta exclusiva do painel administrativo.

SELECT *
FROM EVENTO
ORDER BY ano ASC;


-- 5.2. Consultar um evento público específico

SELECT *
FROM vw_eventos_aprovados
WHERE id_evento = $1;


-- 5.3. Sugerir um evento como visitante
-- O evento inicia aguardando aprovação.
-- O ID da conta vem da sessão do usuário.

INSERT INTO EVENTO
(titulo, ano, descricao, tipo, aprovado,
 id_conta_criador, id_morador_moderador)
VALUES
($1, $2, $3, $4, FALSE, $5, NULL);


-- 5.4. Cadastrar um evento como morador administrador
-- O evento é publicado imediatamente.

INSERT INTO EVENTO
(titulo, ano, descricao, tipo, aprovado,
 id_conta_criador, id_morador_moderador)
VALUES
($1, $2, $3, $4, TRUE, $5, NULL);


-- 5.5. Consultar eventos aguardando aprovação

SELECT E.id_evento,
       E.titulo,
       E.ano,
       E.descricao,
       E.tipo,
       C.nome_exibicao AS autor
FROM EVENTO E, CONTA_ACESSO C
WHERE E.id_conta_criador = C.id_conta
AND E.aprovado = FALSE
ORDER BY E.id_evento;


-- 5.6. Aprovar um evento sugerido
-- $1 = ID do morador moderador
-- $2 = ID do evento

UPDATE EVENTO
SET aprovado = TRUE,
    id_morador_moderador = $1
WHERE id_evento = $2
AND aprovado = FALSE;


-- 5.7. Alterar os dados de um evento

UPDATE EVENTO
SET titulo = $1,
    ano = $2,
    descricao = $3,
    tipo = $4
WHERE id_evento = $5;


-- 5.8. Retirar um evento da página pública
-- Mantém o registro no banco.

UPDATE EVENTO
SET aprovado = FALSE,
    id_morador_moderador = NULL
WHERE id_evento = $1;

-- 5.9. Excluir definitivamente um evento
-- Executar todas as operações na mesma transação.

BEGIN;

SELECT id_evento
FROM EVENTO
WHERE id_evento = $1
FOR UPDATE;

DELETE FROM PARTICIPACAO_EVENTO
WHERE id_evento = $1;

DELETE FROM EVENTO
WHERE id_evento = $1;

COMMIT;


-- 5.10. Consultar eventos com autor,
-- moderador e quantidade de participantes.

SELECT E.id_evento,
       E.titulo,
       E.ano,
       E.descricao,
       E.tipo,
       E.aprovado,
       C.nome_exibicao AS autor,
       M.apelido AS moderador,
       (
           SELECT COUNT(*)
           FROM PARTICIPACAO_EVENTO P
           WHERE P.id_evento = E.id_evento
       ) AS total_participantes

FROM EVENTO E

INNER JOIN CONTA_ACESSO C
ON E.id_conta_criador = C.id_conta

LEFT JOIN MORADOR M
ON E.id_morador_moderador = M.id_morador

ORDER BY E.ano ASC, E.id_evento ASC;


-- =====================================================
-- 6. PARTICIPAÇÃO EM EVENTOS
-- Relacionamento N:M entre MORADOR e EVENTO
-- =====================================================


-- 6.1. Vincular um integrante a um evento

INSERT INTO PARTICIPACAO_EVENTO
(id_morador, id_evento)
VALUES ($1, $2);


-- 6.2. Consultar participantes de um evento aprovado

SELECT M.id_morador,
       M.nome_completo,
       M.apelido,
       M.foto_url
FROM MORADOR M, PARTICIPACAO_EVENTO P, EVENTO E
WHERE M.id_morador = P.id_morador
AND P.id_evento = E.id_evento
AND E.id_evento = $1
AND E.aprovado = TRUE;


-- 6.3. Consultar eventos aprovados dos quais
-- determinado integrante participou

SELECT E.id_evento,
       E.titulo,
       E.ano,
       E.tipo
FROM EVENTO E, PARTICIPACAO_EVENTO P
WHERE E.id_evento = P.id_evento
AND P.id_morador = $1
AND E.aprovado = TRUE
ORDER BY E.ano;


-- 6.4. Remover a participação de um integrante

DELETE FROM PARTICIPACAO_EVENTO
WHERE id_morador = $1
AND id_evento = $2;


-- 6.5. Consultar a quantidade de participantes
-- de determinado evento

SELECT COUNT(*) AS total_participantes
FROM PARTICIPACAO_EVENTO
WHERE id_evento = $1;

-- 6.6. Consultar integrantes e verificar
-- se participam de determinado evento.

SELECT M.id_morador,
       M.nome_completo,
       M.apelido,
       M.status_hierarquia,

       EXISTS (
           SELECT 1
           FROM PARTICIPACAO_EVENTO P
           WHERE P.id_morador = M.id_morador
           AND P.id_evento = $1
       ) AS participante

FROM MORADOR M

ORDER BY participante DESC, M.apelido ASC;


-- =====================================================
-- 7. DEPOIMENTOS E RESENHAS
-- Livro de visitas da República DuBodi
-- =====================================================


-- 7.1. Cadastrar um depoimento
-- Todos os depoimentos iniciam pendentes.
-- O ID do autor vem da sessão do usuário.

INSERT INTO DEPOIMENTO
(vinculo, mensagem, aprovado,
 id_conta_autor, id_morador_moderador)
VALUES
($1, $2, FALSE, $3, NULL);


-- 7.2. Consultar todos os depoimentos
-- Consulta exclusiva do painel administrativo.

SELECT D.id_depoimento,
       C.nome_exibicao AS autor,
       D.vinculo,
       D.mensagem,
       D.data_envio,
       D.aprovado
FROM DEPOIMENTO D, CONTA_ACESSO C
WHERE D.id_conta_autor = C.id_conta
ORDER BY D.data_envio DESC;


-- 7.3. Consultar depoimentos aguardando aprovação

SELECT D.id_depoimento,
       C.nome_exibicao AS autor,
       D.vinculo,
       D.mensagem,
       D.data_envio
FROM DEPOIMENTO D, CONTA_ACESSO C
WHERE D.id_conta_autor = C.id_conta
AND D.aprovado = FALSE
ORDER BY D.data_envio;


-- 7.4. Aprovar um depoimento
-- $1 = ID do morador moderador
-- $2 = ID do depoimento

UPDATE DEPOIMENTO
SET aprovado = TRUE,
    id_morador_moderador = $1
WHERE id_depoimento = $2
AND aprovado = FALSE;


-- 7.5. Retirar um depoimento da página pública

UPDATE DEPOIMENTO
SET aprovado = FALSE,
    id_morador_moderador = NULL
WHERE id_depoimento = $1;


-- 7.6. Excluir um depoimento
-- Operação exclusiva de administradores.

DELETE FROM DEPOIMENTO
WHERE id_depoimento = $1;


-- 7.7. Consultar os depoimentos do usuário autenticado

SELECT id_depoimento,
       vinculo,
       mensagem,
       data_envio,
       aprovado
FROM DEPOIMENTO
WHERE id_conta_autor = $1
ORDER BY data_envio DESC;

-- 7.8. Consultar depoimentos com autor e moderador

SELECT D.id_depoimento,
       D.vinculo,
       D.mensagem,
       D.data_envio,
       D.aprovado,
       C.nome_exibicao AS autor,
       M.apelido AS moderador

FROM DEPOIMENTO D

INNER JOIN CONTA_ACESSO C
ON D.id_conta_autor = C.id_conta

LEFT JOIN MORADOR M
ON D.id_morador_moderador = M.id_morador

ORDER BY D.data_envio DESC,
         D.id_depoimento DESC;

-- 7.9. Cadastrar depoimento verificando a conta
-- $1 = vínculo
-- $2 = mensagem
-- $3 = ID da conta autenticada

INSERT INTO DEPOIMENTO
(
    vinculo,
    mensagem,
    aprovado,
    id_conta_autor,
    id_morador_moderador
)

SELECT $1,
       $2,
       FALSE,
       C.id_conta,
       NULL

FROM CONTA_ACESSO C

LEFT JOIN MORADOR M
ON C.id_morador = M.id_morador

WHERE C.id_conta = $3

AND C.conta_aprovada = TRUE

AND (
    C.tipo_conta IN ('VISITANTE', 'ADMIN')
    OR (
        C.tipo_conta = 'MORADOR'
        AND M.status_hierarquia <> 'Ex-morador'
    )
)

RETURNING id_depoimento;
-- =====================================================
-- 8. INTERESSADOS EM VISITAS
-- Formulário de interesse e acompanhamento
-- =====================================================


-- 8.1. Cadastrar um interessado
-- O quarto desejado é opcional.
-- Caso informado, deve possuir vaga disponível.

INSERT INTO INTERESSADO_VISITA
(nome_interessado, curso_pretendido,
 telefone_whatsapp, observacao,
 id_quarto_desejado)
VALUES ($1, $2, $3, $4, $5);


-- 8.2. Consultar todos os interessados
-- Consulta exclusiva do painel administrativo.

SELECT I.id_interessado,
       I.nome_interessado,
       I.curso_pretendido,
       I.telefone_whatsapp,
       I.data_interesse,
       I.observacao,
       I.id_quarto_desejado,
       Q.nome_identificador AS quarto_desejado

FROM INTERESSADO_VISITA I

LEFT JOIN QUARTO Q
ON I.id_quarto_desejado = Q.id_quarto

ORDER BY I.data_interesse DESC,
         I.id_interessado DESC;


-- 8.3. Consultar um interessado específico

SELECT *
FROM INTERESSADO_VISITA
WHERE id_interessado = $1;


-- 8.4. Consultar interessados em determinado quarto

SELECT nome_interessado,
       curso_pretendido,
       telefone_whatsapp,
       data_interesse
FROM INTERESSADO_VISITA
WHERE id_quarto_desejado = $1;


-- 8.5. Consultar interessados sem preferência de quarto

SELECT nome_interessado,
       curso_pretendido,
       telefone_whatsapp
FROM INTERESSADO_VISITA
WHERE id_quarto_desejado IS NULL;


-- 8.6. Consultar a quantidade de interessados

SELECT COUNT(*) AS total_interessados
FROM INTERESSADO_VISITA;


-- 8.7. Excluir um registro de interesse
-- Operação exclusiva de administradores.

DELETE FROM INTERESSADO_VISITA
WHERE id_interessado = $1;

-- 8.8. Atualizar os dados de um interessado
-- Operação exclusiva do painel administrativo.

UPDATE INTERESSADO_VISITA

SET nome_interessado = $1,
    curso_pretendido = $2,
    telefone_whatsapp = $3,
    observacao = $4,
    id_quarto_desejado = $5

WHERE id_interessado = $6

AND (
    $5::INT IS NULL

    OR id_quarto_desejado = $5::INT

    OR EXISTS (
        SELECT 1
        FROM vw_vagas_quartos
        WHERE id_quarto = $5::INT
        AND vagas_disponiveis > 0
    )
)

RETURNING id_interessado;

