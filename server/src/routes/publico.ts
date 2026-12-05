
import { Router } from "express";
import pool from "../database.js";

const router = Router();


// =====================================================
// 1. CONSULTAR MORADORES ATUAIS
// =====================================================

router.get("/moradores", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT id_morador,
                   nome_completo,
                   apelido,
                   curso,
                   ano_ingresso,
                   foto_url,
                   status_hierarquia,
                   periodo_ingresso,
                   instituicao,
                   cidade_origem
            FROM MORADOR
            WHERE status_hierarquia <> 'Ex-morador'
            ORDER BY
                CASE status_hierarquia
                    WHEN 'Decano' THEN 1
                    WHEN 'Morador' THEN 2
                    WHEN 'Semi Bixo' THEN 3
                    WHEN 'Calouro' THEN 4
                END,
                data_aceitacao ASC NULLS LAST
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar moradores:", erro);

        res.status(500).json({
            mensagem: "Erro ao consultar moradores."
        });
    }
});


// =====================================================
// 2. CONSULTAR EX-MORADORES
// =====================================================

router.get("/ex-moradores", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT id_morador,
                   nome_completo,
                   apelido,
                   curso,
                   ano_ingresso,
                   ano_saida,
                   foto_url,
                   status_hierarquia,
                   periodo_ingresso,
                   instituicao,
                   cidade_origem
            FROM MORADOR
            WHERE status_hierarquia = 'Ex-morador'
            ORDER BY data_aceitacao ASC NULLS LAST
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar ex-moradores:", erro);

        res.status(500).json({
            mensagem: "Erro ao consultar ex-moradores."
        });
    }
});


// =====================================================
// 3. CONSULTAR QUARTOS
// =====================================================

router.get("/quartos", async (req, res) => {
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
            mensagem: "Erro ao consultar quartos."
        });
    }
});


// =====================================================
// 4. CONSULTAR QUARTOS COM VAGAS
// =====================================================

router.get("/vagas", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT *
            FROM vw_vagas_quartos
            WHERE vagas_disponiveis > 0
            ORDER BY id_quarto
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar vagas:", erro);

        res.status(500).json({
            mensagem: "Erro ao consultar vagas."
        });
    }
});


// =====================================================
// 5. CONSULTAR EVENTOS APROVADOS
// =====================================================

router.get("/eventos", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT *
            FROM vw_eventos_aprovados
            ORDER BY ano ASC
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar eventos:", erro);

        res.status(500).json({
            mensagem: "Erro ao consultar eventos."
        });
    }
});


// =====================================================
// 6. CONSULTAR DEPOIMENTOS APROVADOS
// =====================================================

router.get("/depoimentos", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT *
            FROM vw_depoimentos_aprovados
            ORDER BY data_envio DESC
        `);

        res.json(resultado.rows);

    } catch (erro) {
        console.error("Erro ao consultar depoimentos:", erro);

        res.status(500).json({
            mensagem: "Erro ao consultar depoimentos."
        });
    }
});


// Disponibiliza as rotas para o servidor

export default router;
