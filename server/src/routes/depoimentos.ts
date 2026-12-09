import { Router } from "express";
import type { Response } from "express";

import pool from "../database.js";

import {
  exigirAutenticacao,
  exigirAdministrador,
} from "../middlewares/autenticacao.js";

import { limitarEnvios } from "../middlewares/limitarRequisicoes.js";

const router = Router();

// =====================================================
// FUNÇÕES AUXILIARES
// =====================================================

class ErroOperacao extends Error {
  constructor(
    public status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

function responderErro(res: Response, erro: unknown) {
  if (erro instanceof ErroOperacao) {
    res.status(erro.status).json({
      mensagem: erro.message,
    });

    return;
  }

  console.error("Erro na gestão de depoimentos:", erro);

  res.status(500).json({
    mensagem: "Não foi possível concluir a operação.",
  });
}

function validarId(id: number) {
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    throw new ErroOperacao(400, "Identificador inválido.");
  }

  return id;
}

function validarDepoimento(dados: any) {
  const { vinculo, mensagem } = dados ?? {};

  if (
    typeof vinculo !== "string" ||
    !vinculo.trim() ||
    vinculo.trim().length > 50
  ) {
    throw new ErroOperacao(
      400,
      "Informe um vínculo válido com até 50 caracteres.",
    );
  }

  if (
    typeof mensagem !== "string" ||
    !mensagem.trim() ||
    mensagem.trim().length > 1000
  ) {
    throw new ErroOperacao(
      400,
      "A mensagem deve possuir entre 1 e 1000 caracteres.",
    );
  }

  return {
    vinculo: vinculo.trim(),

    mensagem: mensagem.trim(),
  };
}

// =====================================================
// 1. ENVIAR UM DEPOIMENTO
// =====================================================

router.post("/depoimentos", exigirAutenticacao, limitarEnvios, async (req, res) => {
  try {
    const dados = validarDepoimento(req.body);

    const idConta = req.session.id_conta;

    const resultado = await pool.query(
      `

                INSERT INTO DEPOIMENTO

                (
                    vinculo,
                    mensagem,
                    aprovado,
                    id_conta_autor,
                    id_morador_moderador
                )

                SELECT

                    $1,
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

                RETURNING id_depoimento

            `,
      [dados.vinculo, dados.mensagem, idConta],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(403, "Conta não autorizada.");
    }

    res.status(201).json({
      mensagem: "Depoimento enviado! Aguarde a aprovação.",

      id_depoimento: resultado.rows[0].id_depoimento,

      aprovado: false,
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 2. CONSULTAR OS PRÓPRIOS DEPOIMENTOS
// =====================================================

router.get("/depoimentos/meus", exigirAutenticacao, async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store");

    const resultado = await pool.query(
      `

                SELECT id_depoimento,
                       vinculo,
                       mensagem,
                       data_envio,
                       aprovado

                FROM DEPOIMENTO

                WHERE id_conta_autor = $1

                ORDER BY data_envio DESC,
                         id_depoimento DESC

            `,
      [req.session.id_conta],
    );

    res.json(resultado.rows);
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// PROTEÇÃO ADMINISTRATIVA
// =====================================================

router.use("/gestao/depoimentos", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

router.use("/gestao/depoimentos", exigirAdministrador);

// =====================================================
// 3. CONSULTAR TODOS OS DEPOIMENTOS
// =====================================================

router.get("/gestao/depoimentos", async (req, res) => {
  try {
    const resultado = await pool.query(`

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
                     D.id_depoimento DESC

        `);

    res.json(resultado.rows);
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 4. APROVAR DEPOIMENTO
// =====================================================

router.patch("/gestao/depoimentos/:id/aprovar", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const moderador = res.locals.id_morador ?? null;

    const resultado = await pool.query(
      `

                UPDATE DEPOIMENTO

                SET aprovado = TRUE,

                    id_morador_moderador = $1

                WHERE id_depoimento = $2

                AND aprovado = FALSE

                RETURNING id_depoimento

            `,
      [moderador, id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(409, "Depoimento inexistente ou já aprovado.");
    }

    res.json({
      mensagem: "Depoimento aprovado com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 5. DESPUBLICAR DEPOIMENTO
// =====================================================

router.patch("/gestao/depoimentos/:id/despublicar", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const resultado = await pool.query(
      `

                UPDATE DEPOIMENTO

                SET aprovado = FALSE,

                    id_morador_moderador = NULL

                WHERE id_depoimento = $1

                AND aprovado = TRUE

                RETURNING id_depoimento

            `,
      [id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(409, "Depoimento inexistente ou já despublicado.");
    }

    res.json({
      mensagem: "Depoimento retirado do livro de visitas.",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 6. EXCLUIR DEPOIMENTO
// =====================================================

router.delete("/gestao/depoimentos/:id", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const resultado = await pool.query(
      `

                DELETE FROM DEPOIMENTO

                WHERE id_depoimento = $1

                RETURNING id_depoimento

            `,
      [id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(404, "Depoimento não encontrado.");
    }

    res.json({
      mensagem: "Depoimento excluído com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

export default router;
