import { Router } from "express";

import bcrypt from "bcryptjs";

import pool from "../database.js";

import {
  exigirAutenticacao,
  exigirAdministrador,
} from "../middlewares/autenticacao.js";

import {
    limitarLogin,
    limitarCadastro
} from "../middlewares/limitarRequisicoes.js";

const router = Router();

// =====================================================
// 1. CONSULTAR MORADORES SEM CONTA VINCULADA
// =====================================================

router.get("/auth/moradores-disponiveis", async (req, res) => {
  try {
    const resultado = await pool.query(`

            SELECT M.id_morador,
                   M.nome_completo,
                   M.apelido

            FROM MORADOR M

            WHERE M.status_hierarquia <> 'Ex-morador'

            AND M.id_morador NOT IN (

                SELECT C.id_morador

                FROM CONTA_ACESSO C

                WHERE C.id_morador IS NOT NULL

            )

            ORDER BY M.nome_completo

        `);

    res.json(resultado.rows);
  } catch (erro) {
    console.error("Erro ao consultar moradores:", erro);

    res.status(500).json({
      mensagem: "Erro ao consultar moradores disponíveis.",
    });
  }
});

// =====================================================
// 2. CADASTRAR UMA CONTA
// =====================================================

router.post("/auth/cadastro", limitarCadastro, async (req, res) => {
  try {
    const { nome_exibicao, email, senha, tipo_conta, id_morador } =
      req.body ?? {};

    // =============================================
    // VALIDAR OS CAMPOS OBRIGATÓRIOS
    // =============================================

    if (
      typeof nome_exibicao !== "string" ||
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !nome_exibicao.trim() ||
      !email.trim()
    ) {
      res.status(400).json({
        mensagem: "Preencha todos os campos obrigatórios.",
      });

      return;
    }

    const nome = nome_exibicao.trim();

    const emailNormalizado = email.trim().toLowerCase();

    // Validar tamanho dos campos

    if (nome.length > 150 || emailNormalizado.length > 150) {
      res.status(400).json({
        mensagem: "Nome ou e-mail excede o tamanho permitido.",
      });

      return;
    }

    // Validar formato do e-mail

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)) {
      res.status(400).json({
        mensagem: "Informe um e-mail válido.",
      });

      return;
    }

    // Validar tamanho da senha
    // bcrypt possui limite de 72 bytes

    if (senha.length < 8 || Buffer.byteLength(senha, "utf8") > 72) {
      res.status(400).json({
        mensagem:
          "A senha deve possuir no mínimo 8 caracteres e no máximo 72 bytes.",
      });

      return;
    }

    // Validar tipo de conta

    if (tipo_conta !== "VISITANTE" && tipo_conta !== "MORADOR") {
      res.status(400).json({
        mensagem: "Tipo de conta inválido.",
      });

      return;
    }

    // =============================================
    // VERIFICAR SE O E-MAIL JÁ ESTÁ CADASTRADO
    // =============================================

    const contaExistente = await pool.query(
      `

            SELECT id_conta

            FROM CONTA_ACESSO

            WHERE email = $1

        `,
      [emailNormalizado],
    );

    if (contaExistente.rows.length > 0) {
      res.status(409).json({
        mensagem: "Já existe uma conta com esse e-mail.",
      });

      return;
    }

    // =============================================
    // GERAR O HASH DA SENHA
    // =============================================

    const senhaHash = await bcrypt.hash(senha, 12);

    // =============================================
    // CADASTRO DE VISITANTE
    // =============================================

    if (tipo_conta === "VISITANTE") {
      if (id_morador != null) {
        res.status(400).json({
          mensagem: "Visitantes não devem possuir vínculo com um morador.",
        });

        return;
      }

      await pool.query(
        `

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
                    'VISITANTE',
                    TRUE,
                    NULL,
                    NULL

                )

            `,
        [nome, emailNormalizado, senhaHash],
      );

      res.status(201).json({
        mensagem: "Conta de visitante cadastrada com sucesso!",

        conta_aprovada: true,
      });

      return;
    }

    // =============================================
    // CADASTRO DE MORADOR
    // =============================================

    if (
      typeof id_morador !== "number" ||
      !Number.isInteger(id_morador) ||
      id_morador <= 0 ||
      id_morador > 2147483647
    ) {
      res.status(400).json({
        mensagem: "Selecione um morador válido.",
      });

      return;
    }

    // Verifica o vínculo e realiza a inserção

    const resultado = await pool.query(
      `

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

            SELECT

                $1,
                $2,
                $3,
                'MORADOR',
                FALSE,
                M.id_morador,
                NULL

            FROM MORADOR M

            WHERE M.id_morador = $4

            AND M.status_hierarquia <> 'Ex-morador'

            AND NOT EXISTS (

                SELECT 1

                FROM CONTA_ACESSO C

                WHERE C.id_morador = M.id_morador

            )

            RETURNING id_conta

        `,
      [nome, emailNormalizado, senhaHash, id_morador],
    );

    if (resultado.rowCount === 0) {
      res.status(409).json({
        mensagem: "Morador indisponível para vinculação.",
      });

      return;
    }

    res.status(201).json({
      mensagem:
        "Conta cadastrada! Aguarde a aprovação de um morador autorizado.",

      conta_aprovada: false,
    });
  } catch (erro) {
    // Código 23505: violação de UNIQUE no PostgreSQL

    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "23505"
    ) {
      res.status(409).json({
        mensagem: "E-mail ou morador já vinculado a outra conta.",
      });

      return;
    }

    console.error("Erro ao cadastrar conta:", erro);

    res.status(500).json({
      mensagem: "Não foi possível realizar o cadastro.",
    });
  }
});

