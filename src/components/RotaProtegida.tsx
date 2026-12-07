import { useEffect, useState } from "react";

import type { ReactNode } from "react";

import { Navigate, Link } from "react-router-dom";

import { ShieldAlert, Loader2 } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

import { Button } from "@/components/ui/button";

interface RotaProtegidaProps {
  children: ReactNode;
}

export const RotaProtegida = ({ children }: RotaProtegidaProps) => {
  const { usuario, carregando } = useAuth();

  // Estado da verificação administrativa

  const [permissao, setPermissao] = useState<
    "verificando" | "permitido" | "negado" | "sem-sessao" | "erro"
  >("verificando");

  // =================================================
  // CONFIRMAR A AUTORIZAÇÃO NO BACK-END
  // =================================================

  useEffect(() => {
    if (carregando) {
      return;
    }

    setPermissao("verificando");

    if (!usuario) {
      setPermissao("sem-sessao");

      return;
    }

    if (!usuario.administrador) {
      setPermissao("negado");

      return;
    }

    const controller = new AbortController();

    async function verificarPermissao() {
      try {
        const resposta = await fetch("/api/auth/verificar-admin", {
          credentials: "include",

          cache: "no-store",

          signal: controller.signal,
        });

        if (resposta.status === 401) {
          setPermissao("sem-sessao");
        } else if (resposta.status === 403) {
          setPermissao("negado");
        } else if (resposta.ok) {
          setPermissao("permitido");
        } else {
          setPermissao("erro");
        }
      } catch (erro) {
        if (!controller.signal.aborted) {
          console.error(erro);

          setPermissao("erro");
        }
      }
    }

    verificarPermissao();

    return () => {
      controller.abort();
    };
  }, [usuario, carregando]);

  // =================================================
  // USUÁRIO NÃO AUTENTICADO
  // =================================================

  if (!carregando && !usuario) {
    return <Navigate to="/login" replace />;
  }

  // =================================================
  // VERIFICANDO PERMISSÃO
  // =================================================

  if (carregando || permissao === "verificando") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />

        <p className="text-muted-foreground">Verificando permissões...</p>
      </main>
    );
  }

  // =================================================
  // SESSÃO EXPIRADA OU ACESSO NEGADO
  // =================================================

  if (
    permissao === "sem-sessao" ||
    permissao === "negado" ||
    !usuario?.administrador
  ) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-6">
          <ShieldAlert className="w-20 h-20 text-primary mx-auto" />

          <h1 className="text-3xl font-bold">Acesso restrito</h1>

          <p className="text-muted-foreground">
            Esta área é exclusiva para moradores ativos e autorizados da
            República DuBodi. Caso sua sessão tenha expirado, recarregue a
            página e entre novamente.
          </p>

          <Button asChild>
            <Link to="/">Voltar para o site</Link>
          </Button>
        </div>
      </main>
    );
  }

  // =================================================
  // ERRO NA CONSULTA
  // =================================================

  if (permissao === "erro") {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-6">
          <ShieldAlert className="w-16 h-16 text-primary mx-auto" />

          <h1 className="text-2xl font-bold">
            Não foi possível verificar seu acesso
          </h1>

          <p className="text-muted-foreground">
            Verifique a conexão com o servidor e tente novamente.
          </p>

          <Button onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
        </div>
      </main>
    );
  }

  // =================================================
  // ACESSO AUTORIZADO
  // =================================================

  return <>{children}</>;
};
