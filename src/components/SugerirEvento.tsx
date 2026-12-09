import { useState } from "react";

import { Link } from "react-router-dom";

import { CalendarPlus } from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { FormEvento } from "@/components/FormEvento";

import type { DadosEvento } from "@/components/FormEvento";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface SugerirEventoProps {
  onPublicado: () => void | Promise<void>;
}

export const SugerirEvento = ({ onPublicado }: SugerirEventoProps) => {
  const { usuario, carregando } = useAuth();

  const [aberto, setAberto] = useState(false);

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  // =====================================================
  // ENVIAR EVENTO
  // =====================================================

  async function enviarEvento(dados: DadosEvento) {
    if (salvando) {
      return;
    }

    setSalvando(true);
    setErro("");

    try {
      const resposta = await fetch("/api/eventos", {
        method: "POST",

        credentials: "include",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(dados),
      });

      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || "Não foi possível enviar o evento.",
        );
      }

      setAberto(false);

      toast.success(resultado.mensagem);

      // Atualiza a linha do tempo se houve
      // publicação imediata

      if (resultado.aprovado) {
        await onPublicado();
      }
    } catch (erro) {
      setErro(erro instanceof Error ? erro.message : "Erro ao enviar evento.");
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return null;
  }

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="text-center mt-10 space-y-3">
      <p className="text-muted-foreground">
        Conhece algum momento importante da nossa história?
      </p>

      {!usuario ? (
        <Button variant="outline" asChild>
          <Link to="/login">
            <CalendarPlus className="w-5 h-5 mr-2" />
            Entre para sugerir um evento
          </Link>
        </Button>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setErro("");
            setAberto(true);
          }}
        >
          <CalendarPlus className="w-5 h-5 mr-2" />

          {usuario.administrador ? "Adicionar evento" : "Sugerir evento"}
        </Button>
      )}

      <Dialog
        open={aberto && !!usuario}
        onOpenChange={(valor) => {
          if (!salvando) {
            setAberto(valor);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {usuario?.administrador ? "Adicionar evento" : "Sugerir evento"}
            </DialogTitle>

            <DialogDescription>
              {usuario?.administrador
                ? "O evento será publicado na trajetória da república."
                : "Sua sugestão será analisada pelos moradores antes da publicação."}
            </DialogDescription>
          </DialogHeader>

          <FormEvento
            salvando={salvando}
            onSalvar={enviarEvento}
            onCancelar={() => setAberto(false)}
            textoBotao={
              usuario?.administrador ? "Publicar evento" : "Enviar sugestão"
            }
          />

          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
