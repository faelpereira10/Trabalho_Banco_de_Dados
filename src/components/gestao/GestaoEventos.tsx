import { useEffect, useState } from "react";

import {
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  Users,
  Check,
  EyeOff,
  RefreshCw,
  Loader2,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

import { FormEvento } from "@/components/FormEvento";
import type { DadosEvento } from "@/components/FormEvento";

// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface Evento extends DadosEvento {
  id_evento: number;
  aprovado: boolean;
  autor: string;
  moderador: string | null;
  total_participantes: number | string;
}

interface Integrante {
  id_morador: number;
  nome_completo: string;
  apelido: string;
  status_hierarquia: string;
  participante: boolean;
}

type Modal =
  | "cadastro"
  | "edicao"
  | "participantes"
  | "aprovar"
  | "despublicar"
  | "excluir"
  | null;

type Filtro = "todos" | "publicados" | "pendentes";

// =====================================================
// FUNÇÃO AUXILIAR DE REQUISIÇÃO
// =====================================================

async function requisicao(url: string, opcoes: RequestInit = {}) {
  const resposta = await fetch(url, {
    ...opcoes,

    credentials: "include",

    cache: "no-store",
  });

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok || dados === null) {
    throw new Error(dados?.mensagem || "Não foi possível concluir a operação.");
  }

  return dados;
}

// =====================================================
// COMPONENTE DE GERENCIAMENTO
// =====================================================