// =====================================================
// 3. REALIZAR LOGIN
// =====================================================

router.post("/auth/login", limitarLogin, async (req, res) => {
  try {
    const { email, senha } = req.body ?? {};

    // Validar os dados recebidos

    if (
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !email.trim() ||
      !senha ||
      email.trim().length > 150 ||
      Buffer.byteLength(senha, "utf8") > 72
    ) {
      res.status(400).json({
        mensagem: "Informe um e-mail e uma senha válidos.",
      });

      return;
    }

    // =============================================
    // BUSCAR A CONTA NO BANCO
    // =============================================

    const resultado = await pool.query(
      `

            SELECT C.id_conta,
                   C.nome_exibicao,
                   C.email,
                   C.senha_hash,
                   C.tipo_conta,
                   C.conta_aprovada,
                   C.id_morador,
                   M.status_hierarquia

            FROM CONTA_ACESSO C

            LEFT JOIN MORADOR M

            ON C.id_morador = M.id_morador

            WHERE C.email = $1

        `,
      [email.trim().toLowerCase()],
    );

    if (resultado.rows.length === 0) {
      res.status(401).json({
        mensagem: "E-mail ou senha incorretos.",
      });

      return;
    }

    const conta = resultado.rows[0];

    // =============================================
    // VERIFICAR A SENHA
    // =============================================

    const senhaValida = await bcrypt.compare(senha, conta.senha_hash);

    if (!senhaValida) {
      res.status(401).json({
        mensagem: "E-mail ou senha incorretos.",
      });

      return;
    }

    // =============================================
    // VERIFICAR A APROVAÇÃO
    // =============================================

    if (!conta.conta_aprovada) {
      res.status(403).json({
        mensagem: "Sua conta ainda aguarda aprovação.",
      });

      return;
    }

    // Impede acesso por vínculos de moradores inativos

    if (
      conta.tipo_conta === "MORADOR" &&
      (!conta.id_morador ||
        !conta.status_hierarquia ||
        conta.status_hierarquia === "Ex-morador")
    ) {
      res.status(403).json({
        mensagem: "Esta conta não possui vínculo com um morador ativo.",
      });

      return;
    }

    // =============================================
    // CRIAR UMA NOVA SESSÃO
    // =============================================

    await new Promise<void>((resolve, reject) => {
      req.session.regenerate((erro) => {
        if (erro) {
          reject(erro);
        } else {
          resolve();
        }
      });
    });

    req.session.id_conta = conta.id_conta;

    // Salva a sessão antes de retornar a resposta

    await new Promise<void>((resolve, reject) => {
      req.session.save((erro) => {
        if (erro) {
          reject(erro);
        } else {
          resolve();
        }
      });
    });

    // Retorna somente informações permitidas

    res.json({
      mensagem: "Login realizado com sucesso!",

      usuario: {
        id_conta: conta.id_conta,

        nome_exibicao: conta.nome_exibicao,

        email: conta.email,

        tipo_conta: conta.tipo_conta,

        conta_aprovada: conta.conta_aprovada,

        id_morador: conta.id_morador,

        administrador:
          conta.tipo_conta === "MORADOR" || conta.tipo_conta === "ADMIN",

        admin: conta.tipo_conta === "ADMIN",
      },
    });
  } catch (erro) {
    console.error("Erro ao realizar login:", erro);

    res.status(500).json({
      mensagem: "Não foi possível realizar o login.",
    });
  }
});

// =====================================================
// 4. CONSULTAR O USUÁRIO AUTENTICADO
// =====================================================

