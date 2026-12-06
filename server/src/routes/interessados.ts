
import { Router } from "express";
import pool from "../database.js";

const router = Router();


// =====================================================
// CADASTRAR INTERESSADO EM MORAR NA REPÚBLICA
// =====================================================

router.post("/interessados", async (req, res) => {

    try {

        // Recebe os dados enviados pelo formulário

        const {
            nome_interessado,
            curso_pretendido,
            telefone_whatsapp,
            observacao,
            id_quarto_desejado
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
                mensagem: "Preencha todos os campos obrigatórios."
            });

            return;

        }


        // Remove espaços desnecessários

        const nome = nome_interessado.trim();

        const curso = curso_pretendido.trim();


        // Valida o formato do telefone

        if (!/^[\d\s()+-]+$/.test(telefone_whatsapp)) {

            res.status(400).json({
                mensagem: "Informe um telefone válido."
            });

            return;

        }


        // Remove caracteres de formatação do telefone

        const telefone = telefone_whatsapp.replace(/\D/g, "");


        // Aceita telefone brasileiro com ou sem código 55

        const telefoneValido =
            /^\d{10,11}$/.test(telefone) ||
            /^55\d{10,11}$/.test(telefone);

        if (!telefoneValido) {

            res.status(400).json({
                mensagem: "Informe um telefone válido com DDD."
            });

            return;

        }


        // Valida a observação

        if (
            observacao != null &&
            typeof observacao !== "string"
        ) {

            res.status(400).json({
                mensagem: "Observação inválida."
            });

            return;

        }

        const observacaoFinal =
            observacao?.trim() || null;


        // Verifica os limites definidos no banco

        if (
            nome.length > 150 ||
            curso.length > 100 ||
            (observacaoFinal && observacaoFinal.length > 500)
        ) {

            res.status(400).json({
                mensagem: "Um dos campos excedeu o tamanho permitido."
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
                    mensagem: "Quarto inválido."
                });

                return;

            }

            quarto = id_quarto_desejado;

        }


        // =============================================
        // INSERÇÃO NO BANCO DE DADOS
        // =============================================

        const resultado = await pool.query(`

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

        `, [
            nome,
            curso,
            telefone,
            observacaoFinal,
            quarto
        ]);


        // Caso o quarto não exista ou esteja ocupado

        if (resultado.rowCount === 0) {

            res.status(409).json({
                mensagem: "O quarto selecionado não está mais disponível."
            });

            return;

        }


        // Cadastro realizado com sucesso

        res.status(201).json({

            mensagem: "Interesse cadastrado com sucesso!",

            id_interessado: resultado.rows[0].id_interessado

        });

    } catch (erro) {

        console.error("Erro ao cadastrar interessado:", erro);

        res.status(500).json({
            mensagem: "Não foi possível cadastrar o interesse."
        });

    }

});


export default router;
