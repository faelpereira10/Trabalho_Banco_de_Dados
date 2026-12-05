
import dotenv from "dotenv";
import pg from "pg";

// Carrega as variáveis de ambiente
dotenv.config();

const { Pool } = pg;

// Configuração da conexão com PostgreSQL
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

// Função para testar a conexão
export async function testarConexao() {
    try {
        const resultado = await pool.query(
            "SELECT current_database() AS banco"
        );

        console.log("Conexão com PostgreSQL realizada!");
        console.log("Banco:", resultado.rows[0].banco);

    } catch (erro) {
        console.error("Erro ao conectar com PostgreSQL:", erro);
        throw erro;
    }
}

// Disponibiliza a conexão para outros arquivos
export default pool;
