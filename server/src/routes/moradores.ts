import { Router } from "express";

import type { Response } from "express";
import type { PoolClient } from "pg";

import pool from "../database.js";

import {
  exigirAdministrador,
  exigirAdmin,
} from "../middlewares/autenticacao.js";

const router = Router();

// =====================================================
// ORDEM DAS HIERARQUIAS
// =====================================================

const hierarquias = [
    "Calouro",
    "Semi Bixo",
    "Morador",
    "Decano",
    "Ex-morador"
];

// =====================================================
// PROTEÇÃO ADMINISTRATIVA
// =====================================================

router.use("/gestao/moradores", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

router.use("/gestao/moradores", exigirAdministrador);

// =====================================================
// TRATAMENTO DE ERROS
// =====================================================

class ErroOperacao extends Error {
  status: number;

  constructor(status: number, mensagem: string) {
    super(mensagem);

    this.status = status;
  }
}

function responderErro(res: Response, erro: unknown) {
  if (erro instanceof ErroOperacao) {
    res.status(erro.status).json({
      mensagem: erro.message,
    });

    return;
  }

  console.error("Erro na gestão de moradores:", erro);

  res.status(500).json({
    mensagem: "Não foi possível concluir a operação.",
  });
}

// =====================================================
// VALIDAR IDENTIFICADORES
// =====================================================

function validarId(id: number) {
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    throw new ErroOperacao(400, "Identificador inválido.");
  }

  return id;
}

// =====================================================
// VALIDAR CAMPOS DE TEXTO
// =====================================================

function validarTexto(
  valor: unknown,
  campo: string,
  limite: number,
  obrigatorio = false,
): string | null {
  if (valor == null && !obrigatorio) {
    return null;
  }

  if (typeof valor !== "string") {
    throw new ErroOperacao(400, `${campo} inválido.`);
  }

  const texto = valor.trim();

  if (obrigatorio && !texto) {
    throw new ErroOperacao(400, `Preencha o campo ${campo}.`);
  }

  if (texto.length > limite) {
    throw new ErroOperacao(
      400,
      `${campo} deve possuir até ${limite} caracteres.`,
    );
  }

  return texto || null;
}

// =====================================================
// VALIDAR CAMINHO DA FOTOGRAFIA
// =====================================================

function validarFoto(valor: unknown) {
  const foto = validarTexto(valor, "Fotografia", 255);

  if (foto && !/^\/moradores\/[\w.-]+\.(png|jpg|jpeg|webp|svg)$/i.test(foto)) {
    throw new ErroOperacao(
      400,
      "Informe um caminho válido, como /moradores/foto.png.",
    );
  }

  return foto;
}

// =====================================================
// VALIDAR DADOS PESSOAIS
// =====================================================

function validarMorador(dados: any) {
  const {
    nome_completo,
    apelido,
    curso,
    ano_ingresso,
    foto_url,
    periodo_ingresso,
    instituicao,
    cidade_origem,
  } = dados ?? {};

  const anoAtual = new Date().getFullYear();

  if (
    typeof ano_ingresso !== "number" ||
    !Number.isInteger(ano_ingresso) ||
    ano_ingresso < 1900 ||
    ano_ingresso > anoAtual
  ) {
    throw new ErroOperacao(400, "Informe um ano de ingresso válido.");
  }

  const periodo = validarTexto(periodo_ingresso, "Período de ingresso", 10);

  if (periodo && !/^\d{2,4}\.[12]$/.test(periodo)) {
    throw new ErroOperacao(400, "Informe o período no formato 24.1 ou 24.2.");
  }

  return {
    nome_completo: validarTexto(nome_completo, "Nome completo", 150, true),

    apelido: validarTexto(apelido, "Apelido", 50, true),

    curso: validarTexto(curso, "Curso", 100, true),

    ano_ingresso,

    foto_url: validarFoto(foto_url),

    periodo_ingresso: periodo,

    instituicao: validarTexto(instituicao, "Instituição", 100),

    cidade_origem: validarTexto(cidade_origem, "Cidade de origem", 100),
  };
}

// =====================================================
// EXECUTAR UMA TRANSAÇÃO
// =====================================================

async function executarTransacao<T>(
  operacao: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resultado = await operacao(client);

    await client.query("COMMIT");

    return resultado;
  } catch (erro) {
    await client.query("ROLLBACK").catch(console.error);

    throw erro;
  } finally {
    client.release();
  }
}

// =====================================================
// BLOQUEAR E CONSULTAR UM MORADOR
// =====================================================

