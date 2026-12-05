
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
    base: "/",

    server: {
        host: "127.0.0.1",
        port: 8080,

        // Comunicação com o back-end
        proxy: {
            "/api": {
                target: "http://127.0.0.1:3001",
                changeOrigin: true
            }
        }
    },

    plugins: [
        react(),
        mode === "development" && componentTagger()
    ].filter(Boolean),

    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src")
        }
    }
}));
