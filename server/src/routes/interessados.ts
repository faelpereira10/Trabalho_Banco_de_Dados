import { Router } from "express";
import pool from "../database.js";
import { exigirAdministrador } from "../middlewares/autenticacao.js";
import { limitarEnvios } from "../middlewares/limitarRequisicoes.js";

const router = Router();

// =====================================================
// CADASTRAR INTERESSADO EM MORAR NA REPÚBLICA
// =====================================================

router.post("/interessados", limitarEnvios, async (req, res) => {
  try {
    // Recebe os dados enviados pelo formulário

    const {
      nome_interessado,
      curso_pretendido,
      telefone_whatsapp,
      observacao,
      id_quarto_desejado,
    } = req.body ?? {};

    // =============================================
    // VALIDAÇÃO DOS CAMPOS OBRIGATÓRIOS
    // =============================================

    if (
      typeof nome_interessado !== "string" ||
      typeof curso_pretendido !== "string" ||
      typeof telefone_whatsapp !== "string" ||
      !nome_interessado.trim() ||
      !curso_pretendido.trim() ||
      !telefone_whatsapp.trim()
    ) {
      res.status(400).json({
        mensagem: "Preencha todos os campos obrigatórios.",
      });

      return;
    }

    // Remove espaços desnecessários

    const nome = nome_interessado.trim();

    const curso = curso_pretendido.trim();

    // Valida o formato do telefone

    if (!/^[\d\s()+-]+$/.test(telefone_whatsapp)) {
      res.status(400).json({
        mensagem: "Informe um telefone válido.",
      });

      return;
    }

    // Remove caracteres de formatação do telefone

    const telefone = telefone_whatsapp.replace(/\D/g, "");

    // Aceita telefone brasileiro com ou sem código 55

    const telefoneValido =
      /^\d{10,11}$/.test(telefone) || /^55\d{10,11}$/.test(telefone);

    if (!telefoneValido) {
      res.status(400).json({
        mensagem: "Informe um telefone válido com DDD.",
      });

      return;
    }

    // Valida a observação

    if (observacao != null && typeof observacao !== "string") {
      res.status(400).json({
        mensagem: "Observação inválida.",
      });

      return;
    }

    const observacaoFinal = observacao?.trim() || null;

    // Verifica os limites definidos no banco

    if (
      nome.length > 150 ||
      curso.length > 100 ||
      (observacaoFinal && observacaoFinal.length > 500)
    ) {
      res.status(400).json({
        mensagem: "Um dos campos excedeu o tamanho permitido.",
      });

      return;
    }

    // =============================================
    // VALIDAÇÃO DO QUARTO DESEJADO
    // =============================================

    let quarto: number | null = null;

    if (id_quarto_desejado != null) {
      if (
        typeof id_quarto_desejado !== "number" ||
        !Number.isInteger(id_quarto_desejado) ||
        id_quarto_desejado <= 0 ||
        id_quarto_desejado > 2147483647
      ) {
        res.status(400).json({
          mensagem: "Quarto inválido.",
        });

        return;
      }

      quarto = id_quarto_desejado;
    }

    // =============================================
    // INSERÇÃO NO BANCO DE DADOS
    // =============================================

    const resultado = await pool.query(
      `

            INSERT INTO INTERESSADO_VISITA
            (
                nome_interessado,
                curso_pretendido,
                telefone_whatsapp,
                observacao,
                id_quarto_desejado
            )

            SELECT
                $1,
                $2,
                $3,
                $4,
                $5::INT

            WHERE $5::INT IS NULL

            OR EXISTS (

                SELECT 1
                FROM vw_vagas_quartos
                WHERE id_quarto = $5::INT
                AND vagas_disponiveis > 0

            )

            RETURNING id_interessado

        `,
      [nome, curso, telefone, observacaoFinal, quarto],
    );

    // Caso o quarto não exista ou esteja ocupado

    if (resultado.rowCount === 0) {
      res.status(409).json({
        mensagem: "O quarto selecionado não está mais disponível.",
      });

      return;
    }

    // Cadastro realizado com sucesso

    res.status(201).json({
      mensagem: "Interesse cadastrado com sucesso!",

      id_interessado: resultado.rows[0].id_interessado,
    });
  } catch (erro) {
    console.error("Erro ao cadastrar interessado:", erro);

    res.status(500).json({
      mensagem: "Não foi possível cadastrar o interesse.",
    });
  }
});

// =====================================================
// PROTEÇÃO DAS ROTAS ADMINISTRATIVAS
// =====================================================

