
-- Sistema de Banco de Dados - República DuBodi
-- Disciplina: Banco de Dados I - CSI602
-- SGBD: PostgreSQL

-- Tabela QUARTO

CREATE TABLE QUARTO (
    id_quarto           SERIAL,
    nome_identificador  VARCHAR(100) NOT NULL,
    capacidade_maxima   INT NOT NULL,
    descricao           VARCHAR(500),
    comodidades         VARCHAR(500),

    PRIMARY KEY (id_quarto),
    CHECK (capacidade_maxima > 0)
);


-- Tabela MORADOR

CREATE TABLE MORADOR (
    id_morador          SERIAL,
    nome_completo       VARCHAR(150) NOT NULL,
    apelido             VARCHAR(50) NOT NULL,
    curso               VARCHAR(100) NOT NULL,
    ano_ingresso        INT NOT NULL,
    ano_saida           INT,
    data_aceitacao      DATE,
    foto_url            VARCHAR(255),
    status_hierarquia   VARCHAR(20) NOT NULL,
    periodo_ingresso    VARCHAR(10),
    instituicao         VARCHAR(100),
    cidade_origem       VARCHAR(100),
    id_quarto           INT,

    PRIMARY KEY (id_morador),
    FOREIGN KEY (id_quarto) REFERENCES QUARTO(id_quarto),

    CHECK (status_hierarquia IN
        ('Calouro', 'Semi Bixo', 'Morador',
         'Decano', 'Ex-morador')),

    CHECK (ano_saida >= ano_ingresso)
);


-- Tabela CONTA_ACESSO

CREATE TABLE CONTA_ACESSO (
    id_conta            SERIAL,
    nome_exibicao       VARCHAR(150) NOT NULL,
    email               VARCHAR(150) NOT NULL,
    senha_hash          VARCHAR(255) NOT NULL,
    tipo_conta          VARCHAR(10) NOT NULL,
    conta_aprovada      BOOLEAN NOT NULL DEFAULT FALSE,
    data_criacao        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_morador          INT,
    id_aprovador        INT,

    PRIMARY KEY (id_conta),
    UNIQUE (email),
    UNIQUE (id_morador),

    FOREIGN KEY (id_morador) REFERENCES MORADOR(id_morador),
    FOREIGN KEY (id_aprovador) REFERENCES MORADOR(id_morador),

    CHECK (tipo_conta IN ('VISITANTE', 'MORADOR', 'ADMIN'))
);

CREATE UNIQUE INDEX unica_conta_institucional
ON CONTA_ACESSO (tipo_conta)
WHERE tipo_conta = 'ADMIN';


-- Tabela EVENTO

CREATE TABLE EVENTO (
    id_evento               SERIAL,
    titulo                  VARCHAR(150) NOT NULL,
    ano                     INT NOT NULL,
    descricao               VARCHAR(1000) NOT NULL,
    tipo                    VARCHAR(100) NOT NULL,
    aprovado                BOOLEAN NOT NULL DEFAULT FALSE,
    id_conta_criador        INT NOT NULL,
    id_morador_moderador    INT,

    PRIMARY KEY (id_evento),

    FOREIGN KEY (id_conta_criador)
        REFERENCES CONTA_ACESSO(id_conta),

    FOREIGN KEY (id_morador_moderador)
        REFERENCES MORADOR(id_morador)
);


-- Tabela PARTICIPACAO_EVENTO
-- Relacionamento N:M entre MORADOR e EVENTO

CREATE TABLE PARTICIPACAO_EVENTO (
    id_morador      INT,
    id_evento       INT,

    PRIMARY KEY (id_morador, id_evento),

    FOREIGN KEY (id_morador) REFERENCES MORADOR(id_morador),
    FOREIGN KEY (id_evento) REFERENCES EVENTO(id_evento)
);


-- Tabela DEPOIMENTO

CREATE TABLE DEPOIMENTO (
    id_depoimento           SERIAL,
    vinculo                 VARCHAR(50) NOT NULL,
    mensagem                VARCHAR(1000) NOT NULL,
    data_envio              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    aprovado                BOOLEAN NOT NULL DEFAULT FALSE,
    id_conta_autor          INT NOT NULL,
    id_morador_moderador    INT,

    PRIMARY KEY (id_depoimento),

    FOREIGN KEY (id_conta_autor)
        REFERENCES CONTA_ACESSO(id_conta),

    FOREIGN KEY (id_morador_moderador)
        REFERENCES MORADOR(id_morador)
);


-- Tabela INTERESSADO_VISITA

CREATE TABLE INTERESSADO_VISITA (
    id_interessado          SERIAL,
    nome_interessado        VARCHAR(150) NOT NULL,
    curso_pretendido        VARCHAR(100) NOT NULL,
    telefone_whatsapp       VARCHAR(20) NOT NULL,
    data_interesse          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    observacao              VARCHAR(500),
    id_quarto_desejado       INT,

    PRIMARY KEY (id_interessado),

    FOREIGN KEY (id_quarto_desejado)
        REFERENCES QUARTO(id_quarto)
);


ALTER TABLE CONTA_ACESSO
ADD CONSTRAINT conta_admin_check
CHECK (
    tipo_conta <> 'ADMIN'
    OR (
        id_morador IS NULL
        AND id_aprovador IS NULL
        AND conta_aprovada = TRUE
    )
);

BEGIN;

ALTER TABLE MORADOR
ADD CONSTRAINT morador_quarto_check
CHECK (
    (
        status_hierarquia = 'Ex-morador'
        AND id_quarto IS NULL
    )
    OR
    (
        status_hierarquia <> 'Ex-morador'
        AND id_quarto IS NOT NULL
    )
);


ALTER TABLE MORADOR
ADD CONSTRAINT morador_saida_check
CHECK (
    (
        status_hierarquia = 'Ex-morador'
        AND ano_saida IS NOT NULL
    )
    OR
    (
        status_hierarquia <> 'Ex-morador'
        AND ano_saida IS NULL
    )
);


ALTER TABLE MORADOR
ADD CONSTRAINT morador_aceitacao_check
CHECK (
    (
        status_hierarquia = 'Calouro'
        AND data_aceitacao IS NULL
    )
    OR
    (
        status_hierarquia IN (
            'Semi Bixo',
            'Morador',
            'Decano'
        )
        AND data_aceitacao IS NOT NULL
    )
    OR status_hierarquia = 'Ex-morador'
);


ALTER TABLE CONTA_ACESSO
ADD CONSTRAINT conta_vinculo_check
CHECK (
    (
        tipo_conta = 'MORADOR'
        AND id_morador IS NOT NULL
    )
    OR
    (
        tipo_conta IN ('VISITANTE', 'ADMIN')
        AND id_morador IS NULL
        AND id_aprovador IS NULL
    )
);

COMMIT;