
-- =====================================================
-- Sistema de Banco de Dados - República DuBodi
-- Disciplina: Banco de Dados I - CSI602
-- Universidade Federal de Ouro Preto - UFOP
-- SGBD: PostgreSQL
-- Arquivo: views.sql
-- =====================================================


-- =====================================================
-- VIEW 01: Moradores atuais
-- Retorna os integrantes ativos da república.
-- A data de aceitação não é exibida publicamente.
-- =====================================================

CREATE VIEW vw_moradores_atuais AS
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
WHERE status_hierarquia <> 'Ex-morador';


-- =====================================================
-- VIEW 02: Ex-moradores
-- Retorna os antigos integrantes da república.
-- =====================================================

CREATE VIEW vw_ex_moradores AS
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
WHERE status_hierarquia = 'Ex-morador';


-- =====================================================
-- VIEW 03: Vagas disponíveis por quarto
-- Calcula a ocupação e a disponibilidade dos quartos.
-- =====================================================

CREATE VIEW vw_vagas_quartos AS
SELECT Q.id_quarto,
       Q.nome_identificador,
       Q.capacidade_maxima,
       Q.descricao,
       Q.comodidades,
       COUNT(M.id_morador) AS ocupantes,
       Q.capacidade_maxima - COUNT(M.id_morador)
           AS vagas_disponiveis
FROM QUARTO Q LEFT JOIN MORADOR M
ON Q.id_quarto = M.id_quarto
AND M.status_hierarquia <> 'Ex-morador'
GROUP BY Q.id_quarto,
         Q.nome_identificador,
         Q.capacidade_maxima,
         Q.descricao,
         Q.comodidades;


-- =====================================================
-- VIEW 04: Eventos aprovados
-- Retorna somente eventos autorizados para publicação.
-- =====================================================

CREATE VIEW vw_eventos_aprovados AS
SELECT id_evento,
       titulo,
       ano,
       descricao,
       tipo
FROM EVENTO
WHERE aprovado = TRUE;


-- =====================================================
-- VIEW 05: Depoimentos aprovados
-- Retorna os depoimentos autorizados e seus autores.
-- =====================================================

CREATE VIEW vw_depoimentos_aprovados AS
SELECT D.id_depoimento,
       C.nome_exibicao,
       D.vinculo,
       D.mensagem,
       D.data_envio
FROM DEPOIMENTO D, CONTA_ACESSO C
WHERE D.id_conta_autor = C.id_conta
AND D.aprovado = TRUE;


