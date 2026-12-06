
import express from "express";
import pool, { testarConexao } from "./database.js";
import rotasPublicas from "./routes/publico.js";
import rotasInteressados from "./routes/interessados.js";

// Criação do servidor
const app = express();

// Define a porta
const PORT = Number(process.env.PORT) || 3001;

// Permite receber dados no formato JSON
app.use(express.json());



// Rota inicial do servidor

app.get("/", (req, res) => {
    res.json({
        mensagem: "Back-end da República DuBodi funcionando!"
    });
});


// Rota para verificar a conexão com o banco

app.get("/api/status", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.json({
            status: "online",
            mensagem: "Conexão realizada com sucesso!"
        });

    } catch (erro) {
        console.error("Erro na conexão:", erro);

        res.status(500).json({
            status: "offline",
            mensagem: "Erro ao conectar com o banco."
        });
    }
});


// Rotas públicas do sistema
app.use("/api", rotasPublicas);

// Rotas de interessados
app.use("/api", rotasInteressados);


// Inicialização do servidor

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
