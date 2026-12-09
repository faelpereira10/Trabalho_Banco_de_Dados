import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Users,
  UserRound,
  BedDouble,
  ClipboardList,
  CalendarDays,
  Phone,
  MessageCircle,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  Save,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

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

// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface Interessado {
  id_interessado: number;
  nome_interessado: string;
  curso_pretendido: string;
  telefone_whatsapp: string;
  data_interesse: string | null;
  observacao: string | null;
  id_quarto_desejado: number | null;
  quarto_desejado: string | null;
}

interface Quarto {
  id_quarto: number;
  nome_identificador: string;
  vagas_disponiveis: number | string;
}

interface Formulario {
  nome_interessado: string;
  curso_pretendido: string;
  telefone_whatsapp: string;
  observacao: string;
  id_quarto_desejado: string;
}

type Modal = "edicao" | "exclusao" | null;

const formularioInicial: Formulario = {
  nome_interessado: "",
  curso_pretendido: "",
  telefone_whatsapp: "",
  observacao: "",
  id_quarto_desejado: "",
};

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
// FORMATAR TELEFONE
// =====================================================

function formatarTelefone(telefone: string) {
  let numero = telefone.replace(/\D/g, "");

  // Remove o código do Brasil para exibição

  if (
    numero.startsWith("55") &&
    (numero.length === 12 || numero.length === 13)
  ) {
    numero = numero.substring(2);
  }

  if (numero.length === 11) {
    return (
      `(${numero.slice(0, 2)}) ` + `${numero.slice(2, 7)}-${numero.slice(7)}`
    );
  }

  if (numero.length === 10) {
    return (
      `(${numero.slice(0, 2)}) ` + `${numero.slice(2, 6)}-${numero.slice(6)}`
    );
  }

  return telefone;
}

// =====================================================
// GERAR LINK DO WHATSAPP
// =====================================================

function gerarLinkWhatsApp(interessado: Interessado) {
  let telefone = interessado.telefone_whatsapp.replace(/\D/g, "");

  // Adiciona o código do Brasil quando necessário

  if (telefone.length === 10 || telefone.length === 11) {
    telefone = `55${telefone}`;
  }

  if (!/^55\d{10,11}$/.test(telefone)) {
    return null;
  }

  const mensagem =
    `Olá, ${interessado.nome_interessado}! Tudo bem?\n\n` +
    "Somos da República DuBodi. " +
    "Recebemos seu interesse em conhecer nossa casa " +
    "e gostaríamos de conversar sobre as vagas disponíveis.";

  return `https://wa.me/${telefone}` + `?text=${encodeURIComponent(mensagem)}`;
}

// =====================================================
// COMPONENTE DE GERENCIAMENTO
// =====================================================

