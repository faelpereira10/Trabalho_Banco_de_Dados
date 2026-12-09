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

  if (typeof erro === "object" && erro !== null && "code" in erro) {
    if (erro.code === "23505") {
      res.status(409).json({
        mensagem: "Este participante já está vinculado ao evento.",
      });

      return;
    }

    if (erro.code === "23503") {
      res.status(409).json({
        mensagem: "O evento ou integrante não está mais disponível.",
      });

      return;
    }
  }

  console.error("Erro na gestão de eventos:", erro);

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

function validarTexto(valor: unknown, campo: string, limite: number) {
  if (
    typeof valor !== "string" ||
    !valor.trim() ||
    valor.trim().length > limite
  ) {
    throw new ErroOperacao(
      400,
      `${campo} deve possuir entre 1 e ${limite} caracteres.`,
    );
  }

  return valor.trim();
}

function validarEvento(dados: any) {
  const { titulo, ano, descricao, tipo } = dados ?? {};

  if (
    typeof ano !== "number" ||
    !Number.isInteger(ano) ||
    ano < 1900 ||
    ano > new Date().getFullYear()
  ) {
    throw new ErroOperacao(400, "Informe um ano válido.");
  }

  return {
    titulo: validarTexto(titulo, "Título", 150),

    ano,

    descricao: validarTexto(descricao, "Descrição", 1000),

    tipo: validarTexto(tipo, "Tipo", 100),
  };
}

// =====================================================
// 1. CADASTRAR OU SUGERIR EVENTO
// =====================================================

