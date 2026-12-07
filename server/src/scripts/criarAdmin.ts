
import bcrypt from "bcryptjs";

import { randomBytes } from "node:crypto";

import pool from "../database.js";

// =====================================================
// CRIAR CONTA INSTITUCIONAL DA REPÚBLICA
// =====================================================

async function criarAdmin() {

    try {

        const email = process.env.ADMIN_EMAIL
            ?.trim()
            .toLowerCase();

        // Validar o e-mail informado

        if (
            !email ||
            email.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            throw new Error(
                "Informe um e-mail válido."
            );

        }

        // Verificar se já existe uma conta ADMIN

        const adminExistente = await pool.query(`

            SELECT id_conta
            FROM CONTA_ACESSO
            WHERE tipo_conta = 'ADMIN'

        `);

        if (adminExistente.rows.length > 0) {

            console.log("Já existe uma conta ADMIN.");

            return;

        }

        // Verificar se o e-mail já está cadastrado

        const emailExistente = await pool.query(`

            SELECT id_conta
            FROM CONTA_ACESSO
            WHERE email = $1

        `, [email]);

        if (emailExistente.rows.length > 0) {

            console.log("O e-mail informado já está cadastrado.");

            return;

        }

        // Gerar senha segura

        const senha = randomBytes(24).toString("hex");

        const senhaHash = await bcrypt.hash(senha, 12);

        // Cadastrar a conta institucional

        await pool.query(`

            INSERT INTO CONTA_ACESSO

            (
                nome_exibicao,
                email,
                senha_hash,
                tipo_conta,
                conta_aprovada,
                id_morador,
                id_aprovador
            )

            VALUES (

                $1,
                $2,
                $3,
                'ADMIN',
                TRUE,
                NULL,
                NULL

            )

        `, [

            "Administração DuBodi",
            email,
            senhaHash

        ]);

        console.log("------------------------------");

        console.log("Conta ADMIN criada com sucesso!");

        console.log("E-mail:", email);

        console.log("Senha:", senha);

        console.log("------------------------------");

    } catch (erro) {

        console.error("Erro ao criar conta ADMIN:", erro);

        process.exitCode = 1;

    } finally {

        await pool.end();

    }

}

criarAdmin();