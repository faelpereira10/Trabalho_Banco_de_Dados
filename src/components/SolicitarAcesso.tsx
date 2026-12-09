import { useState } from "react";
import type { FormEvent } from "react";

import { useAuth } from "@/contexts/AuthContext";

import { UserRoundPlus, Loader2 } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface MoradorDisponivel {
  id_morador: number;
  nome_completo: string;
  apelido: string;
}

export const SolicitarAcesso = () => {
  const { usuario, logout, verificarSessao } = useAuth();

  const [aberto, setAberto] = useState(false);

  const [moradores, setMoradores] = useState<MoradorDisponivel[]>([]);

  const [idMorador, setIdMorador] = useState("");

  const [carregando, setCarregando] = useState(false);

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  // =====================================================
  // CONSULTAR MORADORES DISPONÍVEIS
  // =====================================================

  async function abrirSolicitacao() {
    setAberto(true);
    setCarregando(true);
    setIdMorador("");
    setMoradores([]);
    setErro("");

    try {
      const resposta = await fetch("/api/auth/moradores-disponiveis", {
        credentials: "include",
        cache: "no-store",
      });

      const dados = await resposta.json();

      if (!resposta.ok || !Array.isArray(dados)) {
        throw new Error("Não foi possível consultar os moradores.");
      }

      setMoradores(dados);
    } catch (erro) {
      setErro(
        erro instanceof Error ? erro.message : "Erro ao consultar moradores.",
      );
    } finally {
      setCarregando(false);
    }
  }

  // =====================================================
  // ENVIAR SOLICITAÇÃO
  // =====================================================

  async function solicitarAcesso(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!idMorador || salvando) {
      return;
    }

    setSalvando(true);
    setErro("");

    try {
      const resposta = await fetch("/api/auth/solicitar-acesso", {
        method: "PATCH",

        credentials: "include",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          id_morador: Number(idMorador),
        }),
      });

      const dados = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || "Não foi possível enviar a solicitação.",
        );
      }

      setAberto(false);

      toast.success(
        "Solicitação enviada! Aguarde a aprovação para entrar novamente.",
      );

      // Encerra a sessão, pois a conta
      // passa a aguardar aprovação

      try {
        await logout();
      } catch {
        await verificarSessao();
      }
    } catch (erro) {
      setErro(
        erro instanceof Error ? erro.message : "Erro ao solicitar acesso.",
      );
    } finally {
      setSalvando(false);
    }
  }

  // =====================================================
  // DISPONÍVEL SOMENTE PARA VISITANTES
  // =====================================================

  if (usuario?.tipo_conta !== "VISITANTE" || !usuario.conta_aprovada) {
    return null;
  }

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <>
      <Button variant="outline" className="w-full" onClick={abrirSolicitacao}>
        <UserRoundPlus className="w-5 h-5 mr-2" />
        Solicitar acesso de morador
      </Button>

      <Dialog
        open={aberto}
        onOpenChange={(valor) => {
          if (!salvando) {
            setAberto(valor);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Solicitar acesso de morador</DialogTitle>

            <DialogDescription>
              Vincule sua conta a um integrante da república.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={solicitarAcesso} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="solicitar-morador">Selecione seu cadastro</Label>

              <select
                id="solicitar-morador"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={idMorador}
                onChange={(e) => setIdMorador(e.target.value)}
                required
                disabled={carregando || salvando}
              >
                <option value="">Selecione um morador</option>

                {moradores.map((morador) => (
                  <option key={morador.id_morador} value={morador.id_morador}>
                    {morador.apelido}
                    {" — "}
                    {morador.nome_completo}
                  </option>
                ))}
              </select>
            </div>

            {carregando && (
              <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
            )}

            {!carregando && !erro && moradores.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhum morador disponível para vinculação.
              </p>
            )}

            <p className="text-sm text-muted-foreground">
              Sua conta precisará ser aprovada por um morador autorizado ou pelo
              ADMIN antes de realizar um novo login.
            </p>

            {erro && (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={salvando}
                onClick={() => setAberto(false)}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                disabled={salvando || carregando || !idMorador}
              >
                {salvando ? "Enviando..." : "Enviar solicitação"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
