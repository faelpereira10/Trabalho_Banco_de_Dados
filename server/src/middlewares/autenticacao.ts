
import type {
    Request,
    Response,
    NextFunction
} from "express";

import pool from "../database.js";


// =====================================================
// VERIFICAR SE O USUÁRIO ESTÁ AUTENTICADO
// =====================================================

export async function exigirAutenticacao(
    req: Request,
    res: Response,
    next: NextFunction
) {

    try {

        const idConta = req.session.id_conta;

        if (!idConta) {

            res.status(401).json({
                mensagem: "É necessário realizar login."
            });

            return;

        }


        // Confirma se a conta continua autorizada

        const resultado = await pool.query(`

            SELECT C.id_conta

            FROM CONTA_ACESSO C

            LEFT JOIN MORADOR M
            ON C.id_morador = M.id_morador

            WHERE C.id_conta = $1

            AND C.conta_aprovada = TRUE

            AND (

                C.tipo_conta = 'VISITANTE'

                OR (

                    C.tipo_conta = 'MORADOR'

                    AND M.status_hierarquia <> 'Ex-morador'

                )

            )

        `, [idConta]);


        if (resultado.rows.length === 0) {

            res.status(401).json({
                mensagem: "Conta inexistente ou não autorizada."
            });

            return;

        }


        // Permite continuar para a próxima função

        next();

    } catch (erro) {

        console.error("Erro na autenticação:", erro);

        res.status(500).json({
            mensagem: "Erro ao verificar autenticação."
        });

    }

}


// =====================================================
// VERIFICAR SE O USUÁRIO É UM ADMINISTRADOR
// =====================================================

export async function exigirAdministrador(
    req: Request,
    res: Response,
    next: NextFunction
) {

    try {

        const idConta = req.session.id_conta;


        if (!idConta) {

            res.status(401).json({
                mensagem: "É necessário realizar login."
            });

            return;

        }


        // Consulta 4.6 do queries.sql

        const resultado = await pool.query(`

            SELECT C.id_conta,
                   C.id_morador

            FROM CONTA_ACESSO C, MORADOR M

            WHERE C.id_morador = M.id_morador

            AND C.id_conta = $1

            AND C.tipo_conta = 'MORADOR'

            AND C.conta_aprovada = TRUE

            AND M.status_hierarquia <> 'Ex-morador'

        `, [idConta]);


        if (resultado.rows.length === 0) {

            res.status(403).json({
                mensagem: "Você não possui permissão administrativa."
            });

            return;

        }


        // Disponibiliza o morador responsável pela operação

        res.locals.id_morador =
            resultado.rows[0].id_morador;


        next();

    } catch (erro) {

        console.error("Erro ao verificar permissões:", erro);

        res.status(500).json({
            mensagem: "Erro ao verificar permissões."
        });

    }

}
