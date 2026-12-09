import { useEffect, useState } from "react";

import {
  Quote,
  UserRound,
  Check,
  EyeOff,
  Trash2,
  RefreshCw,
  Loader2,
  CalendarDays,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface Depoimento {
  id_depoimento: number;
  autor: string;
  vinculo: string;
  mensagem: string;
  data_envio: string | null;
  aprovado: boolean;
  moderador: string | null;
}

type Filtro = "todos" | "publicados" | "pendentes";

type Acao = "aprovar" | "despublicar" | "excluir";

// =====================================================
// COMPONENTE DE GERENCIAMENTO
// =====================================================

export const GestaoDepoimentos = () => {
  const [depoimentos, setDepoimentos] = useState<Depoimento[]>([]);

  const [filtro, setFiltro] = useState<Filtro>("todos");

  const [busca, setBusca] = useState("");

  const [carregando, setCarregando] = useState(true);

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  const [erroModal, setErroModal] = useState("");

  const [sucesso, setSucesso] = useState("");

  const [selecionado, setSelecionado] = useState<Depoimento | null>(null);

  const [acao, setAcao] = useState<Acao>("aprovar");

  // =====================================================
  // CONSULTAR DEPOIMENTOS
  // =====================================================

  async function buscarDepoimentos() {
    setCarregando(true);
    setErro("");

    try {
      const resposta = await fetch("/api/gestao/depoimentos", {
        credentials: "include",
        cache: "no-store",
      });

      const dados = await resposta.json();

      if (!resposta.ok || !Array.isArray(dados)) {
        throw new Error(
          dados?.mensagem || "Não foi possível consultar os depoimentos.",
        );
      }

      setDepoimentos(dados);
    } catch (erro) {
      setDepoimentos([]);

      setErro(
        erro instanceof Error ? erro.message : "Erro ao consultar depoimentos.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarDepoimentos();
  }, []);

  // =====================================================
  // ABRIR CONFIRMAÇÃO
  // =====================================================

  function abrirConfirmacao(depoimento: Depoimento, operacao: Acao) {
    setSelecionado(depoimento);
    setAcao(operacao);
    setErroModal("");
    setSucesso("");
  }

  // =====================================================
  // EXECUTAR ALTERAÇÃO
  // =====================================================

  async function confirmarAcao() {
    if (!selecionado || salvando) {
      return;
    }

    setSalvando(true);
    setErroModal("");

    try {
      const base = `/api/gestao/depoimentos/${selecionado.id_depoimento}`;

      const url = acao === "excluir" ? base : `${base}/${acao}`;

      const metodo = acao === "excluir" ? "DELETE" : "PATCH";

      const resposta = await fetch(url, {
        method: metodo,

        credentials: "include",
      });

      const dados = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || "Não foi possível concluir a operação.",
        );
      }

      setSucesso(dados.mensagem || "Operação realizada com sucesso!");

      setSelecionado(null);

      await buscarDepoimentos();
    } catch (erro) {
      setErroModal(
        erro instanceof Error ? erro.message : "Erro ao alterar depoimento.",
      );
    } finally {
      setSalvando(false);
    }
  }

  // =====================================================
  // FORMATAR DATA
  // =====================================================

  function formatarData(data: string | null) {
    if (!data) {
      return "Data não informada";
    }

    const dataFormatada = new Date(data);

    if (Number.isNaN(dataFormatada.getTime())) {
      return "Data não informada";
    }

    return dataFormatada.toLocaleDateString("pt-BR");
  }

  // =====================================================
  // INDICADORES E FILTROS
  // =====================================================

  const publicados = depoimentos.filter(
    (depoimento) => depoimento.aprovado,
  ).length;

  const pendentes = depoimentos.length - publicados;

  const depoimentosFiltrados = depoimentos.filter((depoimento) => {
    if (filtro === "publicados" && !depoimento.aprovado) {
      return false;
    }

    if (filtro === "pendentes" && depoimento.aprovado) {
      return false;
    }

    const texto = [depoimento.autor, depoimento.vinculo, depoimento.mensagem]
      .join(" ")
      .toLowerCase();

    return texto.includes(busca.trim().toLowerCase());
  });

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Gerenciamento de depoimentos</h2>

          <p className="text-sm text-muted-foreground">
            Modere as mensagens do livro de visitas.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={carregando || salvando}
          onClick={buscarDepoimentos}
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Mensagem de sucesso */}

      {sucesso && (
        <p
          role="status"
          className="p-4 rounded-lg border border-green-500/30 bg-green-500/10 text-green-500"
        >
          {sucesso}
        </p>
      )}

      {/* Indicadores */}

      {!carregando && !erro && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              titulo: "Total de depoimentos",
              valor: depoimentos.length,
              cor: "text-primary",
            },

            {
              titulo: "Publicados",
              valor: publicados,
              cor: "text-green-500",
            },

            {
              titulo: "Pendentes",
              valor: pendentes,
              cor: "text-yellow-500",
            },
          ].map((item) => (
            <Card key={item.titulo}>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground">{item.titulo}</p>

                <p className={`text-3xl font-bold mt-2 ${item.cor}`}>
                  {item.valor}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pesquisa */}

      <Input
        placeholder="Buscar por autor, vínculo ou mensagem..."
        aria-label="Buscar depoimentos"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />

      {/* Filtros */}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["todos", "Todos"],
            ["publicados", "Publicados"],
            ["pendentes", "Pendentes"],
          ] as [Filtro, string][]
        ).map(([valor, titulo]) => (
          <Button
            key={valor}
            variant={filtro === valor ? "default" : "outline"}
            aria-pressed={filtro === valor}
            onClick={() => setFiltro(valor)}
          >
            {titulo}
          </Button>
        ))}
      </div>

      {/* Carregamento */}

      {carregando && (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      )}

      {/* Erro de consulta */}

      {erro && (
        <div className="py-12 text-center space-y-4">
          <p role="alert" className="text-destructive">
            {erro}
          </p>

          <Button onClick={buscarDepoimentos}>Tentar novamente</Button>
        </div>
      )}

      {/* Nenhum resultado */}

      {!carregando && !erro && depoimentosFiltrados.length === 0 && (
        <p className="py-12 text-center text-muted-foreground">
          Nenhum depoimento encontrado.
        </p>
      )}

      {/* Listagem */}

      {!carregando && !erro && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {depoimentosFiltrados.map((depoimento) => (
            <Card
              key={depoimento.id_depoimento}
              className="border-2 hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-5 space-y-5">
                {/* Autor */}

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <UserRound className="w-6 h-6 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg break-words">
                      {depoimento.autor}
                    </h3>

                    <p className="text-sm text-muted-foreground">
                      {depoimento.vinculo}
                    </p>
                  </div>
                </div>

                {/* Status */}

                <Badge
                  className={
                    depoimento.aprovado
                      ? "bg-green-600 text-white"
                      : "bg-yellow-500 text-black"
                  }
                >
                  {depoimento.aprovado ? "Publicado" : "Pendente"}
                </Badge>

                {/* Mensagem */}

                <div className="p-4 rounded-lg bg-muted/40">
                  <Quote className="w-6 h-6 text-primary mb-3" />

                  <blockquote className="text-sm italic whitespace-pre-line break-words">
                    {depoimento.mensagem}
                  </blockquote>
                </div>

                {/* Data de envio */}

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="w-4 h-4 text-primary" />

                  {formatarData(depoimento.data_envio)}
                </div>

                {/* Moderador */}

                {depoimento.aprovado && depoimento.moderador && (
                  <p className="text-sm text-muted-foreground">
                    Moderado por: {depoimento.moderador}
                  </p>
                )}

                {/* Ações administrativas */}

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {depoimento.aprovado ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-yellow-500"
                      disabled={salvando}
                      onClick={() =>
                        abrirConfirmacao(depoimento, "despublicar")
                      }
                    >
                      <EyeOff className="w-4 h-4 mr-2" />
                      Despublicar
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-500"
                      disabled={salvando}
                      onClick={() => abrirConfirmacao(depoimento, "aprovar")}
                    >
                      <Check className="w-4 h-4 mr-2" />
                      Aprovar
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    disabled={salvando}
                    onClick={() => abrirConfirmacao(depoimento, "excluir")}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Excluir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* =====================================
                MODAL DE CONFIRMAÇÃO
            ====================================== */}

      <AlertDialog
        open={!!selecionado}
        onOpenChange={(aberto) => {
          if (!aberto && !salvando) {
            setSelecionado(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {acao === "aprovar"
                ? "Aprovar depoimento?"
                : acao === "despublicar"
                  ? "Despublicar depoimento?"
                  : "Excluir definitivamente?"}
            </AlertDialogTitle>

            <AlertDialogDescription>
              Depoimento enviado por {selecionado?.autor}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="p-4 rounded-lg border border-border max-h-48 overflow-y-auto">
            <p className="text-sm italic whitespace-pre-line break-words">
              {selecionado?.mensagem}
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            {acao === "aprovar"
              ? "A mensagem será publicada no livro de visitas."
              : acao === "despublicar"
                ? "A mensagem ficará oculta na página pública, mas continuará cadastrada."
                : "O depoimento será removido definitivamente do banco de dados."}
          </p>

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>

            <Button
              variant={acao === "excluir" ? "destructive" : "default"}
              disabled={salvando}
              onClick={confirmarAcao}
            >
              {salvando ? "Processando..." : "Confirmar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