export const GestaoEventos = () => {
  const [eventos, setEventos] = useState<Evento[]>([]);

  const [integrantes, setIntegrantes] = useState<Integrante[]>([]);

  const [filtro, setFiltro] = useState<Filtro>("todos");

  const [busca, setBusca] = useState("");

  const [buscaParticipante, setBuscaParticipante] = useState("");

  const [modal, setModal] = useState<Modal>(null);

  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(
    null,
  );

  const [carregando, setCarregando] = useState(true);

  const [carregandoParticipantes, setCarregandoParticipantes] = useState(false);

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  const [erroModal, setErroModal] = useState("");

  const [sucesso, setSucesso] = useState("");

  // =====================================================
  // CONSULTAR EVENTOS
  // =====================================================

  async function buscarEventos() {
    setCarregando(true);
    setErro("");

    try {
      const dados = await requisicao("/api/gestao/eventos");

      if (!Array.isArray(dados)) {
        throw new Error("Resposta inválida do servidor.");
      }

      setEventos(dados);
    } catch (erro) {
      setEventos([]);

      setErro(
        erro instanceof Error ? erro.message : "Erro ao consultar eventos.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarEventos();
  }, []);

  // =====================================================
  // ABRIR E FECHAR MODAIS
  // =====================================================

  function abrirModal(tipo: Modal, evento: Evento | null = null) {
    setEventoSelecionado(evento);
    setErroModal("");
    setSucesso("");
    setModal(tipo);
  }

  function fecharModal() {
    if (salvando || carregandoParticipantes) {
      return;
    }

    setModal(null);
    setEventoSelecionado(null);
    setErroModal("");
  }

  // =====================================================
  // EXECUTAR OPERAÇÃO
  // =====================================================

  async function executarOperacao(url: string, metodo: string, dados?: object) {
    if (salvando) {
      return;
    }

    setSalvando(true);
    setErroModal("");
    setSucesso("");

    try {
      const resultado = await requisicao(url, {
        method: metodo,

        ...(dados !== undefined
          ? {
              headers: {
                "Content-Type": "application/json",
              },

              body: JSON.stringify(dados),
            }
          : {}),
      });

      setSucesso(resultado.mensagem || "Operação realizada com sucesso!");

      setModal(null);
      setEventoSelecionado(null);

      await buscarEventos();
    } catch (erro) {
      setErroModal(
        erro instanceof Error
          ? erro.message
          : "Não foi possível concluir a operação.",
      );
    } finally {
      setSalvando(false);
    }
  }

  // =====================================================
  // CADASTRAR OU EDITAR EVENTO
  // =====================================================

  async function salvarEvento(dados: DadosEvento) {
    if (modal === "cadastro") {
      await executarOperacao("/api/eventos", "POST", dados);
    } else if (eventoSelecionado) {
      await executarOperacao(
        `/api/gestao/eventos/${eventoSelecionado.id_evento}`,

        "PUT",

        dados,
      );
    }
  }

  // =====================================================
  // CONFIRMAR APROVAÇÃO, DESPUBLICAÇÃO OU EXCLUSÃO
  // =====================================================

  async function confirmarAcao() {
    if (!eventoSelecionado) {
      return;
    }

    const url = `/api/gestao/eventos/${eventoSelecionado.id_evento}`;

    if (modal === "excluir") {
      await executarOperacao(url, "DELETE");
    } else if (modal === "aprovar" || modal === "despublicar") {
      await executarOperacao(`${url}/${modal}`, "PATCH");
    }
  }

  // =====================================================
  // CONSULTAR PARTICIPANTES
  // =====================================================

  async function buscarParticipantes(idEvento: number) {
    setCarregandoParticipantes(true);

    try {
      const dados = await requisicao(
        `/api/gestao/eventos/${idEvento}/participantes`,
      );

      if (!Array.isArray(dados)) {
        throw new Error("Resposta inválida do servidor.");
      }

      setIntegrantes(dados);
    } catch (erro) {
      setIntegrantes([]);

      setErroModal(
        erro instanceof Error
          ? erro.message
          : "Erro ao consultar participantes.",
      );
    } finally {
      setCarregandoParticipantes(false);
    }
  }

  async function abrirParticipantes(evento: Evento) {
    abrirModal("participantes", evento);

    setIntegrantes([]);
    setBuscaParticipante("");

    await buscarParticipantes(evento.id_evento);
  }

  // =====================================================
  // ADICIONAR OU REMOVER PARTICIPANTE
  // =====================================================

  async function alterarParticipacao(integrante: Integrante) {
    if (!eventoSelecionado || salvando || carregandoParticipantes) {
      return;
    }

    setSalvando(true);
    setErroModal("");

    const idEvento = eventoSelecionado.id_evento;

    const url = `/api/gestao/eventos/${idEvento}/participantes`;

    try {
      if (integrante.participante) {
        await requisicao(
          `${url}/${integrante.id_morador}`,

          { method: "DELETE" },
        );
      } else {
        await requisicao(url, {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            id_morador: integrante.id_morador,
          }),
        });
      }

      // Atualiza os participantes e a contagem do evento

      await buscarParticipantes(idEvento);

      await buscarEventos();
    } catch (erro) {
      setErroModal(
        erro instanceof Error ? erro.message : "Erro ao alterar participação.",
      );
    } finally {
      setSalvando(false);
    }
  }

  // =====================================================
  // INDICADORES E FILTROS
  // =====================================================

  const publicados = eventos.filter((evento) => evento.aprovado).length;

  const pendentes = eventos.length - publicados;

  const eventosFiltrados = eventos.filter((evento) => {
    if (filtro === "publicados" && !evento.aprovado) {
      return false;
    }

    if (filtro === "pendentes" && evento.aprovado) {
      return false;
    }

    return [evento.titulo, evento.tipo, evento.ano, evento.autor]
      .join(" ")
      .toLowerCase()
      .includes(busca.trim().toLowerCase());
  });

  const integrantesFiltrados = integrantes.filter((integrante) =>
    `${integrante.nome_completo} ${integrante.apelido}`
      .toLowerCase()
      .includes(buscaParticipante.trim().toLowerCase()),
  );

  const confirmando =
    modal === "aprovar" || modal === "despublicar" || modal === "excluir";

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Gerenciamento de eventos</h2>

          <p className="text-sm text-muted-foreground">
            Gerencie a trajetória histórica da DuBodi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={carregando || salvando}
            onClick={buscarEventos}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>

          <Button disabled={salvando} onClick={() => abrirModal("cadastro")}>
            <Plus className="w-4 h-4 mr-2" />
            Novo evento
          </Button>
        </div>
      </div>

      {/* Mensagens */}

      {sucesso && (
        <p
          role="status"
          className="rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-green-500"
        >
          {sucesso}
        </p>
      )}

      {/* Indicadores */}

      {!carregando && !erro && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              titulo: "Total de eventos",
              valor: eventos.length,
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

      {/* Pesquisa e filtros */}

      <Input
        placeholder="Buscar por título, ano, tipo ou autor..."
        aria-label="Buscar eventos"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["todos", "Todos"],
            ["publicados", "Publicados"],
            ["pendentes", "Pendentes"],
          ] as [Filtro, string][]
        ).map(([valor, texto]) => (
          <Button
            key={valor}
            variant={filtro === valor ? "default" : "outline"}
            onClick={() => setFiltro(valor)}
            aria-pressed={filtro === valor}
          >
            {texto}
          </Button>
        ))}
      </div>

      {/* Carregamento */}

      {carregando && (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      )}

      {/* Erro */}

      {erro && (
        <div className="py-12 text-center space-y-4">
          <p role="alert" className="text-destructive">
            {erro}
          </p>

          <Button onClick={buscarEventos}>Tentar novamente</Button>
        </div>
      )}

      {/* Lista de eventos */}

      {!carregando && !erro && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {eventosFiltrados.map((evento) => (
            <Card
              key={evento.id_evento}
              className="border-2 hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-5 space-y-4">
                {/* Identificação */}

                <div className="flex items-start gap-3">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <CalendarDays className="w-7 h-7 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xl font-bold text-primary">
                      {evento.ano}
                    </p>

                    <h3 className="text-lg font-semibold break-words">
                      {evento.titulo}
                    </h3>
                  </div>
                </div>

                {/* Status e tipo */}

                <div className="flex flex-wrap gap-2">
                  <Badge
                    className={
                      evento.aprovado
                        ? "bg-green-600 text-white"
                        : "bg-yellow-500 text-black"
                    }
                  >
                    {evento.aprovado ? "Publicado" : "Pendente"}
                  </Badge>

                  <Badge variant="secondary">{evento.tipo}</Badge>
                </div>

                {/* Descrição */}

                <p className="text-sm text-muted-foreground whitespace-pre-line break-words">
                  {evento.descricao}
                </p>

                {/* Autor e moderador */}

                <div className="text-sm space-y-2">
                  <p>
                    <span className="text-muted-foreground">Autor: </span>

                    {evento.autor}
                  </p>

                  {evento.moderador && (
                    <p>
                      <span className="text-muted-foreground">
                        Moderado por:{" "}
                      </span>

                      {evento.moderador}
                    </p>
                  )}

                  <p className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    {evento.total_participantes} participante(s)
                  </p>
                </div>

                {/* Ações administrativas */}

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={salvando}
                    onClick={() => abrirModal("edicao", evento)}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Editar
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={salvando}
                    onClick={() => abrirParticipantes(evento)}
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Participantes
                  </Button>

                  {evento.aprovado ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-yellow-500"
                      disabled={salvando}
                      onClick={() => abrirModal("despublicar", evento)}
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
                      onClick={() => abrirModal("aprovar", evento)}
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
                    onClick={() => abrirModal("excluir", evento)}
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

      {!carregando && !erro && eventosFiltrados.length === 0 && (
        <p className="text-center py-12 text-muted-foreground">
          Nenhum evento encontrado.
        </p>
      )}

      {/* =====================================
                MODAL DE CADASTRO E EDIÇÃO
            ====================================== */}

      <Dialog
        open={modal === "cadastro" || modal === "edicao"}
        onOpenChange={(aberto) => {
          if (!aberto) fecharModal();
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {modal === "cadastro" ? "Cadastrar evento" : "Editar evento"}
            </DialogTitle>

            <DialogDescription>
              Informe os dados do acontecimento.
            </DialogDescription>
          </DialogHeader>

          <FormEvento
            key={eventoSelecionado?.id_evento ?? "novo"}
            inicial={
              modal === "edicao" ? (eventoSelecionado ?? undefined) : undefined
            }
            salvando={salvando}
            onSalvar={salvarEvento}
            onCancelar={fecharModal}
          />

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* =====================================
                MODAL DE PARTICIPANTES
            ====================================== */}

      <Dialog
        open={modal === "participantes"}
        onOpenChange={(aberto) => {
          if (!aberto) fecharModal();
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Participantes do evento</DialogTitle>

            <DialogDescription>{eventoSelecionado?.titulo}</DialogDescription>
          </DialogHeader>

          <p className="font-semibold text-primary">
            {integrantes.filter((i) => i.participante).length}

            {" participante(s) vinculados"}
          </p>

          <Input
            placeholder="Buscar integrante..."
            aria-label="Buscar integrante"
            value={buscaParticipante}
            onChange={(e) => setBuscaParticipante(e.target.value)}
          />

          {carregandoParticipantes ? (
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          ) : (
            <div className="space-y-3 max-h-[45vh] overflow-y-auto">
              {integrantesFiltrados.map((integrante) => (
                <div
                  key={integrante.id_morador}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold break-words">
                      {integrante.apelido}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {integrante.nome_completo}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {integrante.status_hierarquia}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant={integrante.participante ? "outline" : "default"}
                    className={
                      integrante.participante ? "text-destructive" : ""
                    }
                    disabled={salvando}
                    onClick={() => alterarParticipacao(integrante)}
                  >
                    {integrante.participante ? "Remover" : "Adicionar"}
                  </Button>
                </div>
              ))}

              {integrantesFiltrados.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum integrante encontrado.
                </p>
              )}
            </div>
          )}

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}

          <Button
            variant="outline"
            disabled={salvando || carregandoParticipantes}
            onClick={fecharModal}
          >
            Fechar
          </Button>
        </DialogContent>
      </Dialog>

      {/* =====================================
                CONFIRMAÇÃO DE AÇÕES ADMINISTRATIVAS
            ====================================== */}

      <AlertDialog
        open={confirmando}
        onOpenChange={(aberto) => {
          if (!aberto) fecharModal();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {modal === "aprovar"
                ? "Aprovar evento?"
                : modal === "despublicar"
                  ? "Despublicar evento?"
                  : "Excluir evento definitivamente?"}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {eventoSelecionado?.titulo}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <p className="text-sm text-muted-foreground">
            {modal === "aprovar"
              ? "O evento ficará disponível na linha do tempo pública."
              : modal === "despublicar"
                ? "O evento será retirado da página pública, mas continuará cadastrado."
                : "O evento e seus vínculos de participação serão excluídos definitivamente. Os moradores permanecerão cadastrados."}
          </p>

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>

            <Button
              variant={modal === "excluir" ? "destructive" : "default"}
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