router.get("/auth/me", exigirAutenticacao, async (req, res) => {
  try {
    const resultado = await pool.query(
      `

                SELECT C.id_conta,
                       C.nome_exibicao,
                       C.email,
                       C.tipo_conta,
                       C.conta_aprovada,
                       C.id_morador,
                       M.status_hierarquia

                FROM CONTA_ACESSO C

                LEFT JOIN MORADOR M

                ON C.id_morador = M.id_morador

                WHERE C.id_conta = $1

                AND C.conta_aprovada = TRUE

                AND (

                    C.tipo_conta = 'VISITANTE'

                    OR C.tipo_conta = 'ADMIN'

                    OR (

                        C.tipo_conta = 'MORADOR'

                        AND M.status_hierarquia <> 'Ex-morador'

                    )

                )

            `,
      [req.session.id_conta],
    );

    if (resultado.rows.length === 0) {
      res.status(401).json({
        mensagem: "Conta não autorizada.",
      });

      return;
    }

    const conta = resultado.rows[0];

    res.json({
      usuario: {
        id_conta: conta.id_conta,

        nome_exibicao: conta.nome_exibicao,

        email: conta.email,

        tipo_conta: conta.tipo_conta,

        conta_aprovada: conta.conta_aprovada,

        id_morador: conta.id_morador,

        administrador:
          conta.tipo_conta === "MORADOR" || conta.tipo_conta === "ADMIN",

        admin: conta.tipo_conta === "ADMIN",
      },
    });
  } catch (erro) {
    console.error("Erro ao consultar sessão:", erro);

    res.status(500).json({
      mensagem: "Erro ao consultar usuário.",
    });
  }
});

// =====================================================
// 5. REALIZAR LOGOUT
// =====================================================

router.post("/auth/logout", (req, res) => {
  req.session.destroy((erro) => {
    if (erro) {
      console.error("Erro ao encerrar sessão:", erro);

      res.status(500).json({
        mensagem: "Não foi possível encerrar a sessão.",
      });

      return;
    }

    // Remove o cookie do navegador

    res.clearCookie("dubodi.sid", {
      path: "/",
    });

    res.json({
      mensagem: "Logout realizado com sucesso!",
    });
  });
});

// =====================================================
// 6. VERIFICAR ACESSO ADMINISTRATIVO
// =====================================================

router.get("/auth/verificar-admin", exigirAdministrador, (req, res) => {
  res.json({
    mensagem: "Acesso administrativo autorizado.",

    administrador: true,
  });
});

// =====================================================
// 7. SOLICITAR VÍNCULO COM UM MORADOR
// =====================================================

router.patch("/auth/solicitar-acesso", exigirAutenticacao, async (req, res) => {
  try {
    const idConta = req.session.id_conta;

    const idMorador = req.body?.id_morador;

    if (
      typeof idMorador !== "number" ||
      !Number.isInteger(idMorador) ||
      idMorador <= 0 ||
      idMorador > 2147483647
    ) {
      res.status(400).json({
        mensagem: "Selecione um morador válido.",
      });

      return;
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Verifica e bloqueia o morador

      const morador = await client.query(
        `

                    SELECT id_morador

                    FROM MORADOR

                    WHERE id_morador = $1

                    AND status_hierarquia <> 'Ex-morador'

                    FOR UPDATE

                `,
        [idMorador],
      );

      if (morador.rows.length === 0) {
        await client.query("ROLLBACK");

        res.status(409).json({
          mensagem: "Morador indisponível.",
        });

        return;
      }

      // Verifica se já existe uma conta vinculada

      const vinculo = await client.query(
        `

                    SELECT id_conta

                    FROM CONTA_ACESSO

                    WHERE id_morador = $1

                `,
        [idMorador],
      );

      if (vinculo.rows.length > 0) {
        await client.query("ROLLBACK");

        res.status(409).json({
          mensagem: "O morador já possui uma conta vinculada.",
        });
        return;
      }

      // Converte visitante em morador pendente
      const resultado = await client.query(
        `

                    UPDATE CONTA_ACESSO
                    SET tipo_conta = 'MORADOR',
                        conta_aprovada = FALSE,
                        id_morador = $1,
                        id_aprovador = NULL
                    WHERE id_conta = $2
                    AND tipo_conta = 'VISITANTE'
                    AND conta_aprovada = TRUE
                    AND id_morador IS NULL
                    RETURNING id_conta
                `,
        [idMorador, idConta],
      );

      if (resultado.rowCount === 0) {
        await client.query("ROLLBACK");
        res.status(403).json({
          mensagem: "Esta conta não pode solicitar um vínculo.",
        });
        return;
      }

      await client.query("COMMIT");

      res.json({
        mensagem: "Solicitação enviada! Aguarde a aprovação.",
      });
    } catch (erro) {
      await client.query("ROLLBACK").catch(console.error);
      throw erro;
    } finally {
      client.release();
    }
  } catch (erro) {
    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "23505"
    ) {
      res.status(409).json({
        mensagem: "Este morador já possui uma conta vinculada.",
      });
      return;
    }
    console.error("Erro ao solicitar acesso:", erro);
    res.status(500).json({
      mensagem: "Não foi possível enviar a solicitação.",
    });
  }
});

export default router;
