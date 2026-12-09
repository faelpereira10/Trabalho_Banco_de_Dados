import express from "express";
import session from "express-session";
import rotasContas from "./routes/conta.js";
import rotasDepoimentos from "./routes/depoimentos.js";
import rotasEventos from "./routes/eventos.js";
import rotasGestao from "./routes/gestao.js";
import rotasMoradores from "./routes/moradores.js";
import rotasQuartos from "./routes/quartos.js";

import pool, { testarConexao } from "./database.js";

import rotasAuth from "./routes/auth.js";
import rotasInteressados from "./routes/interessados.js";
import rotasPublicas from "./routes/publico.js";

// =====================================================
// CONFIGURAÇÃO DO SERVIDOR
// =====================================================

const app = express();

app.disable("x-powered-by");

const PORT = Number(process.env.PORT) || 3001;

// Verifica o segredo utilizado nas sessões

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error("Configure um SESSION_SECRET seguro no arquivo .env.");
}

// Permite receber dados no formato JSON

app.use(express.json({
    limit: "32kb"
}));

// =====================================================
// PROTEÇÃO BÁSICA CONTRA REQUISIÇÕES DE OUTRAS ORIGENS
// =====================================================

// Configuração destinada ao ambiente local de desenvolvimento

const origensPermitidas = [
  "http://localhost:8080",

  "http://127.0.0.1:8080",

  `http://localhost:${PORT}`,

  `http://127.0.0.1:${PORT}`,
];

app.use("/api", (req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origem = req.get("Origin");

    if (origem && !origensPermitidas.includes(origem)) {
      res.status(403).json({
        mensagem: "Origem da requisição não autorizada.",
      });

      return;
    }
  }

  next();
});

// =====================================================
// CONFIGURAÇÃO DAS SESSÕES
// =====================================================

app.use(
  session({
    // Nome do cookie da aplicação

    name: "dubodi.sid",

    // Segredo usado para assinar o cookie

    secret: sessionSecret,

    // Não salva novamente sessões que não foram alteradas

    resave: false,

    // Não cria sessões vazias para visitantes

    saveUninitialized: false,

    // Configurações do cookie

    cookie: {
      httpOnly: true,

      secure: false,

      sameSite: "lax",

      maxAge: 1000 * 60 * 60 * 24,
    },
  }),
);

// =====================================================
// ROTA INICIAL
// =====================================================

app.get("/", (req, res) => {
  res.json({
    mensagem: "Back-end da República DuBodi funcionando!",
  });
});

// =====================================================
// VERIFICAR CONEXÃO COM O BANCO
// =====================================================

app.get("/api/status", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      status: "online",

      mensagem: "Conexão realizada com sucesso!",
    });
  } catch (erro) {
    console.error("Erro na conexão:", erro);

    res.status(500).json({
      status: "offline",

      mensagem: "Erro ao conectar com o banco.",
    });
  }
});

// =====================================================
// ROTAS DO SISTEMA
// =====================================================

// Evita cache das respostas de autenticação

app.use("/api/auth", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

app.use("/api", rotasPublicas);

app.use("/api", rotasInteressados);

app.use("/api", rotasAuth);

app.use("/api", rotasQuartos);

app.use("/api", rotasMoradores);

app.use("/api", rotasContas);

app.use("/api", rotasEventos);

app.use("/api", rotasDepoimentos);

app.use("/api", rotasGestao);

// =====================================================
// INICIALIZAÇÃO DO SERVIDOR
// =====================================================

async function iniciarServidor() {
  try {
    await testarConexao();

    app.listen(PORT, "127.0.0.1", () => {
      console.log("Servidor iniciado com sucesso!");

      console.log(`http://localhost:${PORT}`);
    });
  } catch (erro) {
    console.error("Não foi possível iniciar o servidor.");

    process.exit(1);
  }
}

iniciarServidor();
