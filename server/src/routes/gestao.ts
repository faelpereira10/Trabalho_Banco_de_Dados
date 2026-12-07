import { Router } from "express";

import pool from "../database.js";

import { exigirAdministrador } from "../middlewares/autenticacao.js";

const router = Router();

// =====================================================
// PROTEÇÃO DAS ROTAS ADMINISTRATIVAS
// =====================================================

// Evita o armazenamento das respostas administrativas em cache

router.use("/gestao", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

// Todas as rotas iniciadas por /gestao exigem
// uma conta de morador aprovada e ativa

router.use("/gestao", exigirAdministrador);

// =====================================================
// CONSULTAR INDICADORES DO PAINEL ADMINISTRATIVO
// =====================================================

router.get("/gestao/dashboard", async (req, res) => {
  try {
    const resultado = await pool.query(`

            SELECT

                (
                    SELECT COUNT(*)
                    FROM MORADOR
                    WHERE status_hierarquia <> 'Ex-morador'
                ) AS total_moradores,


                (
                    SELECT COUNT(*)
                    FROM MORADOR
                    WHERE status_hierarquia = 'Ex-morador'
                ) AS total_ex_moradores,


                (
                    SELECT COUNT(*)
                    FROM QUARTO
                ) AS total_quartos,


                (
                    SELECT COALESCE(SUM(capacidade_maxima), 0)
                    FROM QUARTO
                ) AS capacidade_total,


                (
                    SELECT COALESCE(SUM(ocupantes), 0)
                    FROM vw_vagas_quartos
                ) AS vagas_ocupadas,


                (
                    SELECT COALESCE(SUM(vagas_disponiveis), 0)
                    FROM vw_vagas_quartos
                ) AS vagas_disponiveis,


                (
                    SELECT COUNT(*)

                    FROM CONTA_ACESSO C, MORADOR M

                    WHERE C.id_morador = M.id_morador

                    AND C.tipo_conta = 'MORADOR'

                    AND C.conta_aprovada = FALSE

                    AND M.status_hierarquia <> 'Ex-morador'

                ) AS contas_pendentes,


                (
                    SELECT COUNT(*)
                    FROM EVENTO
                    WHERE aprovado = TRUE
                ) AS eventos_aprovados,


                (
                    SELECT COUNT(*)
                    FROM EVENTO
                    WHERE aprovado = FALSE
                ) AS eventos_pendentes,


                (
                    SELECT COUNT(*)
                    FROM DEPOIMENTO
                    WHERE aprovado = TRUE
                ) AS depoimentos_aprovados,


                (
                    SELECT COUNT(*)
                    FROM DEPOIMENTO
                    WHERE aprovado = FALSE
                ) AS depoimentos_pendentes,


                (
                    SELECT COUNT(*)
                    FROM INTERESSADO_VISITA
                ) AS total_interessados

        `);

    res.json(resultado.rows[0]);
  } catch (erro) {
    console.error("Erro ao consultar dashboard:", erro);

    res.status(500).json({
      mensagem: "Não foi possível consultar os indicadores.",
    });
  }
});

export default router;
