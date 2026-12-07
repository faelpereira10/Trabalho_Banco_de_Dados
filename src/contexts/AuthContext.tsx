import { createContext, useContext, useState, useEffect } from "react";

import type { ReactNode } from "react";

// =====================================================
// DADOS DO USUÁRIO AUTENTICADO
// =====================================================

interface Usuario {

    id_conta: number;
    nome_exibicao: string;
    email: string;
    tipo_conta: "VISITANTE" | "MORADOR" | "ADMIN";
    conta_aprovada: boolean;
    id_morador: number | null;
    administrador: boolean;
    admin: boolean;

}

// =====================================================
// DADOS DISPONIBILIZADOS PELO CONTEXTO
// =====================================================

interface AuthContextData {
  usuario: Usuario | null;

  carregando: boolean;

  login: (email: string, senha: string) => Promise<Usuario>;

  logout: () => Promise<void>;

  verificarSessao: () => Promise<void>;
}

// Criação do contexto

const AuthContext = createContext<AuthContextData | undefined>(undefined);

// =====================================================
// PROVIDER DA AUTENTICAÇÃO
// =====================================================

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  const [carregando, setCarregando] = useState(true);

  // =================================================
  // VERIFICAR SE EXISTE UMA SESSÃO ATIVA
  // =================================================

  async function verificarSessao() {
    setCarregando(true);

    try {
      const resposta = await fetch("/api/auth/me", {
        credentials: "include",

        cache: "no-store",
      });

      if (resposta.status === 401) {
        setUsuario(null);

        return;
      }

      if (!resposta.ok) {
        throw new Error("Erro ao verificar sessão.");
      }

      const dados = await resposta.json();

      setUsuario(dados.usuario);
    } catch (erro) {
      console.error("Erro ao verificar sessão:", erro);

      setUsuario(null);
    } finally {
      setCarregando(false);
    }
  }

  // Verifica a sessão ao iniciar o site

  useEffect(() => {
    verificarSessao();
  }, []);

  // =================================================
  // REALIZAR LOGIN
  // =================================================

  async function login(email: string, senha: string): Promise<Usuario> {
    const resposta = await fetch("/api/auth/login", {
      method: "POST",

      credentials: "include",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        email,
        senha,
      }),
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(dados.mensagem || "Não foi possível realizar o login.");
    }

    // Atualiza o usuário autenticado

    setUsuario(dados.usuario);

    return dados.usuario;
  }

  // =================================================
  // REALIZAR LOGOUT
  // =================================================

  async function logout() {
    const resposta = await fetch("/api/auth/logout", {
      method: "POST",

      credentials: "include",
    });

    if (!resposta.ok) {
      throw new Error("Não foi possível encerrar a sessão.");
    }

    setUsuario(null);
  }

  // =================================================
  // DISPONIBILIZA OS DADOS PARA A APLICAÇÃO
  // =================================================

  return (
    <AuthContext.Provider
      value={{
        usuario,

        carregando,

        login,

        logout,

        verificarSessao,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// =====================================================
// HOOK PARA UTILIZAR A AUTENTICAÇÃO
// =====================================================

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth deve ser utilizado dentro do AuthProvider.");
  }

  return contexto;
}