router.use("/gestao/interessados", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

router.use("/gestao/interessados", exigirAdministrador);

// =====================================================
// VALIDAR IDENTIFICADOR
// =====================================================

function idValido(id: number) {
  return Number.isInteger(id) && id > 0 && id <= 2147483647;
}

// =====================================================
// 2. CONSULTAR TODOS OS INTERESSADOS
// =====================================================

router.get("/gestao/interessados", async (req, res) => {
  try {
    const resultado = await pool.query(`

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
                     I.id_interessado DESC

        `);

    res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao consultar interessados:", erro);

    res.status(500).json({
      mensagem: "Não foi possível consultar os interessados.",
    });
  }
});

// =====================================================
// 3. CONSULTAR UM INTERESSADO ESPECÍFICO
// =====================================================

router.get("/gestao/interessados/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      res.status(400).json({
        mensagem: "Identificador inválido.",
      });

      return;
    }

    const resultado = await pool.query(
      `

            SELECT I.*,

                   Q.nome_identificador AS quarto_desejado

            FROM INTERESSADO_VISITA I

            LEFT JOIN QUARTO Q

                ON I.id_quarto_desejado = Q.id_quarto

            WHERE I.id_interessado = $1

        `,
      [id],
    );

    if (resultado.rows.length === 0) {
      res.status(404).json({
        mensagem: "Interessado não encontrado.",
      });

      return;
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error("Erro ao consultar interessado:", erro);

    res.status(500).json({
      mensagem: "Não foi possível consultar o interessado.",
    });
  }
});

// =====================================================
// 4. EDITAR UM INTERESSADO
// =====================================================

router.put("/gestao/interessados/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      res.status(400).json({
        mensagem: "Identificador inválido.",
      });

      return;
    }

    const {
      nome_interessado,
      curso_pretendido,
      telefone_whatsapp,
      observacao,
      id_quarto_desejado,
    } = req.body ?? {};

    // =====================================================
    // VALIDAÇÃO DOS DADOS
    // =====================================================

    if (
      typeof nome_interessado !== "string" ||
      typeof curso_pretendido !== "string" ||
      typeof telefone_whatsapp !== "string" ||
      !nome_interessado.trim() ||
      !curso_pretendido.trim() ||
      !telefone_whatsapp.trim()
    ) {
      res.status(400).json({
        mensagem: "Preencha todos os campos obrigatórios.",
      });

      return;
    }

    const nome = nome_interessado.trim();

    const curso = curso_pretendido.trim();

    // Valida o telefone

    if (!/^[\d\s()+-]+$/.test(telefone_whatsapp)) {
      res.status(400).json({
        mensagem: "Informe um telefone válido.",
      });

      return;
    }

    const telefone = telefone_whatsapp.replace(/\D/g, "");

    const telefoneValido =
      /^\d{10,11}$/.test(telefone) || /^55\d{10,11}$/.test(telefone);

    if (!telefoneValido) {
      res.status(400).json({
        mensagem: "Informe um telefone válido com DDD.",
      });

      return;
    }

    // Valida a observação

    if (observacao != null && typeof observacao !== "string") {
      res.status(400).json({
        mensagem: "Observação inválida.",
      });

      return;
    }

    const observacaoFinal = observacao?.trim() || null;

    // Verifica os limites do banco

    if (
      nome.length > 150 ||
      curso.length > 100 ||
      (observacaoFinal && observacaoFinal.length > 500)
    ) {
      res.status(400).json({
        mensagem: "Um dos campos excedeu o tamanho permitido.",
      });

      return;
    }

    // =====================================================
    // VALIDAR QUARTO DESEJADO
    // =====================================================

    let quarto: number | null = null;

    if (id_quarto_desejado != null) {
      if (
        typeof id_quarto_desejado !== "number" ||
        !idValido(id_quarto_desejado)
      ) {
        res.status(400).json({
          mensagem: "Quarto inválido.",
        });

        return;
      }

      quarto = id_quarto_desejado;
    }

    // =====================================================
    // VERIFICAR SE O INTERESSADO EXISTE
    // =====================================================

    const interessado = await pool.query(
      `

            SELECT id_interessado

            FROM INTERESSADO_VISITA

            WHERE id_interessado = $1

        `,
      [id],
    );

    if (interessado.rows.length === 0) {
      res.status(404).json({
        mensagem: "Interessado não encontrado.",
      });

      return;
    }

    // =====================================================
    // ATUALIZAR REGISTRO
    // =====================================================

    const resultado = await pool.query(
      `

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

            RETURNING id_interessado

        `,
      [nome, curso, telefone, observacaoFinal, quarto, id],
    );

    if (resultado.rowCount === 0) {
      res.status(409).json({
        mensagem:
          "O quarto selecionado está indisponível " +
          "ou o registro foi alterado.",
      });

      return;
    }

    res.json({
      mensagem: "Interessado atualizado com sucesso!",
    });
  } catch (erro) {
    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "23503"
    ) {
      res.status(409).json({
        mensagem: "O quarto selecionado não está mais disponível.",
      });

      return;
    }

    console.error("Erro ao editar interessado:", erro);

    res.status(500).json({
      mensagem: "Não foi possível atualizar o interessado.",
    });
  }
});

// =====================================================
// 5. EXCLUIR UM INTERESSADO
// =====================================================

router.delete("/gestao/interessados/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      res.status(400).json({
        mensagem: "Identificador inválido.",
      });

      return;
    }

    const resultado = await pool.query(
      `

            DELETE FROM INTERESSADO_VISITA

            WHERE id_interessado = $1

            RETURNING id_interessado

        `,
      [id],
    );

    if (resultado.rowCount === 0) {
      res.status(404).json({
        mensagem: "Interessado não encontrado.",
      });

      return;
    }

    res.json({
      mensagem: "Interessado excluído com sucesso!",
    });
  } catch (erro) {
    console.error("Erro ao excluir interessado:", erro);

    res.status(500).json({
      mensagem: "Não foi possível excluir o interessado.",
    });
  }
});

export default router;
