import { useEffect, useState } from "react";

import type { FormEvent } from "react";

import {
  BedDouble,
  Plus,
  Pencil,
  Trash2,
  Users,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface Quarto {
  id_quarto: number;

  nome_identificador: string;

  capacidade_maxima: number;

  descricao: string | null;

  comodidades: string | null;

  ocupantes: number | string;

  vagas_disponiveis: number | string;
}

interface Morador {
  id_morador: number;

  nome_completo: string;

  apelido: string;

  status_hierarquia: string;
}

interface Formulario {
  nome_identificador: string;

  capacidade_maxima: string;

  descricao: string;

  comodidades: string;
}

const formularioInicial: Formulario = {
  nome_identificador: "",

  capacidade_maxima: "1",

  descricao: "",

  comodidades: "",
};

// =====================================================
// COMPONENTE DE GERENCIAMENTO DE QUARTOS
// =====================================================

export const GestaoQuartos = () => {
  // Dados dos quartos

  const [quartos, setQuartos] = useState<Quarto[]>([]);

  const [carregando, setCarregando] = useState(true);

  const [erroLista, setErroLista] = useState("");

  // Controle do formulário

  const [formulario, setFormulario] = useState<Formulario>(formularioInicial);

  const [formularioAberto, setFormularioAberto] = useState(false);

  const [quartoEditando, setQuartoEditando] = useState<Quarto | null>(null);

  // Controle da exclusão

  const [quartoExcluir, setQuartoExcluir] = useState<Quarto | null>(null);

  // Controle da consulta de moradores

  const [quartoOcupantes, setQuartoOcupantes] = useState<Quarto | null>(null);

  const [moradores, setMoradores] = useState<Morador[]>([]);

  const [carregandoMoradores, setCarregandoMoradores] = useState(false);

  const [erroMoradores, setErroMoradores] = useState("");

  // Mensagens e estados das operações

  const [salvando, setSalvando] = useState(false);

  const [excluindo, setExcluindo] = useState(false);

  const [sucesso, setSucesso] = useState("");

  const [erro, setErro] = useState("");

  const [erroFormulario, setErroFormulario] = useState("");

  const [erroExclusao, setErroExclusao] = useState("");

  // =====================================================
  // CONSULTAR TODOS OS QUARTOS
  // =====================================================

  async function buscarQuartos() {
    setCarregando(true);

    setErroLista("");

    try {
      const resposta = await fetch("/api/gestao/quartos", {
        credentials: "include",
        cache: "no-store",
      });

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível consultar os quartos.",
        );
      }

      if (!Array.isArray(dados)) {
        throw new Error("Resposta inválida do servidor.");
      }

      setQuartos(dados);
    } catch (erro) {
      setQuartos([]);

      setErroLista(
        erro instanceof Error ? erro.message : "Erro ao consultar quartos.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarQuartos();
  }, []);

  // =====================================================
  // ABRIR FORMULÁRIO DE CADASTRO
  // =====================================================

  function abrirCadastro() {
    setQuartoEditando(null);

    setFormulario(formularioInicial);

    setErroFormulario("");

    setSucesso("");

    setErro("");

    setFormularioAberto(true);
  }

  // =====================================================
  // ABRIR FORMULÁRIO DE EDIÇÃO
  // =====================================================

  function abrirEdicao(quarto: Quarto) {
    setQuartoEditando(quarto);

    setFormulario({
      nome_identificador: quarto.nome_identificador,

      capacidade_maxima: String(quarto.capacidade_maxima),

      descricao: quarto.descricao || "",

      comodidades: quarto.comodidades || "",
    });

    setErroFormulario("");

    setSucesso("");

    setErro("");

    setFormularioAberto(true);
  }

  // =====================================================
  // ATUALIZAR CAMPOS DO FORMULÁRIO
  // =====================================================

  function atualizarCampo(campo: keyof Formulario, valor: string) {
    setFormulario((anterior) => ({
      ...anterior,

      [campo]: valor,
    }));

    setErroFormulario("");
  }

  // =====================================================
  // CADASTRAR OU EDITAR UM QUARTO
  // =====================================================

  async function salvarQuarto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (salvando) {
      return;
    }

    setErroFormulario("");

    setSucesso("");

    setErro("");

    const capacidade = Number(formulario.capacidade_maxima);

    // Validação dos campos

    if (!formulario.nome_identificador.trim()) {
      setErroFormulario("Informe o nome do quarto.");

      return;
    }

    if (
      !Number.isInteger(capacidade) ||
      capacidade <= 0 ||
      capacidade > 2147483647
    ) {
      setErroFormulario("Informe uma capacidade válida.");

      return;
    }

    // Validação da capacidade durante a edição

    if (quartoEditando && capacidade < Number(quartoEditando.ocupantes)) {
      setErroFormulario(
        "A capacidade não pode ser inferior " + "à quantidade de ocupantes.",
      );

      return;
    }

    setSalvando(true);

    try {
      const dados = {
        nome_identificador: formulario.nome_identificador.trim(),

        capacidade_maxima: capacidade,

        descricao: formulario.descricao.trim() || null,

        comodidades: formulario.comodidades.trim() || null,
      };

      // Define se a operação será cadastro ou edição

      const url = quartoEditando
        ? `/api/gestao/quartos/${quartoEditando.id_quarto}`
        : "/api/gestao/quartos";

      const metodo = quartoEditando ? "PUT" : "POST";

      const resposta = await fetch(url, {
        method: metodo,

        credentials: "include",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(dados),
      });

      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || "Não foi possível salvar o quarto.",
        );
      }

      setSucesso(resultado.mensagem || "Quarto salvo com sucesso!");

      setFormularioAberto(false);

      setFormulario(formularioInicial);

      setQuartoEditando(null);

      // Atualiza os dados após a operação

      await buscarQuartos();
    } catch (erro) {
      setErroFormulario(
        erro instanceof Error ? erro.message : "Erro ao salvar quarto.",
      );
    } finally {
      setSalvando(false);
    }
  }

  // =====================================================
  // EXCLUIR UM QUARTO
  // =====================================================

  async function excluirQuarto() {
    if (!quartoExcluir || excluindo) {
      return;
    }

    setExcluindo(true);

    setErroExclusao("");

    setErro("");

    setSucesso("");

    try {
      const resposta = await fetch(
        `/api/gestao/quartos/${quartoExcluir.id_quarto}`,

        {
          method: "DELETE",

          credentials: "include",
        },
      );

      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || "Não foi possível excluir o quarto.",
        );
      }

      setSucesso(resultado.mensagem || "Quarto excluído com sucesso!");

      setQuartoExcluir(null);

      await buscarQuartos();
    } catch (erro) {
      setErroExclusao(
        erro instanceof Error ? erro.message : "Erro ao excluir quarto.",
      );
    } finally {
      setExcluindo(false);
    }
  }

  // =====================================================
  // CONSULTAR MORADORES DE UM QUARTO
  // =====================================================

  async function consultarMoradores(quarto: Quarto) {
    setQuartoOcupantes(quarto);

    setMoradores([]);

    setErroMoradores("");

    setCarregandoMoradores(true);

    try {
      const resposta = await fetch(
        `/api/gestao/quartos/${quarto.id_quarto}/moradores`,

        {
          credentials: "include",

          cache: "no-store",
        },
      );

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok || !Array.isArray(dados)) {
        throw new Error(
          dados?.mensagem || "Não foi possível consultar os moradores.",
        );
      }

      setMoradores(dados);
    } catch (erro) {
      setErroMoradores(
        erro instanceof Error ? erro.message : "Erro ao consultar moradores.",
      );
    } finally {
      setCarregandoMoradores(false);
    }
  }

  // =====================================================
  // CALCULAR OS TOTAIS
  // =====================================================

  const totalQuartos = quartos.length;

  const capacidadeTotal = quartos.reduce(
    (total, quarto) => total + Number(quarto.capacidade_maxima),

    0,
  );

  const totalOcupantes = quartos.reduce(
    (total, quarto) => total + Number(quarto.ocupantes),

    0,
  );

  const totalVagas = quartos.reduce(
    (total, quarto) => total + Math.max(0, Number(quarto.vagas_disponiveis)),

    0,
  );

  // =====================================================
  // INTERFACE DO MÓDULO
  // =====================================================

  return (
    <div className="space-y-8">
      {/* Cabeçalho do módulo */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Gerenciamento de quartos</h2>

          <p className="text-sm text-muted-foreground mt-1">
            Controle a estrutura e as vagas da república.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={buscarQuartos}
            disabled={carregando}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>

          <Button onClick={abrirCadastro}>
            <Plus className="w-4 h-4 mr-2" />
            Novo quarto
          </Button>
        </div>
      </div>

      {/* Mensagem de sucesso */}

      {sucesso && (
        <div
          role="status"
          className="flex items-center gap-3 p-4 rounded-lg bg-green-500/10 border border-green-500/30 text-green-500"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />

          {sucesso}
        </div>
      )}

      {/* Mensagem de erro */}

      {erro && (
        <div
          role="alert"
          className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />

          {erro}
        </div>
      )}

      {/* Indicadores resumidos */}

      {!carregando && !erroLista && (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { titulo: "Quartos", valor: totalQuartos },
            { titulo: "Capacidade", valor: capacidadeTotal },
            { titulo: "Ocupantes", valor: totalOcupantes },
            { titulo: "Vagas livres", valor: totalVagas },
          ].map((item) => (
            <Card key={item.titulo}>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground">{item.titulo}</p>

                <p
                  className={`text-3xl font-bold mt-2 ${
                    item.titulo === "Vagas livres"
                      ? "text-green-500"
                      : "text-primary"
                  }`}
                >
                  {item.valor}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Carregamento */}

      {carregando && (
        <div className="py-16 flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />

          <p className="text-muted-foreground">Consultando quartos...</p>
        </div>
      )}

      {/* Erro na consulta */}

      {erroLista && (
        <div className="text-center py-12 space-y-4">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto" />

          <p className="text-muted-foreground">{erroLista}</p>

          <Button onClick={buscarQuartos}>Tentar novamente</Button>
        </div>
      )}

      {/* Nenhum quarto cadastrado */}

      {!carregando && !erroLista && quartos.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <BedDouble className="w-12 h-12 text-primary mx-auto" />

            <p className="text-muted-foreground">Nenhum quarto cadastrado.</p>

            <Button onClick={abrirCadastro}>Cadastrar primeiro quarto</Button>
          </CardContent>
        </Card>
      )}

      {/* Lista de quartos */}

      {!carregando && !erroLista && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {quartos.map((quarto) => {
            const ocupantes = Number(quarto.ocupantes);

            const vagas = Number(quarto.vagas_disponiveis);

            const porcentagem = Math.min(
              100,

              (ocupantes / quarto.capacidade_maxima) * 100,
            );

            return (
              <Card
                key={quarto.id_quarto}
                className="border-2 hover:border-primary/40 transition-colors"
              >
                <CardContent className="p-6 space-y-5">
                  {/* Nome do quarto */}

                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-3 rounded-xl">
                      <BedDouble className="w-7 h-7 text-primary" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-xl font-bold break-words">
                        {quarto.nome_identificador}
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        Quarto #{quarto.id_quarto}
                      </p>
                    </div>
                  </div>

                  {/* Disponibilidade */}

                  <Badge
                    className={
                      vagas < 0
                        ? "bg-destructive text-destructive-foreground"
                        : vagas > 0
                          ? "bg-green-600 text-white hover:bg-green-700"
                          : "bg-muted text-muted-foreground"
                    }
                  >
                    {vagas < 0
                      ? "Capacidade excedida"
                      : vagas > 0
                        ? `${vagas} vaga(s) disponível(is)`
                        : "Sem vagas"}
                  </Badge>

                  {/* Barra de ocupação */}

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Ocupação</span>

                      <span className="font-semibold">
                        {ocupantes} / {quarto.capacidade_maxima}
                      </span>
                    </div>

                    <div className="h-3 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{
                          width: `${porcentagem}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Descrição */}

                  <div>
                    <h4 className="font-semibold text-sm mb-1">Descrição</h4>

                    <p className="text-sm text-muted-foreground break-words">
                      {quarto.descricao || "Sem descrição cadastrada."}
                    </p>
                  </div>

                  {/* Comodidades */}

                  <div>
                    <h4 className="font-semibold text-sm mb-1">Comodidades</h4>

                    <p className="text-sm text-muted-foreground break-words">
                      {quarto.comodidades || "Não informadas."}
                    </p>
                  </div>

                  {/* Botões administrativos */}

                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => consultarMoradores(quarto)}
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Moradores
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => abrirEdicao(quarto)}
                    >
                      <Pencil className="w-4 h-4 mr-2" />
                      Editar
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={ocupantes > 0}
                      title={
                        ocupantes > 0
                          ? "Quarto possui moradores vinculados"
                          : "Excluir quarto"
                      }
                      onClick={() => {
                        setErroExclusao("");

                        setQuartoExcluir(quarto);
                      }}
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
                MODAL DE CADASTRO E EDIÇÃO
            ====================================== */}

      <Dialog
        open={formularioAberto}
        onOpenChange={(aberto) => {
          if (!salvando) {
            setFormularioAberto(aberto);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {quartoEditando ? "Editar quarto" : "Cadastrar novo quarto"}
            </DialogTitle>

            <DialogDescription>
              Informe os dados da estrutura do quarto.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={salvarQuarto} className="space-y-5">
            {/* Nome */}

            <div className="space-y-2">
              <Label htmlFor="nome-quarto">Nome do quarto *</Label>

              <Input
                id="nome-quarto"
                value={formulario.nome_identificador}
                onChange={(e) =>
                  atualizarCampo("nome_identificador", e.target.value)
                }
                placeholder="Ex.: Suíte 03"
                maxLength={100}
                required
                disabled={salvando}
              />
            </div>

            {/* Capacidade */}

            <div className="space-y-2">
              <Label htmlFor="capacidade-quarto">Capacidade máxima *</Label>

              <Input
                id="capacidade-quarto"
                type="number"
                min={
                  quartoEditando
                    ? Math.max(1, Number(quartoEditando.ocupantes))
                    : 1
                }
                max={2147483647}
                step={1}
                value={formulario.capacidade_maxima}
                onChange={(e) =>
                  atualizarCampo("capacidade_maxima", e.target.value)
                }
                required
                disabled={salvando}
              />

              {quartoEditando && (
                <p className="text-xs text-muted-foreground">
                  Ocupação atual: {quartoEditando.ocupantes} morador(es).
                </p>
              )}
            </div>

            {/* Descrição */}

            <div className="space-y-2">
              <Label htmlFor="descricao-quarto">Descrição</Label>

              <Textarea
                id="descricao-quarto"
                value={formulario.descricao}
                onChange={(e) => atualizarCampo("descricao", e.target.value)}
                placeholder="Descreva o quarto..."
                maxLength={500}
                rows={3}
                disabled={salvando}
              />
            </div>

            {/* Comodidades */}

            <div className="space-y-2">
              <Label htmlFor="comodidades-quarto">Comodidades</Label>

              <Textarea
                id="comodidades-quarto"
                value={formulario.comodidades}
                onChange={(e) => atualizarCampo("comodidades", e.target.value)}
                placeholder="Ex.: Cama, guarda-roupa, mesa de estudo"
                maxLength={500}
                rows={3}
                disabled={salvando}
              />
            </div>

            {/* Erro do formulário */}

            {erroFormulario && (
              <p role="alert" className="text-sm text-destructive">
                {erroFormulario}
              </p>
            )}

            {/* Botões */}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={salvando}
                onClick={() => setFormularioAberto(false)}
              >
                Cancelar
              </Button>

              <Button type="submit" disabled={salvando}>
                {salvando ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}

                {salvando ? "Salvando..." : "Salvar quarto"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =====================================
                MODAL DE CONFIRMAÇÃO DE EXCLUSÃO
            ====================================== */}

      <AlertDialog
        open={!!quartoExcluir}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindo) {
            setQuartoExcluir(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir quarto?</AlertDialogTitle>

            <AlertDialogDescription>
              Deseja realmente excluir o quarto{" "}
              <strong>{quartoExcluir?.nome_identificador}</strong>? Essa ação
              não poderá ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {erroExclusao && (
            <p role="alert" className="text-sm text-destructive">
              {erroExclusao}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>

            <Button
              variant="destructive"
              disabled={excluindo}
              onClick={excluirQuarto}
            >
              {excluindo ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* =====================================
                MODAL DE MORADORES DO QUARTO
            ====================================== */}

      <Dialog
        open={!!quartoOcupantes}
        onOpenChange={(aberto) => {
          if (!aberto && !carregandoMoradores) {
            setQuartoOcupantes(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Moradores — {quartoOcupantes?.nome_identificador}
            </DialogTitle>

            <DialogDescription>
              Integrantes atualmente vinculados ao quarto.
            </DialogDescription>
          </DialogHeader>

          {carregandoMoradores && (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {erroMoradores && (
            <p className="text-sm text-destructive">{erroMoradores}</p>
          )}

          {!carregandoMoradores && !erroMoradores && moradores.length === 0 && (
            <p className="text-muted-foreground text-center py-6">
              Nenhum morador ocupa este quarto.
            </p>
          )}

          {!carregandoMoradores && !erroMoradores && (
            <div className="space-y-3">
              {moradores.map((morador) => (
                <div
                  key={morador.id_morador}
                  className="flex items-center gap-3 border border-border rounded-lg p-4"
                >
                  <Users className="w-5 h-5 text-primary shrink-0" />

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold break-words">
                      {morador.apelido}
                    </p>

                    <p className="text-sm text-muted-foreground break-words">
                      {morador.nome_completo}
                    </p>
                  </div>

                  <Badge variant="secondary">{morador.status_hierarquia}</Badge>
                </div>
              ))}
            </div>
          )}

          <Button
            variant="outline"
            disabled={carregandoMoradores}
            onClick={() => setQuartoOcupantes(null)}
          >
            Fechar
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};
