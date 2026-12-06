
import bcrypt from "bcryptjs";

import { randomBytes } from "node:crypto";

import pool from "../database.js";


async function prepararContasTeste() {

    try {

        // Busca somente contas de teste com hash provisório

        const resultado = await pool.query(`

            SELECT id_conta,
                   email

            FROM CONTA_ACESSO

            WHERE senha_hash = 'HASH_PENDENTE'

            AND email LIKE '%@dubodi.example'

            ORDER BY id_conta

        `);


        for (const conta of resultado.rows) {

            // Gera uma senha temporária diferente para cada conta

            const senha = randomBytes(12).toString("hex");


            const hash = await bcrypt.hash(senha, 12);


            const atualizacao = await pool.query(`

                UPDATE CONTA_ACESSO

                SET senha_hash = $1

                WHERE id_conta = $2

                AND senha_hash = 'HASH_PENDENTE'

            `, [
                hash,
                conta.id_conta
            ]);


            if (atualizacao.rowCount === 1) {

                console.log("------------------------------");

                console.log("E-mail:", conta.email);

                console.log("Senha temporária:", senha);

            }

        }


        console.log("------------------------------");

        console.log("Preparação das contas finalizada.");


    } catch (erro) {

        console.error("Erro ao preparar contas:", erro);

        process.exitCode = 1;

    } finally {

        await pool.end();

    }

}


prepararContasTeste();
