
-- =====================================================
-- Sistema de Banco de Dados - República DuBodi
-- Disciplina: Banco de Dados I - CSI602
-- Universidade Federal de Ouro Preto - UFOP
-- SGBD: PostgreSQL
-- Arquivo: testes.sql
-- =====================================================


-- =====================================================
-- 1. TESTES DA ESTRUTURA DO BANCO DE DADOS
-- =====================================================

-- Teste 01: Verificar o banco de dados conectado

SELECT current_database();


-- Teste 02: Verificar as tabelas criadas

SELECT table_name
FROM INFORMATION_SCHEMA.TABLES
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE';


-- Teste 03: Verificar as Views criadas

SELECT table_name
FROM INFORMATION_SCHEMA.VIEWS
WHERE table_schema = 'public';


-- =====================================================
-- 2. TESTES DO POVOAMENTO DAS TABELAS
-- =====================================================

-- Teste 04: Consultar os quartos cadastrados

SELECT *
FROM QUARTO
ORDER BY id_quarto;


-- Teste 05: Consultar os moradores cadastrados

SELECT *
FROM MORADOR
ORDER BY id_morador;


-- Teste 06: Consultar as contas cadastradas

SELECT id_conta, nome_exibicao, tipo_conta, conta_aprovada
FROM CONTA_ACESSO
ORDER BY id_conta;


-- Teste 07: Consultar os eventos cadastrados

SELECT *
FROM EVENTO
ORDER BY id_evento;


-- Teste 08: Consultar as participações em eventos

SELECT *
FROM PARTICIPACAO_EVENTO;


-- Teste 09: Consultar os depoimentos cadastrados

SELECT *
FROM DEPOIMENTO
ORDER BY id_depoimento;


-- Teste 10: Consultar os interessados em visitas

SELECT *
FROM INTERESSADO_VISITA
ORDER BY id_interessado;


-- =====================================================
-- 3. TESTES DAS VIEWS
-- =====================================================

-- Teste 11: Consultar os moradores atuais

SELECT *
FROM vw_moradores_atuais;


-- Teste 12: Consultar os ex-moradores

SELECT *
FROM vw_ex_moradores;


-- Teste 13: Consultar as vagas disponíveis por quarto

SELECT nome_identificador,
       capacidade_maxima,
       ocupantes,
       vagas_disponiveis
FROM vw_vagas_quartos
ORDER BY id_quarto;


-- Teste 14: Consultar o total de vagas disponíveis

SELECT SUM(vagas_disponiveis) AS total_vagas
FROM vw_vagas_quartos;


-- Teste 15: Consultar os eventos aprovados

SELECT *
FROM vw_eventos_aprovados
ORDER BY ano;


-- Teste 16: Consultar os depoimentos aprovados

SELECT *
FROM vw_depoimentos_aprovados
ORDER BY data_envio DESC;


-- =====================================================
-- 4. TESTES DOS RELACIONAMENTOS
-- =====================================================

-- Teste 17: Consultar os moradores e seus quartos

SELECT M.apelido, Q.nome_identificador
FROM MORADOR M, QUARTO Q
WHERE M.id_quarto = Q.id_quarto
ORDER BY Q.id_quarto;


-- Teste 18: Consultar os participantes dos eventos

SELECT E.titulo, M.apelido
FROM EVENTO E, MORADOR M, PARTICIPACAO_EVENTO P
WHERE E.id_evento = P.id_evento
AND M.id_morador = P.id_morador
ORDER BY E.id_evento;


-- Teste 19: Consultar os interessados e seus quartos
-- de preferência

SELECT I.nome_interessado,
       I.curso_pretendido,
       Q.nome_identificador
FROM INTERESSADO_VISITA I LEFT JOIN QUARTO Q
ON I.id_quarto_desejado = Q.id_quarto;


-- =====================================================
-- 5. TESTES DE APROVAÇÃO E MODERAÇÃO
-- =====================================================

-- Teste 20: Consultar as contas aguardando aprovação

SELECT nome_exibicao, email, tipo_conta
FROM CONTA_ACESSO
WHERE conta_aprovada = FALSE;


-- Teste 21: Consultar os eventos aguardando aprovação

SELECT titulo, ano, tipo
FROM EVENTO
WHERE aprovado = FALSE;


-- Teste 22: Consultar os depoimentos pendentes

SELECT C.nome_exibicao, D.mensagem
FROM CONTA_ACESSO C, DEPOIMENTO D
WHERE C.id_conta = D.id_conta_autor
AND D.aprovado = FALSE;

-- Teste 23: Consutar caminho das fotografias

SELECT apelido, foto_url
FROM vw_moradores_atuais;

-- =====================================================
-- TESTES DAS CONSULTAS FUNCIONAIS
-- =====================================================


-- Teste 24: Verificar a ordenação hierárquica

SELECT apelido, status_hierarquia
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


-- Teste 25: Consultar somente quartos com vagas

SELECT nome_identificador, vagas_disponiveis
FROM vw_vagas_quartos
WHERE vagas_disponiveis > 0;


-- Teste 26: Verificar contas com acesso administrativo

SELECT C.nome_exibicao, M.apelido
FROM CONTA_ACESSO C, MORADOR M
WHERE C.id_morador = M.id_morador
AND C.tipo_conta = 'MORADOR'
AND C.conta_aprovada = TRUE
AND M.status_hierarquia <> 'Ex-morador';

-- Teste 27: Consultar cadastros de interessados em visitas junto ao quarto desejado    

SELECT I.id_interessado,
       I.nome_interessado,
       I.curso_pretendido,
       I.telefone_whatsapp,
       I.data_interesse,
       I.observacao,
       Q.nome_identificador AS quarto_desejado

FROM INTERESSADO_VISITA I
LEFT JOIN QUARTO Q

ON I.id_quarto_desejado = Q.id_quarto

ORDER BY I.data_interesse DESC;