export const GestaoInteressados = () => {
  const [interessados, setInteressados] = useState<Interessado[]>([]);

  const [quartos, setQuartos] = useState<Quarto[]>([]);

  const [busca, setBusca] = useState("");

  const [filtroQuarto, setFiltroQuarto] = useState("todos");

  const [modal, setModal] = useState<Modal>(null);

  const [selecionado, setSelecionado] = useState<Interessado | null>(null);

  const [formulario, setFormulario] = useState<Formulario>(formularioInicial);

  const [carregando, setCarregando] = useState(true);

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  const [erroModal, setErroModal] = useState("");

  const [sucesso, setSucesso] = useState("");

  // =====================================================
  // CONSULTAR INTERESSADOS E QUARTOS
  // =====================================================

  async function buscarDados() {
    setCarregando(true);
    setErro("");

    try {
      const [dadosInteressados, dadosQuartos] = await Promise.all([
        requisicao("/api/gestao/interessados"),

        requisicao("/api/quartos"),
      ]);

      if (!Array.isArray(dadosInteressados) || !Array.isArray(dadosQuartos)) {
        throw new Error("Resposta inválida do servidor.");
      }

      setInteressados(dadosInteressados);

      setQuartos(dadosQuartos);
    } catch (erro) {
      setInteressados([]);
      setQuartos([]);

      setErro(
        erro instanceof Error
          ? erro.message
          : "Erro ao consultar os interessados.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarDados();
  }, []);

  // =====================================================
  // ABRIR MODAL DE EDIÇÃO
  // =====================================================

  function abrirEdicao(interessado: Interessado) {
    setSelecionado(interessado);

    setFormulario({
      nome_interessado: interessado.nome_interessado,

      curso_pretendido: interessado.curso_pretendido,

      telefone_whatsapp: formatarTelefone(interessado.telefone_whatsapp),

      observacao: interessado.observacao || "",

      id_quarto_desejado:
        interessado.id_quarto_desejado != null
          ? String(interessado.id_quarto_desejado)
          : "",
    });

    setErroModal("");
    setSucesso("");
    setModal("edicao");
  }

  // =====================================================
  // ABRIR MODAL DE EXCLUSÃO
  // =====================================================

  function abrirExclusao(interessado: Interessado) {
    setSelecionado(interessado);
    setErroModal("");
    setSucesso("");
    setModal("exclusao");
  }

  // =====================================================
  // FECHAR MODAL
  // =====================================================

  function fecharModal() {
    if (salvando) {
      return;
    }

    setModal(null);
    setSelecionado(null);
    setErroModal("");
  }

  // =====================================================
  // ATUALIZAR CAMPOS DO FORMULÁRIO
  // =====================================================

  function atualizarCampo(campo: keyof Formulario, valor: string) {
    setFormulario((anterior) => ({
      ...anterior,

      [campo]: valor,
    }));

    setErroModal("");
  }

  // =====================================================
  // EXECUTAR OPERAÇÕES ADMINISTRATIVAS
  // =====================================================

  async function executarOperacao(metodo: "PUT" | "DELETE", dados?: object) {
    if (!selecionado || salvando) {
      return;
    }

    setSalvando(true);
    setErroModal("");
    setSucesso("");

    try {
      const resultado = await requisicao(
        `/api/gestao/interessados/${selecionado.id_interessado}`,

        {
          method: metodo,

          ...(dados !== undefined
            ? {
                headers: {
                  "Content-Type": "application/json",
                },

                body: JSON.stringify(dados),
              }
            : {}),
        },
      );

      setSucesso(resultado.mensagem || "Operação realizada com sucesso!");

      setModal(null);
      setSelecionado(null);

      await buscarDados();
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
  // SALVAR EDIÇÃO
  // =====================================================

  async function salvarInteressado(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !formulario.nome_interessado.trim() ||
      !formulario.curso_pretendido.trim() ||
      !formulario.telefone_whatsapp.trim()
    ) {
      setErroModal("Preencha todos os campos obrigatórios.");

      return;
    }

    await executarOperacao("PUT", {
      nome_interessado: formulario.nome_interessado.trim(),

      curso_pretendido: formulario.curso_pretendido.trim(),

      telefone_whatsapp: formulario.telefone_whatsapp.trim(),

      observacao: formulario.observacao.trim() || null,

      id_quarto_desejado: formulario.id_quarto_desejado
        ? Number(formulario.id_quarto_desejado)
        : null,
    });
  }

  // =====================================================
  // EXCLUIR INTERESSADO
  // =====================================================

  async function excluirInteressado() {
    await executarOperacao("DELETE");
  }

  // =====================================================
  // INDICADORES
  // =====================================================

  const comPreferencia = interessados.filter(
    (interessado) => interessado.id_quarto_desejado !== null,
  ).length;

  const totalVagas = quartos.reduce(
    (total, quarto) => total + Math.max(0, Number(quarto.vagas_disponiveis)),

    0,
  );

  // =====================================================
  // PESQUISA E FILTROS
  // =====================================================

  const interessadosFiltrados = interessados.filter((interessado) => {
    if (
      filtroQuarto === "sem-preferencia" &&
      interessado.id_quarto_desejado !== null
    ) {
      return false;
    }

    if (
      filtroQuarto !== "todos" &&
      filtroQuarto !== "sem-preferencia" &&
      String(interessado.id_quarto_desejado) !== filtroQuarto
    ) {
      return false;
    }

    const texto = [
      interessado.nome_interessado,
      interessado.curso_pretendido,
      interessado.telefone_whatsapp,
      formatarTelefone(interessado.telefone_whatsapp),
      interessado.quarto_desejado || "",
      interessado.observacao || "",
    ]
      .join(" ")
      .toLowerCase();

    return texto.includes(busca.trim().toLowerCase());
  });

  const selectClass =
    "flex h-10 w-full rounded-md border " +
    "border-input bg-background px-3 py-2 text-sm " +
    "focus:outline-none focus:ring-2 focus:ring-primary";

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Gerenciamento de interessados</h2>

          <p className="text-sm text-muted-foreground">
            Acompanhe as solicitações de visita à DuBodi.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={carregando || salvando}
          onClick={buscarDados}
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
              titulo: "Interessados",
              valor: interessados.length,
              icon: Users,
              cor: "text-primary",
            },

            {
              titulo: "Com preferência",
              valor: comPreferencia,
              icon: ClipboardList,
              cor: "text-primary",
            },

            {
              titulo: "Vagas disponíveis",
              valor: totalVagas,
              icon: BedDouble,
              cor: "text-green-500",
            },
          ].map((item) => (
            <Card key={item.titulo}>
              <CardContent className="p-5">
                <item.icon className={`w-6 h-6 mb-3 ${item.cor}`} />

                <p className={`text-3xl font-bold ${item.cor}`}>{item.valor}</p>

                <p className="text-sm text-muted-foreground">{item.titulo}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pesquisa e filtro */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          placeholder="Buscar por nome, curso ou telefone..."
          aria-label="Buscar interessados"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />

        <select
          className={selectClass}
          aria-label="Filtrar por quarto"
          value={filtroQuarto}
          onChange={(e) => setFiltroQuarto(e.target.value)}
        >
          <option value="todos">Todos os quartos</option>

          <option value="sem-preferencia">Sem preferência</option>

          {quartos.map((quarto) => (
            <option key={quarto.id_quarto} value={quarto.id_quarto}>
              {quarto.nome_identificador}
            </option>
          ))}
        </select>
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

          <Button onClick={buscarDados}>Tentar novamente</Button>
        </div>
      )}

      {/* Nenhum resultado */}

      {!carregando && !erro && interessadosFiltrados.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <ClipboardList className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />

            <p className="text-muted-foreground">
              Nenhum interessado encontrado.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Lista de interessados */}

      {!carregando && !erro && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {interessadosFiltrados.map((interessado) => {
            const quartoAtual = quartos.find(
              (quarto) => quarto.id_quarto === interessado.id_quarto_desejado,
            );

            const linkWhatsApp = gerarLinkWhatsApp(interessado);

            return (
              <Card
                key={interessado.id_interessado}
                className="border-2 hover:border-primary/40 transition-colors"
              >
                <CardContent className="p-5 space-y-5">
                  {/* Identificação */}

                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <UserRound className="w-6 h-6 text-primary" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold break-words">
                        {interessado.nome_interessado}
                      </h3>

                      <p className="text-sm text-muted-foreground">
                        {interessado.curso_pretendido}
                      </p>
                    </div>
                  </div>

                  {/* Telefone e data */}

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-primary" />

                      {formatarTelefone(interessado.telefone_whatsapp)}
                    </div>

                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="w-4 h-4 text-primary" />
                      Cadastro em {formatarData(interessado.data_interesse)}
                    </div>
                  </div>

                  {/* Quarto desejado */}

                  <div className="p-3 rounded-lg bg-muted/50 flex flex-wrap items-center gap-3">
                    <BedDouble className="w-5 h-5 text-primary" />

                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">
                        Quarto desejado
                      </p>

                      <p className="font-semibold">
                        {interessado.quarto_desejado || "Sem preferência"}
                      </p>
                    </div>

                    {quartoAtual && (
                      <Badge
                        variant="outline"
                        className={
                          Number(quartoAtual.vagas_disponiveis) > 0
                            ? "text-green-500 border-green-500/40"
                            : "text-yellow-500 border-yellow-500/40"
                        }
                      >
                        {Number(quartoAtual.vagas_disponiveis) > 0
                          ? "Com vagas"
                          : "Lotado"}
                      </Badge>
                    )}
                  </div>

                  {/* Observação */}

                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Observação</p>

                    <p className="text-sm text-muted-foreground whitespace-pre-line break-words">
                      {interessado.observacao ||
                        "Nenhuma observação informada."}
                    </p>
                  </div>

                  {/* Ações administrativas */}

                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    {linkWhatsApp && (
                      <Button
                        asChild
                        size="sm"
                        className="bg-green-600 text-white hover:bg-green-700"
                      >
                        <a
                          href={linkWhatsApp}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="w-4 h-4 mr-2" />
                          WhatsApp
                        </a>
                      </Button>
                    )}

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={salvando}
                      onClick={() => abrirEdicao(interessado)}
                    >
                      <Pencil className="w-4 h-4 mr-2" />
                      Editar
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={salvando}
                      onClick={() => abrirExclusao(interessado)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Excluir
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* =====================================
                MODAL DE EDIÇÃO
            ====================================== */}

      <Dialog
        open={modal === "edicao"}
        onOpenChange={(aberto) => {
          if (!aberto) fecharModal();
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar interessado</DialogTitle>

            <DialogDescription>
              Atualize os dados do registro de interesse.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={salvarInteressado} className="space-y-5">
            {/* Nome */}

            <div className="space-y-2">
              <Label htmlFor="interessado-nome">Nome completo *</Label>

              <Input
                id="interessado-nome"
                value={formulario.nome_interessado}
                maxLength={150}
                required
                disabled={salvando}
                onChange={(e) =>
                  atualizarCampo("nome_interessado", e.target.value)
                }
              />
            </div>

            {/* Curso */}

            <div className="space-y-2">
              <Label htmlFor="interessado-curso">Curso pretendido *</Label>

              <Input
                id="interessado-curso"
                value={formulario.curso_pretendido}
                maxLength={100}
                required
                disabled={salvando}
                onChange={(e) =>
                  atualizarCampo("curso_pretendido", e.target.value)
                }
              />
            </div>

            {/* Telefone */}

            <div className="space-y-2">
              <Label htmlFor="interessado-telefone">WhatsApp com DDD *</Label>

              <Input
                id="interessado-telefone"
                type="tel"
                value={formulario.telefone_whatsapp}
                maxLength={20}
                required
                disabled={salvando}
                placeholder="(31) 99999-9999"
                onChange={(e) =>
                  atualizarCampo("telefone_whatsapp", e.target.value)
                }
              />
            </div>

            {/* Quarto */}

            <div className="space-y-2">
              <Label htmlFor="interessado-quarto">Quarto desejado</Label>

              <select
                id="interessado-quarto"
                className={selectClass}
                value={formulario.id_quarto_desejado}
                disabled={salvando}
                onChange={(e) =>
                  atualizarCampo("id_quarto_desejado", e.target.value)
                }
              >
                <option value="">Sem preferência</option>

                {quartos.map((quarto) => (
                  <option
                    key={quarto.id_quarto}
                    value={quarto.id_quarto}
                    disabled={
                      Number(quarto.vagas_disponiveis) <= 0 &&
                      quarto.id_quarto !== selecionado?.id_quarto_desejado
                    }
                  >
                    {quarto.nome_identificador}

                    {" — "}

                    {Number(quarto.vagas_disponiveis) > 0
                      ? `${quarto.vagas_disponiveis} vaga(s)`
                      : "Lotado"}
                  </option>
                ))}
              </select>

              <p className="text-xs text-muted-foreground">
                A preferência por um quarto não representa uma reserva de vaga.
              </p>
            </div>

            {/* Observação */}

            <div className="space-y-2">
              <Label htmlFor="interessado-observacao">Observação</Label>

              <Textarea
                id="interessado-observacao"
                rows={4}
                maxLength={500}
                value={formulario.observacao}
                disabled={salvando}
                onChange={(e) => atualizarCampo("observacao", e.target.value)}
              />

              <p className="text-xs text-muted-foreground text-right">
                {formulario.observacao.length}/500
              </p>
            </div>

            {erroModal && (
              <p role="alert" className="text-sm text-destructive">
                {erroModal}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={salvando}
                onClick={fecharModal}
              >
                Cancelar
              </Button>

              <Button type="submit" disabled={salvando}>
                {salvando ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}

                {salvando ? "Salvando..." : "Salvar alterações"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =====================================
                MODAL DE EXCLUSÃO
            ====================================== */}

      <AlertDialog
        open={modal === "exclusao"}
        onOpenChange={(aberto) => {
          if (!aberto) fecharModal();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir interessado?</AlertDialogTitle>

            <AlertDialogDescription>
              Deseja excluir definitivamente o registro de{" "}
              <strong>{selecionado?.nome_interessado}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="p-4 rounded-lg border border-border space-y-2">
            <p className="text-sm">{selecionado?.curso_pretendido}</p>

            <p className="text-sm text-muted-foreground">
              {selecionado?.telefone_whatsapp}
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            Essa ação removerá o registro de interesse e não poderá ser
            desfeita. Nenhuma vaga ou cadastro de morador será alterado.
          </p>

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>

            <Button
              variant="destructive"
              disabled={salvando}
              onClick={excluirInteressado}
            >
              {salvando ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
