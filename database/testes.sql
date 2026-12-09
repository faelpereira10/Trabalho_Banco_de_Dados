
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

SELECT C.id_conta,
       C.nome_exibicao,
       C.tipo_conta,
       M.apelido

FROM CONTA_ACESSO C

LEFT JOIN MORADOR M
ON C.id_morador = M.id_morador

WHERE C.conta_aprovada = TRUE

AND (
    C.tipo_conta = 'ADMIN'

    OR (
        C.tipo_conta = 'MORADOR'
        AND M.status_hierarquia <> 'Ex-morador'
    )
)

ORDER BY C.tipo_conta;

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


-- =====================================================
-- 6. TESTES FINAIS DE INTEGRIDADE E SEGURANÇA
-- =====================================================


-- Teste 28: Verificar quartos com capacidade excedida
-- Resultado esperado: nenhum registro.

SELECT *
FROM vw_vagas_quartos
WHERE vagas_disponiveis < 0;


-- Teste 29: Verificar moradores ativos sem quarto
-- Resultado esperado: nenhum registro.

SELECT id_morador, apelido, status_hierarquia
FROM MORADOR
WHERE status_hierarquia <> 'Ex-morador'
AND id_quarto IS NULL;


-- Teste 30: Verificar ex-moradores inconsistentes
-- Resultado esperado: nenhum registro.

SELECT id_morador, apelido, ano_saida, id_quarto
FROM MORADOR
WHERE status_hierarquia = 'Ex-morador'
AND (
    id_quarto IS NOT NULL
    OR ano_saida IS NULL
);


-- Teste 31: Verificar moradores ativos com ano de saída
-- Resultado esperado: nenhum registro.

SELECT id_morador, apelido, ano_saida
FROM MORADOR
WHERE status_hierarquia <> 'Ex-morador'
AND ano_saida IS NOT NULL;


-- Teste 32: Verificar datas de aceitação incompatíveis
-- com a hierarquia.
-- Resultado esperado: nenhum registro.

SELECT id_morador,
       apelido,
       status_hierarquia,
       data_aceitacao

FROM MORADOR

WHERE (
    status_hierarquia = 'Calouro'
    AND data_aceitacao IS NOT NULL
)

OR (
    status_hierarquia IN (
        'Semi Bixo',
        'Morador',
        'Decano'
    )
    AND data_aceitacao IS NULL
);


-- Teste 33: Verificar datas de aceitação inválidas
-- Resultado esperado: nenhum registro.

SELECT id_morador,
       apelido,
       ano_ingresso,
       ano_saida,
       data_aceitacao

FROM MORADOR

WHERE data_aceitacao IS NOT NULL

AND (
    EXTRACT(YEAR FROM data_aceitacao) < ano_ingresso

    OR data_aceitacao > CURRENT_DATE

    OR EXTRACT(DAY FROM data_aceitacao) <> 1

    OR (
        ano_saida IS NOT NULL
        AND EXTRACT(YEAR FROM data_aceitacao) > ano_saida
    )
);


-- Teste 34: Verificar contas de moradores
-- sem vínculo válido.
-- Resultado esperado: nenhum registro.

SELECT C.id_conta, C.nome_exibicao, C.tipo_conta

FROM CONTA_ACESSO C

LEFT JOIN MORADOR M
ON C.id_morador = M.id_morador

WHERE C.tipo_conta = 'MORADOR'

AND (
    C.id_morador IS NULL
    OR M.status_hierarquia = 'Ex-morador'
);


-- Teste 35: Verificar visitantes com vínculo indevido
-- Resultado esperado: nenhum registro.

SELECT id_conta, nome_exibicao
FROM CONTA_ACESSO
WHERE tipo_conta = 'VISITANTE'
AND (
    id_morador IS NOT NULL
    OR id_aprovador IS NOT NULL
);


-- Teste 36: Verificar a quantidade de contas ADMIN
-- Resultado esperado: 1.

SELECT COUNT(*) AS quantidade_admin
FROM CONTA_ACESSO
WHERE tipo_conta = 'ADMIN';


-- Teste 37: Verificar inconsistências na conta ADMIN
-- Resultado esperado: nenhum registro.

SELECT id_conta, nome_exibicao

FROM CONTA_ACESSO

WHERE tipo_conta = 'ADMIN'

AND (
    conta_aprovada = FALSE
    OR id_morador IS NOT NULL
    OR id_aprovador IS NOT NULL
);


