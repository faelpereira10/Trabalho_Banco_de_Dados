import { useState } from "react";

import type { FormEvent } from "react";

import { Link } from "react-router-dom";

import { MessageSquarePlus, MessageSquare, Send, Loader2 } from "lucide-react";

import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface Depoimento {
  id_depoimento: number;
  vinculo: string;
  mensagem: string;
  data_envio: string | null;
  aprovado: boolean;
}

type Modal = "enviar" | "meus" | null;

// =====================================================
// COMPONENTE DE ENVIO
// =====================================================

export const EnviarDepoimento = () => {
  const { usuario, carregando } = useAuth();

  const [modal, setModal] = useState<Modal>(null);

  const [vinculo, setVinculo] = useState("");

  const [mensagem, setMensagem] = useState("");

  const [meusDepoimentos, setMeusDepoimentos] = useState<Depoimento[]>([]);

  const [carregandoMeus, setCarregandoMeus] = useState(false);

  const [enviando, setEnviando] = useState(false);

  const [erro, setErro] = useState("");

  // =====================================================
  // ABRIR FORMULÁRIO
  // =====================================================

  function abrirFormulario() {
    setVinculo(
      usuario?.tipo_conta === "MORADOR"
        ? "Morador"
        : usuario?.tipo_conta === "ADMIN"
          ? "Administração DuBodi"
          : "Visitante",
    );

    setMensagem("");
    setErro("");
    setModal("enviar");
  }

  // =====================================================
  // ENVIAR DEPOIMENTO
  // =====================================================

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (enviando || !usuario || !vinculo.trim() || !mensagem.trim()) {
      return;
    }

    setEnviando(true);
    setErro("");

    try {
      const resposta = await fetch("/api/depoimentos", {
        method: "POST",

        credentials: "include",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          vinculo: vinculo.trim(),

          mensagem: mensagem.trim(),
        }),
      });

      const dados = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || "Não foi possível enviar o depoimento.",
        );
      }

      setModal(null);
      setMensagem("");

      toast.success(
        dados.mensagem || "Depoimento enviado! Aguarde a aprovação.",
      );
    } catch (erro) {
      setErro(
        erro instanceof Error ? erro.message : "Erro ao enviar depoimento.",
      );
    } finally {
      setEnviando(false);
    }
  }

  // =====================================================
  // CONSULTAR MEUS DEPOIMENTOS
  // =====================================================

  async function abrirMeusDepoimentos() {
    setModal("meus");
    setCarregandoMeus(true);
    setMeusDepoimentos([]);
    setErro("");

    try {
      const resposta = await fetch("/api/depoimentos/meus", {
        credentials: "include",

        cache: "no-store",
      });

      const dados = await resposta.json();

      if (!resposta.ok || !Array.isArray(dados)) {
        throw new Error(
          dados?.mensagem || "Não foi possível consultar seus depoimentos.",
        );
      }

      setMeusDepoimentos(dados);
    } catch (erro) {
      setErro(
        erro instanceof Error ? erro.message : "Erro ao consultar depoimentos.",
      );
    } finally {
      setCarregandoMeus(false);
    }
  }

  // =====================================================
  // FORMATAR DATA
  // =====================================================

  function formatarData(data: string | null) {
    if (!data) {
      return "Data não informada";
    }

    const resultado = new Date(data);

    if (Number.isNaN(resultado.getTime())) {
      return "Data não informada";
    }

    return resultado.toLocaleDateString("pt-BR");
  }

  // =====================================================
  // CONTROLE DE MODAIS
  // =====================================================

  function fecharModal() {
    if (!enviando && !carregandoMeus) {
      setModal(null);
      setErro("");
    }
  }

  if (carregando) {
    return null;
  }

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="mt-12 text-center space-y-4">
      <p className="text-muted-foreground">
        Faça parte da nossa história. Deixe sua mensagem no livro de visitas!
      </p>

      {/* Usuário sem login */}

      {!usuario ? (
        <Button variant="outline" asChild>
          <Link to="/login">
            <MessageSquarePlus className="w-5 h-5 mr-2" />
            Entre para deixar um depoimento
          </Link>
        </Button>
      ) : (
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={abrirFormulario}>
            <MessageSquarePlus className="w-5 h-5 mr-2" />
            Deixar depoimento
          </Button>

          <Button variant="outline" onClick={abrirMeusDepoimentos}>
            <MessageSquare className="w-5 h-5 mr-2" />
            Meus depoimentos
          </Button>
        </div>
      )}

      {/* =====================================
                MODAL DE ENVIO
            ====================================== */}

      <Dialog
        open={modal === "enviar" && !!usuario}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharModal();
          }
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto text-left">
          <DialogHeader>
            <DialogTitle>Deixe seu depoimento</DialogTitle>

            <DialogDescription>
              Compartilhe suas experiências com a DuBodi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={enviar} className="space-y-5">
            {/* Autor autenticado */}

            <div className="p-4 rounded-lg border border-border bg-muted/40">
              <p className="text-sm text-muted-foreground">Autor</p>

              <p className="font-semibold">{usuario?.nome_exibicao}</p>
            </div>

            {/* Vínculo */}

            <div className="space-y-2">
              <Label htmlFor="depoimento-vinculo">
                Seu vínculo com a república *
              </Label>

              <Input
                id="depoimento-vinculo"
                value={vinculo}
                onChange={(e) => setVinculo(e.target.value)}
                placeholder="Ex.: Visitante, Ex-morador, Amigo"
                maxLength={50}
                required
                disabled={enviando}
              />
            </div>

            {/* Mensagem */}

            <div className="space-y-2">
              <Label htmlFor="depoimento-mensagem">Seu depoimento *</Label>

              <Textarea
                id="depoimento-mensagem"
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                placeholder="Conte um pouco sobre sua experiência..."
                maxLength={1000}
                rows={5}
                required
                disabled={enviando}
              />

              <p className="text-right text-xs text-muted-foreground">
                {mensagem.length}/1000 caracteres
              </p>
            </div>

            {/* Aviso */}

            <p className="text-sm text-muted-foreground">
              Seu nome de exibição, vínculo e mensagem serão apresentados
              publicamente após a aprovação do depoimento.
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
                disabled={enviando}
                onClick={fecharModal}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                disabled={enviando || !vinculo.trim() || !mensagem.trim()}
              >
                {enviando ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}

                {enviando ? "Enviando..." : "Enviar depoimento"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =====================================
                MODAL DE MEUS DEPOIMENTOS
            ====================================== */}

      <Dialog
        open={modal === "meus" && !!usuario}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharModal();
          }
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto text-left">
          <DialogHeader>
            <DialogTitle>Meus depoimentos</DialogTitle>

            <DialogDescription>
              Acompanhe as mensagens enviadas por sua conta.
            </DialogDescription>
          </DialogHeader>

          {carregandoMeus && (
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          )}

          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}

          {!carregandoMeus && !erro && meusDepoimentos.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-6">
              Você ainda não possui depoimentos.
            </p>
          )}

          {!carregandoMeus && !erro && (
            <div className="space-y-4">
              {meusDepoimentos.map((depoimento) => (
                <div
                  key={depoimento.id_depoimento}
                  className="p-4 rounded-lg border border-border space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      className={
                        depoimento.aprovado
                          ? "bg-green-600 text-white"
                          : "bg-yellow-500 text-black"
                      }
                    >
                      {depoimento.aprovado ? "Publicado" : "Não publicado"}
                    </Badge>

                    <span className="text-xs text-muted-foreground">
                      {formatarData(depoimento.data_envio)}
                    </span>
                  </div>

                  <p className="text-sm font-semibold">{depoimento.vinculo}</p>

                  <p className="text-sm italic whitespace-pre-line break-words">
                    {depoimento.mensagem}
                  </p>
                </div>
              ))}
            </div>
          )}

          <Button
            variant="outline"
            disabled={carregandoMeus}
            onClick={fecharModal}
          >
            Fechar
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};
