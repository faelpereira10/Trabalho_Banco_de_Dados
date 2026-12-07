import { Router } from "express";

import pool from "../database.js";

import { exigirAdministrador } from "../middlewares/autenticacao.js";

const router = Router();

// =====================================================
// PROTEÇÃO ADMINISTRATIVA
// =====================================================

router.use("/gestao/quartos", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.use("/gestao/quartos", exigirAdministrador);

// =====================================================
// VALIDAR IDENTIFICADOR DO QUARTO
// =====================================================

function idValido(id: number) {
  return Number.isInteger(id) && id > 0 && id <= 2147483647;
}

// =====================================================
// VALIDAR DADOS DO QUARTO
// =====================================================

function validarQuarto(dados: any) {
  const { nome_identificador, capacidade_maxima, descricao, comodidades } =
    dados ?? {};

  // Nome obrigatório

  if (
    typeof nome_identificador !== "string" ||
    !nome_identificador.trim() ||
    nome_identificador.trim().length > 100
  ) {
    throw new Error("Informe um nome válido com até 100 caracteres.");
  }

  // Capacidade obrigatória

  if (
    typeof capacidade_maxima !== "number" ||
    !Number.isInteger(capacidade_maxima) ||
    capacidade_maxima <= 0 ||
    capacidade_maxima > 2147483647
  ) {
    throw new Error("A capacidade deve ser um número inteiro maior que zero.");
  }

  // Descrição opcional

  if (
    descricao != null &&
    (typeof descricao !== "string" || descricao.trim().length > 500)
  ) {
    throw new Error("A descrição deve possuir até 500 caracteres.");
  }

  // Comodidades opcionais

  if (
    comodidades != null &&
    (typeof comodidades !== "string" || comodidades.trim().length > 500)
  ) {
    throw new Error("As comodidades devem possuir até 500 caracteres.");
  }

  return {
    nome: nome_identificador.trim(),

    capacidade: capacidade_maxima,

    descricao: descricao?.trim() || null,

    comodidades: comodidades?.trim() || null,
  };
}

// =====================================================
// 1. CONSULTAR TODOS OS QUARTOS
// =====================================================

router.get("/gestao/quartos", async (req, res) => {
  try {
    const resultado = await pool.query(`

            SELECT *
            FROM vw_vagas_quartos
            ORDER BY id_quarto

        `);

    res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao consultar quartos:", erro);

    res.status(500).json({
      mensagem: "Não foi possível consultar os quartos.",
    });
  }
});

// =====================================================
// 2. CONSULTAR MORADORES DE UM QUARTO
// =====================================================

router.get("/gestao/quartos/:id/moradores", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      res.status(400).json({
        mensagem: "Identificador do quarto inválido.",
      });

      return;
    }

    // Verifica se o quarto existe

    const quarto = await pool.query(
      `

            SELECT id_quarto
            FROM QUARTO
            WHERE id_quarto = $1

        `,
      [id],
    );

    if (quarto.rows.length === 0) {
      res.status(404).json({
        mensagem: "Quarto não encontrado.",
      });

      return;
    }

    // Consulta 2.4 do queries.sql

    const resultado = await pool.query(
      `

            SELECT id_morador,
                   nome_completo,
                   apelido,
                   status_hierarquia

            FROM MORADOR

            WHERE id_quarto = $1

            AND status_hierarquia <> 'Ex-morador'

            ORDER BY nome_completo

        `,
      [id],
    );

    res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao consultar ocupantes:", erro);

    res.status(500).json({
      mensagem: "Não foi possível consultar os ocupantes.",
    });
  }
});

// =====================================================
// 3. CADASTRAR UM NOVO QUARTO
// =====================================================

