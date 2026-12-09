import { Router } from "express";
import pool from "../database.js";

import { exigirAdministrador } from "../middlewares/autenticacao.js";

const router = Router();

// =====================================================
// PROTEÇÃO ADMINISTRATIVA
// =====================================================

router.use("/gestao/contas", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.use("/gestao/contas", exigirAdministrador);

// =====================================================
// 1. CONSULTAR CONTAS DE MORADORES
// =====================================================

router.get("/gestao/contas", async (req, res) => {
  try {
    const resultado = await pool.query(`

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
                     C.data_criacao ASC

        `);

    res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao consultar contas:", erro);

    res.status(500).json({
      mensagem: "Não foi possível consultar as contas.",
    });
  }
});

// =====================================================
// 2. APROVAR UMA CONTA
// =====================================================

router.patch("/gestao/contas/:id/aprovar", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      res.status(400).json({
        mensagem: "Identificador inválido.",
      });

      return;
    }

    // Impede a aprovação da própria conta

    if (id === req.session.id_conta) {
      res.status(403).json({
        mensagem: "Você não pode aprovar sua própria conta.",
      });

      return;
    }

    // ADMIN não possui id_morador

    const idAprovador = res.locals.id_morador ?? null;

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Bloqueia o morador para evitar conflito
      // com operações de saída ou exclusão

      const vinculo = await client.query(
        `

                SELECT M.id_morador

                FROM MORADOR M

                INNER JOIN CONTA_ACESSO C
                    ON M.id_morador = C.id_morador

                WHERE C.id_conta = $1

                AND C.tipo_conta = 'MORADOR'

                AND C.conta_aprovada = FALSE

                AND M.status_hierarquia <> 'Ex-morador'

                FOR UPDATE OF M

            `,
        [id],
      );

      if (vinculo.rows.length === 0) {
        await client.query("ROLLBACK");

        res.status(409).json({
          mensagem: "Conta indisponível para aprovação.",
        });

        return;
      }

      const resultado = await client.query(
        `

                UPDATE CONTA_ACESSO

                SET conta_aprovada = TRUE,
                    id_aprovador = $1

                WHERE id_conta = $2

                AND tipo_conta = 'MORADOR'

                AND conta_aprovada = FALSE

                AND id_morador = $3

                RETURNING id_conta

            `,
        [idAprovador, id, vinculo.rows[0].id_morador],
      );

      if (resultado.rowCount === 0) {
        await client.query("ROLLBACK");

        res.status(409).json({
          mensagem: "A conta já foi alterada.",
        });

        return;
      }

      await client.query("COMMIT");

      res.json({
        mensagem: "Conta aprovada com sucesso!",
      });
    } catch (erro) {
      await client.query("ROLLBACK").catch(console.error);

      throw erro;
    } finally {
      client.release();
    }
  } catch (erro) {
    console.error("Erro ao aprovar conta:", erro);

    res.status(500).json({
      mensagem: "Não foi possível aprovar a conta.",
    });
  }
});

// =====================================================
// 3. RECUSAR OU REVOGAR ACESSO
// =====================================================

router.patch("/gestao/contas/:id/:acao", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const acao = req.params.acao;

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647 ||
      (acao !== "recusar" && acao !== "revogar")
    ) {
      res.status(400).json({
        mensagem: "Operação inválida.",
      });

      return;
    }

    // Impede alterações na própria conta

    if (id === req.session.id_conta) {
      res.status(403).json({
        mensagem: "Você não pode remover seu próprio acesso.",
      });

      return;
    }

    // Recusar: conta pendente
    // Revogar: conta aprovada

    const aprovada = acao === "revogar";

    const resultado = await pool.query(
      `

                UPDATE CONTA_ACESSO

                SET tipo_conta = 'VISITANTE',
                    conta_aprovada = TRUE,
                    id_morador = NULL,
                    id_aprovador = NULL

                WHERE id_conta = $1

                AND tipo_conta = 'MORADOR'

                AND conta_aprovada = $2

                RETURNING id_conta

            `,
      [id, aprovada],
    );

    if (resultado.rowCount === 0) {
      res.status(409).json({
        mensagem: "Conta indisponível para esta operação.",
      });

      return;
    }

    res.json({
      mensagem:
        acao === "recusar"
          ? "Solicitação recusada com sucesso!"
          : "Acesso administrativo revogado com sucesso!",
    });
  } catch (erro) {
    console.error("Erro ao alterar conta:", erro);

    res.status(500).json({
      mensagem: "Não foi possível alterar a conta.",
    });
  }
});

export default router;