async function buscarMoradorBloqueado(client: PoolClient, idMorador: number) {
  const resultado = await client.query(
    `

        SELECT *,
               EXTRACT(YEAR FROM data_aceitacao)
                   AS ano_aceitacao

        FROM MORADOR

        WHERE id_morador = $1

        FOR UPDATE

    `,
    [idMorador],
  );

  if (resultado.rows.length === 0) {
    throw new ErroOperacao(404, "Morador não encontrado.");
  }

  return resultado.rows[0];
}

// =====================================================
// VERIFICAR DISPONIBILIDADE DE UM QUARTO
// =====================================================

async function verificarVaga(client: PoolClient, idQuarto: number) {
  // Bloqueia o quarto durante a transação

  const quarto = await client.query(
    `

        SELECT capacidade_maxima

        FROM QUARTO

        WHERE id_quarto = $1

        FOR UPDATE

    `,
    [idQuarto],
  );

  if (quarto.rows.length === 0) {
    throw new ErroOperacao(404, "Quarto não encontrado.");
  }

  // Consulta a ocupação atual

  const resultado = await client.query(
    `

        SELECT COUNT(*) AS ocupantes

        FROM MORADOR

        WHERE id_quarto = $1

        AND status_hierarquia <> 'Ex-morador'

    `,
    [idQuarto],
  );

  const capacidade = Number(quarto.rows[0].capacidade_maxima);

  const ocupantes = Number(resultado.rows[0].ocupantes);

  if (ocupantes >= capacidade) {
    throw new ErroOperacao(
      409,
      "O quarto selecionado não possui vagas disponíveis.",
    );
  }
}

// =====================================================
// 1. CONSULTAR TODOS OS INTEGRANTES
// =====================================================