-- Teste 38: Verificar contas duplicadas
-- Resultado esperado: nenhum registro.

SELECT LOWER(email), COUNT(*) AS quantidade

FROM CONTA_ACESSO

GROUP BY LOWER(email)

HAVING COUNT(*) > 1;


-- Teste 39: Verificar moradores com mais de uma conta
-- Resultado esperado: nenhum registro.

SELECT id_morador, COUNT(*) AS quantidade

FROM CONTA_ACESSO

WHERE id_morador IS NOT NULL

GROUP BY id_morador

HAVING COUNT(*) > 1;


-- Teste 40: Verificar contas sem hash bcrypt válido
-- Verificação básica de formato, não da senha.
-- Resultado esperado: nenhum registro.

SELECT id_conta, nome_exibicao, tipo_conta

FROM CONTA_ACESSO

WHERE senha_hash !~
    '^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$';


-- Teste 41: Verificar participações duplicadas
-- Resultado esperado: nenhum registro.

SELECT id_morador,
       id_evento,
       COUNT(*) AS quantidade

FROM PARTICIPACAO_EVENTO

GROUP BY id_morador, id_evento

HAVING COUNT(*) > 1;


-- Teste 42: Verificar eventos pendentes na View pública
-- Resultado esperado: nenhum registro.

SELECT E.id_evento, E.titulo

FROM EVENTO E

INNER JOIN vw_eventos_aprovados V
ON E.id_evento = V.id_evento

WHERE E.aprovado = FALSE;


-- Teste 43: Verificar depoimentos pendentes na View pública
-- Resultado esperado: nenhum registro.

SELECT D.id_depoimento

FROM DEPOIMENTO D

INNER JOIN vw_depoimentos_aprovados V
ON D.id_depoimento = V.id_depoimento

WHERE D.aprovado = FALSE;


-- Teste 44: Verificar exposição da data de aceitação
-- nas Views públicas de moradores.
-- Resultado esperado: nenhum registro.

SELECT table_name, column_name

FROM INFORMATION_SCHEMA.COLUMNS

WHERE table_schema = 'public'

AND table_name IN (
    'vw_moradores_atuais',
    'vw_ex_moradores'
)

AND column_name = 'data_aceitacao';


-- Teste 45: Verificar informações privadas nas Views
-- Resultado esperado: nenhum registro.

SELECT table_name, column_name

FROM INFORMATION_SCHEMA.COLUMNS

WHERE table_schema = 'public'

AND table_name IN (
    'vw_moradores_atuais',
    'vw_ex_moradores',
    'vw_vagas_quartos',
    'vw_eventos_aprovados',
    'vw_depoimentos_aprovados'
)

AND column_name IN (
    'senha_hash',
    'email',
    'telefone_whatsapp'
);


-- Teste 46: Verificar interessados com telefone
-- fora do padrão de tamanho aceito.
-- Resultado esperado: nenhum registro.

SELECT id_interessado, nome_interessado

FROM INTERESSADO_VISITA

WHERE telefone_whatsapp !~
    '^([0-9]{10,11}|55[0-9]{10,11})$';


-- Teste 47: Verificar os indicadores gerais

SELECT

    (SELECT COUNT(*)
     FROM MORADOR
     WHERE status_hierarquia <> 'Ex-morador')
        AS moradores_ativos,

    (SELECT COUNT(*)
     FROM MORADOR
     WHERE status_hierarquia = 'Ex-morador')
        AS ex_moradores,

    (SELECT COUNT(*)
     FROM QUARTO)
        AS quartos,

    (SELECT COALESCE(SUM(capacidade_maxima), 0)
     FROM QUARTO)
        AS capacidade_total,

    (SELECT COALESCE(SUM(ocupantes), 0)
     FROM vw_vagas_quartos)
        AS ocupantes,

    (SELECT COALESCE(SUM(vagas_disponiveis), 0)
     FROM vw_vagas_quartos)
        AS vagas_disponiveis,

    (SELECT COUNT(*)
     FROM EVENTO
     WHERE aprovado = TRUE)
        AS eventos_publicados,

    (SELECT COUNT(*)
     FROM DEPOIMENTO
     WHERE aprovado = TRUE)
        AS depoimentos_publicados,

    (SELECT COUNT(*)
     FROM INTERESSADO_VISITA)
        AS interessados;