router.post("/gestao/quartos", async (req, res) => {
  let dados: ReturnType<typeof validarQuarto>;

  try {
    dados = validarQuarto(req.body);
  } catch (erro) {
    res.status(400).json({
      mensagem: erro instanceof Error ? erro.message : "Dados inválidos.",
    });

    return;
  }

  try {
    // Consulta 2.2 do queries.sql

    const resultado = await pool.query(
      `

            INSERT INTO QUARTO

            (
                nome_identificador,
                capacidade_maxima,
                descricao,
                comodidades
            )

            VALUES ($1, $2, $3, $4)

            RETURNING id_quarto

        `,
      [dados.nome, dados.capacidade, dados.descricao, dados.comodidades],
    );

    res.status(201).json({
      mensagem: "Quarto cadastrado com sucesso!",

      id_quarto: resultado.rows[0].id_quarto,
    });
  } catch (erro) {
    console.error("Erro ao cadastrar quarto:", erro);

    res.status(500).json({
      mensagem: "Não foi possível cadastrar o quarto.",
    });
  }
});

// =====================================================
// 4. EDITAR UM QUARTO
// =====================================================

router.put("/gestao/quartos/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    res.status(400).json({
      mensagem: "Identificador do quarto inválido.",
    });

    return;
  }

  let dados: ReturnType<typeof validarQuarto>;

  try {
    dados = validarQuarto(req.body);
  } catch (erro) {
    res.status(400).json({
      mensagem: erro instanceof Error ? erro.message : "Dados inválidos.",
    });

    return;
  }

  // Obtém uma conexão para executar a transação

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Bloqueia temporariamente o quarto durante a operação

    const quarto = await client.query(
      `

            SELECT id_quarto
            FROM QUARTO
            WHERE id_quarto = $1
            FOR UPDATE

        `,
      [id],
    );

    if (quarto.rows.length === 0) {
      await client.query("ROLLBACK");

      res.status(404).json({
        mensagem: "Quarto não encontrado.",
      });

      return;
    }

    // Consulta 2.5 do queries.sql

    const resultado = await client.query(
      `

            SELECT COUNT(*) AS ocupantes

            FROM MORADOR

            WHERE id_quarto = $1

            AND status_hierarquia <> 'Ex-morador'

        `,
      [id],
    );

    const ocupantes = Number(resultado.rows[0].ocupantes);

    // Impede reduzir a capacidade abaixo da ocupação

    if (dados.capacidade < ocupantes) {
      await client.query("ROLLBACK");

      res.status(409).json({
        mensagem:
          `O quarto possui ${ocupantes} ocupante(s). ` +
          "A capacidade não pode ser inferior a esse valor.",
      });

      return;
    }

    // Consulta 2.3 do queries.sql

    await client.query(
      `

            UPDATE QUARTO

            SET nome_identificador = $1,

                capacidade_maxima = $2,

                descricao = $3,

                comodidades = $4

            WHERE id_quarto = $5

        `,
      [dados.nome, dados.capacidade, dados.descricao, dados.comodidades, id],
    );

    await client.query("COMMIT");

    res.json({
      mensagem: "Quarto atualizado com sucesso!",
    });
  } catch (erro) {
    await client.query("ROLLBACK").catch(console.error);

    console.error("Erro ao atualizar quarto:", erro);

    res.status(500).json({
      mensagem: "Não foi possível atualizar o quarto.",
    });
  } finally {
    client.release();
  }
});

// =====================================================
// 5. EXCLUIR UM QUARTO
// =====================================================

router.delete("/gestao/quartos/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    res.status(400).json({
      mensagem: "Identificador do quarto inválido.",
    });

    return;
  }

  try {
    const resultado = await pool.query(
      `

            DELETE FROM QUARTO

            WHERE id_quarto = $1

            RETURNING id_quarto

        `,
      [id],
    );

    if (resultado.rowCount === 0) {
      res.status(404).json({
        mensagem: "Quarto não encontrado.",
      });

      return;
    }

    res.json({
      mensagem: "Quarto excluído com sucesso!",
    });
  } catch (erro) {
    // Código 23503: violação de chave estrangeira

    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "23503"
    ) {
      res.status(409).json({
        mensagem:
          "Não é possível excluir este quarto, " +
          "pois existem moradores ou interessados vinculados.",
      });

      return;
    }

    console.error("Erro ao excluir quarto:", erro);

    res.status(500).json({
      mensagem: "Não foi possível excluir o quarto.",
    });
  }
});

export default router;