router.get("/gestao/moradores", async (req, res) => {
  try {
    const resultado = await pool.query(`

            SELECT M.id_morador,
                   M.nome_completo,
                   M.apelido,
                   M.curso,
                   M.ano_ingresso,
                   M.ano_saida,

                   TO_CHAR(
                       M.data_aceitacao,
                       'YYYY-MM-DD'
                   ) AS data_aceitacao,

                   M.foto_url,
                   M.status_hierarquia,
                   M.periodo_ingresso,
                   M.instituicao,
                   M.cidade_origem,
                   M.id_quarto,

                   Q.nome_identificador AS nome_quarto

            FROM MORADOR M

            LEFT JOIN QUARTO Q

            ON M.id_quarto = Q.id_quarto

            ORDER BY

                CASE M.status_hierarquia

                    WHEN 'Decano' THEN 1

                    WHEN 'Morador' THEN 2

                    WHEN 'Semi Bixo' THEN 3

                    WHEN 'Calouro' THEN 4

                    WHEN 'Ex-morador' THEN 5

                END,

                M.data_aceitacao ASC NULLS LAST,

                M.id_morador

        `);

    res.json(resultado.rows);
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 2. CONSULTAR UM INTEGRANTE ESPECÍFICO
// =====================================================

router.get("/gestao/moradores/:id", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const resultado = await pool.query(
      `

            SELECT M.id_morador,
                   M.nome_completo,
                   M.apelido,
                   M.curso,
                   M.ano_ingresso,
                   M.ano_saida,

                   TO_CHAR(
                       M.data_aceitacao,
                       'YYYY-MM-DD'
                   ) AS data_aceitacao,

                   M.foto_url,
                   M.status_hierarquia,
                   M.periodo_ingresso,
                   M.instituicao,
                   M.cidade_origem,
                   M.id_quarto,

                   Q.nome_identificador AS nome_quarto

            FROM MORADOR M

            LEFT JOIN QUARTO Q

            ON M.id_quarto = Q.id_quarto

            WHERE M.id_morador = $1

        `,
      [id],
    );

    if (resultado.rows.length === 0) {
      throw new ErroOperacao(404, "Morador não encontrado.");
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 3. CADASTRAR UM NOVO CALOURO
// =====================================================

router.post("/gestao/moradores", async (req, res) => {
  try {
    const dados = validarMorador(req.body);

    if (typeof req.body?.id_quarto !== "number") {
      throw new ErroOperacao(400, "Selecione um quarto.");
    }

    const idQuarto = validarId(req.body.id_quarto);

    const idMorador = await executarTransacao(async (client) => {
      await verificarVaga(client, idQuarto);

      // Consulta 3.3 do queries.sql

      const resultado = await client.query(
        `

                    INSERT INTO MORADOR

                    (
                        nome_completo,
                        apelido,
                        curso,
                        ano_ingresso,
                        ano_saida,
                        data_aceitacao,
                        foto_url,
                        status_hierarquia,
                        periodo_ingresso,
                        instituicao,
                        cidade_origem,
                        id_quarto
                    )

                    VALUES (

                        $1,
                        $2,
                        $3,
                        $4,
                        NULL,
                        NULL,
                        $5,
                        'Calouro',
                        $6,
                        $7,
                        $8,
                        $9

                    )

                    RETURNING id_morador

                `,
        [
          dados.nome_completo,
          dados.apelido,
          dados.curso,
          dados.ano_ingresso,
          dados.foto_url,
          dados.periodo_ingresso,
          dados.instituicao,
          dados.cidade_origem,
          idQuarto,
        ],
      );

      return resultado.rows[0].id_morador;
    });

    res.status(201).json({
      mensagem: "Calouro cadastrado com sucesso!",

      id_morador: idMorador,
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 4. EDITAR DADOS PESSOAIS
// =====================================================

router.put("/gestao/moradores/:id", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const dados = validarMorador(req.body);

    await executarTransacao(async (client) => {
      const morador = await buscarMoradorBloqueado(client, id);

      // Preserva a coerência do ano de ingresso

      if (morador.ano_saida != null && dados.ano_ingresso > morador.ano_saida) {
        throw new ErroOperacao(
          409,
          "O ingresso não pode ser posterior ao ano de saída.",
        );
      }

      if (
        morador.ano_aceitacao != null &&
        dados.ano_ingresso > Number(morador.ano_aceitacao)
      ) {
        throw new ErroOperacao(
          409,
          "O ingresso não pode ser posterior à aceitação.",
        );
      }

      // Consulta 3.4 do queries.sql

      await client.query(
        `

                UPDATE MORADOR

                SET nome_completo = $1,

                    apelido = $2,

                    curso = $3,

                    ano_ingresso = $4,

                    foto_url = $5,

                    periodo_ingresso = $6,

                    instituicao = $7,

                    cidade_origem = $8

                WHERE id_morador = $9

            `,
        [
          dados.nome_completo,
          dados.apelido,
          dados.curso,
          dados.ano_ingresso,
          dados.foto_url,
          dados.periodo_ingresso,
          dados.instituicao,
          dados.cidade_origem,
          id,
        ],
      );
    });

    res.json({
      mensagem: "Dados do morador atualizados com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 5. ALTERAR FOTOGRAFIA
// =====================================================

router.patch("/gestao/moradores/:id/foto", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    if (req.body?.foto_url === undefined) {
      throw new ErroOperacao(400, "Informe o caminho da fotografia.");
    }

    const foto = validarFoto(req.body.foto_url);

    const resultado = await pool.query(
      `

            UPDATE MORADOR

            SET foto_url = $1

            WHERE id_morador = $2

            RETURNING id_morador

        `,
      [foto, id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(404, "Morador não encontrado.");
    }

    res.json({
      mensagem: "Fotografia atualizada com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 6. ALTERAR DATA DE ACEITAÇÃO
// =====================================================

router.patch("/gestao/moradores/:id/aceitacao", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const data = req.body?.data_aceitacao;

    // A data representa apenas mês e ano

    if (typeof data !== "string" || !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(data)) {
      throw new ErroOperacao(400, "Informe uma data de aceitação válida.");
    }

    const ano = Number(data.substring(0, 4));

    const hoje = new Date();

    const mesAtual =
      `${hoje.getFullYear()}-` +
      String(hoje.getMonth() + 1).padStart(2, "0") +
      "-01";

    if (data > mesAtual || ano < 1900) {
      throw new ErroOperacao(400, "A data de aceitação é inválida ou futura.");
    }

    await executarTransacao(async (client) => {
      const morador = await buscarMoradorBloqueado(client, id);

      if (morador.status_hierarquia === "Calouro") {
        throw new ErroOperacao(
          409,
          "Calouros ainda não possuem data de aceitação.",
        );
      }

      if (
        ano < morador.ano_ingresso ||
        (morador.ano_saida != null && ano > morador.ano_saida)
      ) {
        throw new ErroOperacao(
          409,
          "A aceitação deve respeitar os anos de ingresso e saída.",
        );
      }

      // Consulta 3.6 do queries.sql

      await client.query(
        `

                UPDATE MORADOR

                SET data_aceitacao = $1

                WHERE id_morador = $2

                AND status_hierarquia <> 'Calouro'

            `,
        [data, id],
      );
    });

    res.json({
      mensagem: "Data de aceitação atualizada com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 7. TRANSFERIR MORADOR PARA OUTRO QUARTO
// =====================================================

router.patch("/gestao/moradores/:id/quarto", async (req, res) => {
  try {
    const idMorador = validarId(Number(req.params.id));

    if (typeof req.body?.id_quarto !== "number") {
      throw new ErroOperacao(400, "Selecione um quarto de destino.");
    }

    const idQuarto = validarId(req.body.id_quarto);

    await executarTransacao(async (client) => {
      const morador = await buscarMoradorBloqueado(client, idMorador);

      if (morador.status_hierarquia === "Ex-morador") {
        throw new ErroOperacao(409, "Ex-moradores não podem ocupar quartos.");
      }

      if (morador.id_quarto === idQuarto) {
        throw new ErroOperacao(409, "O morador já ocupa o quarto selecionado.");
      }

      // Verifica a disponibilidade do destino

      await verificarVaga(client, idQuarto);

      // Consulta 3.7 do queries.sql

      await client.query(
        `

                UPDATE MORADOR

                SET id_quarto = $1

                WHERE id_morador = $2

                AND status_hierarquia <> 'Ex-morador'

            `,
        [idQuarto, idMorador],
      );
    });

    res.json({
      mensagem: "Morador transferido com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 8. EXCLUIR DEFINITIVAMENTE UM MORADOR
// Operação exclusiva do ADMIN
// =====================================================

router.delete("/gestao/moradores/:id", exigirAdmin, async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    await executarTransacao(async (client) => {
      // 1. Verificar e bloquear o morador

      await buscarMoradorBloqueado(client, id);

      // 2. Desativar e desvincular a conta

      await client.query(
        `

                    UPDATE CONTA_ACESSO

                    SET tipo_conta = 'VISITANTE',

                        conta_aprovada = FALSE,

                        id_morador = NULL,

                        id_aprovador = NULL

                    WHERE id_morador = $1

                `,
        [id],
      );

      // 3. Desvincular aprovações de contas

      await client.query(
        `

                    UPDATE CONTA_ACESSO

                    SET id_aprovador = NULL

                    WHERE id_aprovador = $1

                `,
        [id],
      );

      // 4. Excluir participações em eventos

      await client.query(
        `

                    DELETE FROM PARTICIPACAO_EVENTO

                    WHERE id_morador = $1

                `,
        [id],
      );

      // 5. Desvincular moderação de eventos

      await client.query(
        `

                    UPDATE EVENTO

                    SET id_morador_moderador = NULL

                    WHERE id_morador_moderador = $1

                `,
        [id],
      );

      // 6. Desvincular moderação de depoimentos

      await client.query(
        `

                    UPDATE DEPOIMENTO

                    SET id_morador_moderador = NULL

                    WHERE id_morador_moderador = $1

                `,
        [id],
      );

      // 7. Excluir definitivamente o morador

      await client.query(
        `

                    DELETE FROM MORADOR

                    WHERE id_morador = $1

                `,
        [id],
      );
    });

    res.json({
      mensagem: "Morador excluído definitivamente com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 9. PROMOVER OU REGREDIR UM MORADOR
// =====================================================

router.patch("/gestao/moradores/:id/hierarquia", async (req, res) => {

    try {

        const id = validarId(Number(req.params.id));

        const {
            direcao,
            hierarquia_atual,
            data_aceitacao,
            ano_saida,
            id_quarto
        } = req.body ?? {};


        // Validar a direção da mudança

        if (
            direcao !== "promover" &&
            direcao !== "regredir"
        ) {

            throw new ErroOperacao(
                400,
                "Direção de alteração inválida."
            );

        }


        const novaHierarquia = await executarTransacao(
            async (client) => {

                // Verifica e bloqueia o morador

                const morador = await buscarMoradorBloqueado(
                    client,
                    id
                );


                const atual = morador.status_hierarquia;


                // Evita alterações baseadas em dados desatualizados

                if (atual !== hierarquia_atual) {

                    throw new ErroOperacao(
                        409,
                        "A hierarquia foi alterada. Atualize os dados."
                    );

                }


                const indiceAtual = hierarquias.indexOf(atual);


                if (indiceAtual === -1) {

                    throw new ErroOperacao(
                        409,
                        "Hierarquia atual inválida."
                    );

                }


                // Determina a próxima hierarquia

                const novoIndice = direcao === "promover"

                    ? indiceAtual + 1

                    : indiceAtual - 1;


                if (
                    novoIndice < 0 ||
                    novoIndice >= hierarquias.length
                ) {

                    throw new ErroOperacao(
                        409,
                        "Essa alteração hierárquica não é permitida."
                    );

                }


                const destino = hierarquias[novoIndice];

                const hoje = new Date();

                const anoAtual = hoje.getFullYear();


// =====================================================
// CALOURO PARA SEMI BIXO
// =====================================================

                if (
                    atual === "Calouro" &&
                    destino === "Semi Bixo"
                ) {

                    // Valida mês e ano de aceitação

                    if (
                        typeof data_aceitacao !== "string" ||
                        !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(data_aceitacao)
                    ) {

                        throw new ErroOperacao(
                            400,
                            "Informe o mês e o ano da aceitação."
                        );

                    }


                    const anoAceitacao = Number(
                        data_aceitacao.substring(0, 4)
                    );


                    const mesAtual =
                        `${anoAtual}-` +
                        String(hoje.getMonth() + 1).padStart(2, "0") +
                        "-01";


                    if (
                        anoAceitacao < morador.ano_ingresso ||
                        data_aceitacao > mesAtual
                    ) {

                        throw new ErroOperacao(
                            409,
                            "A data de aceitação deve respeitar o ingresso e não pode ser futura."
                        );

                    }


                    // Consulta 3.8 do queries.sql

                    await client.query(`

                        UPDATE MORADOR

                        SET status_hierarquia = 'Semi Bixo',

                            data_aceitacao = $1

                        WHERE id_morador = $2

                        AND status_hierarquia = 'Calouro'

                    `, [data_aceitacao, id]);

                }


// =====================================================
// DECANO PARA EX-MORADOR
// =====================================================

                else if (
                    atual === "Decano" &&
                    destino === "Ex-morador"
                ) {

                    // Valida o ano de saída

                    if (
                        typeof ano_saida !== "number" ||
                        !Number.isInteger(ano_saida) ||
                        ano_saida < morador.ano_ingresso ||
                        ano_saida > anoAtual ||
                        (
                            morador.ano_aceitacao != null &&
                            ano_saida < Number(morador.ano_aceitacao)
                        )
                    ) {

                        throw new ErroOperacao(
                            400,
                            "Informe um ano de saída válido."
                        );

                    }


                    // Consulta 3.11 do queries.sql

                    await client.query(`

                        UPDATE MORADOR

                        SET status_hierarquia = 'Ex-morador',

                            ano_saida = $1,

                            id_quarto = NULL

                        WHERE id_morador = $2

                        AND status_hierarquia = 'Decano'

                    `, [ano_saida, id]);


                    // Retira o acesso administrativo
                    // Preserva a aprovação anterior da conta

                    await client.query(`

                        UPDATE CONTA_ACESSO

                        SET tipo_conta = 'VISITANTE',

                            id_morador = NULL,

                            id_aprovador = NULL

                        WHERE id_morador = $1

                        AND tipo_conta = 'MORADOR'

                    `, [id]);

                }


// =====================================================
// EX-MORADOR PARA DECANO
// =====================================================

                else if (
                    atual === "Ex-morador" &&
                    destino === "Decano"
                ) {

                    if (typeof id_quarto !== "number") {

                        throw new ErroOperacao(
                            400,
                            "Selecione um quarto disponível."
                        );

                    }


                    const idQuarto = validarId(id_quarto);


                    // Bloqueia o quarto e verifica a ocupação

                    await verificarVaga(client, idQuarto);


                    // Consulta 3.12 do queries.sql

                    await client.query(`

                        UPDATE MORADOR

                        SET status_hierarquia = 'Decano',

                            ano_saida = NULL,

                            id_quarto = $1

                        WHERE id_morador = $2

                        AND status_hierarquia = 'Ex-morador'

                    `, [idQuarto, id]);

                }


// =====================================================
// SEMI BIXO PARA CALOURO
// =====================================================

                else if (
                    atual === "Semi Bixo" &&
                    destino === "Calouro"
                ) {

                    // Consulta 3.15 do queries.sql

                    await client.query(`

                        UPDATE MORADOR

                        SET status_hierarquia = 'Calouro',

                            data_aceitacao = NULL

                        WHERE id_morador = $1

                        AND status_hierarquia = 'Semi Bixo'

                    `, [id]);

                }


// =====================================================
// DEMAIS PROMOÇÕES E REGRESSÕES
// =====================================================

                else {

                    await client.query(`

                        UPDATE MORADOR

                        SET status_hierarquia = $1

                        WHERE id_morador = $2

                        AND status_hierarquia = $3

                    `, [destino, id, atual]);

                }


                return destino;

            }
        );


        res.json({

            mensagem:
                `Hierarquia alterada para ${novaHierarquia} com sucesso!`,

            status_hierarquia: novaHierarquia

        });


    } catch (erro) {

        responderErro(res, erro);

    }

});


export default router;