router.post("/eventos", exigirAutenticacao, limitarEnvios, async (req, res) => {
  try {
    const dados = validarEvento(req.body);

    const idConta = req.session.id_conta;

    // O banco determina se o evento será aprovado.
    // O cliente não controla esse atributo.

    const resultado = await pool.query(
      `

                INSERT INTO EVENTO

                (
                    titulo,
                    ano,
                    descricao,
                    tipo,
                    aprovado,
                    id_conta_criador,
                    id_morador_moderador
                )

                SELECT

                    $1,
                    $2,
                    $3,
                    $4,

                    C.tipo_conta IN ('MORADOR', 'ADMIN'),

                    C.id_conta,
                    NULL

                FROM CONTA_ACESSO C

                LEFT JOIN MORADOR M
                    ON C.id_morador = M.id_morador

                WHERE C.id_conta = $5

                AND C.conta_aprovada = TRUE

                AND (

                    C.tipo_conta IN ('VISITANTE', 'ADMIN')

                    OR (

                        C.tipo_conta = 'MORADOR'

                        AND M.status_hierarquia <> 'Ex-morador'

                    )

                )

                RETURNING id_evento, aprovado

            `,
      [dados.titulo, dados.ano, dados.descricao, dados.tipo, idConta],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(403, "Conta não autorizada.");
    }

    const evento = resultado.rows[0];

    res.status(201).json({
      mensagem: evento.aprovado
        ? "Evento publicado com sucesso!"
        : "Sugestão enviada! Aguarde a aprovação.",

      id_evento: evento.id_evento,

      aprovado: evento.aprovado,
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// PROTEÇÃO DAS ROTAS ADMINISTRATIVAS
// =====================================================

router.use("/gestao/eventos", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

router.use("/gestao/eventos", exigirAdministrador);

// =====================================================
// 2. CONSULTAR TODOS OS EVENTOS
// =====================================================

router.get("/gestao/eventos", async (req, res) => {
  try {
    const resultado = await pool.query(`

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

            ORDER BY E.ano ASC, E.id_evento ASC

        `);

    res.json(resultado.rows);
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 3. EDITAR EVENTO
// =====================================================

router.put("/gestao/eventos/:id", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const dados = validarEvento(req.body);

    const resultado = await pool.query(
      `

            UPDATE EVENTO

            SET titulo = $1,
                ano = $2,
                descricao = $3,
                tipo = $4

            WHERE id_evento = $5

            RETURNING id_evento

        `,
      [dados.titulo, dados.ano, dados.descricao, dados.tipo, id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(404, "Evento não encontrado.");
    }

    res.json({
      mensagem: "Evento atualizado com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 4. APROVAR EVENTO
// =====================================================

router.patch("/gestao/eventos/:id/aprovar", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const moderador = res.locals.id_morador ?? null;

    const resultado = await pool.query(
      `

                UPDATE EVENTO

                SET aprovado = TRUE,
                    id_morador_moderador = $1

                WHERE id_evento = $2

                AND aprovado = FALSE

                RETURNING id_evento

            `,
      [moderador, id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(409, "Evento inexistente ou já aprovado.");
    }

    res.json({
      mensagem: "Evento aprovado com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 5. RETIRAR EVENTO DA PÁGINA PÚBLICA
// =====================================================

router.patch("/gestao/eventos/:id/despublicar", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const resultado = await pool.query(
      `

                UPDATE EVENTO

                SET aprovado = FALSE,
                    id_morador_moderador = NULL

                WHERE id_evento = $1

                AND aprovado = TRUE

                RETURNING id_evento

            `,
      [id],
    );

    if (resultado.rowCount === 0) {
      throw new ErroOperacao(409, "Evento inexistente ou já despublicado.");
    }

    res.json({
      mensagem: "Evento retirado da linha do tempo.",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 6. EXCLUIR EVENTO DEFINITIVAMENTE
// =====================================================

router.delete("/gestao/eventos/:id", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Bloqueia o evento durante a exclusão

      const evento = await client.query(
        `

                SELECT id_evento
                FROM EVENTO
                WHERE id_evento = $1
                FOR UPDATE

            `,
        [id],
      );

      if (evento.rows.length === 0) {
        throw new ErroOperacao(404, "Evento não encontrado.");
      }

      // Remove os relacionamentos N:M

      await client.query(
        `

                DELETE FROM PARTICIPACAO_EVENTO

                WHERE id_evento = $1

            `,
        [id],
      );

      // Remove o evento

      await client.query(
        `

                DELETE FROM EVENTO

                WHERE id_evento = $1

            `,
        [id],
      );

      await client.query("COMMIT");

      res.json({
        mensagem: "Evento excluído com sucesso!",
      });
    } catch (erro) {
      await client.query("ROLLBACK").catch(console.error);

      throw erro;
    } finally {
      client.release();
    }
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 7. CONSULTAR INTEGRANTES E PARTICIPAÇÕES
// =====================================================

router.get("/gestao/eventos/:id/participantes", async (req, res) => {
  try {
    const id = validarId(Number(req.params.id));

    const evento = await pool.query(
      `

                SELECT id_evento

                FROM EVENTO

                WHERE id_evento = $1

            `,
      [id],
    );

    if (evento.rows.length === 0) {
      throw new ErroOperacao(404, "Evento não encontrado.");
    }

    const resultado = await pool.query(
      `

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

                ORDER BY participante DESC, M.apelido ASC

            `,
      [id],
    );

    res.json(resultado.rows);
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 8. ADICIONAR PARTICIPANTE
// =====================================================

router.post("/gestao/eventos/:id/participantes", async (req, res) => {
  try {
    const idEvento = validarId(Number(req.params.id));

    if (typeof req.body?.id_morador !== "number") {
      throw new ErroOperacao(400, "Selecione um integrante.");
    }

    const idMorador = validarId(req.body.id_morador);

    await pool.query(
      `

                INSERT INTO PARTICIPACAO_EVENTO

                (id_morador, id_evento)

                VALUES ($1, $2)

            `,
      [idMorador, idEvento],
    );

    res.status(201).json({
      mensagem: "Participante adicionado com sucesso!",
    });
  } catch (erro) {
    responderErro(res, erro);
  }
});

// =====================================================
// 9. REMOVER PARTICIPANTE
// =====================================================

router.delete(
  "/gestao/eventos/:id/participantes/:idMorador",
  async (req, res) => {
    try {
      const idEvento = validarId(Number(req.params.id));

      const idMorador = validarId(Number(req.params.idMorador));

      const resultado = await pool.query(
        `

                DELETE FROM PARTICIPACAO_EVENTO

                WHERE id_morador = $1

                AND id_evento = $2

                RETURNING id_morador

            `,
        [idMorador, idEvento],
      );

      if (resultado.rowCount === 0) {
        throw new ErroOperacao(404, "Participação não encontrada.");
      }

      res.json({
        mensagem: "Participante removido com sucesso!",
      });
    } catch (erro) {
      responderErro(res, erro);
    }
  },
);

export default router;
