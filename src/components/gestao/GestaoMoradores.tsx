import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { FormEvent } from "react";

import {
  Users,
  UserRound,
  UserRoundPlus,
  Pencil,
  ArrowRightLeft,
  CalendarDays,
  BedDouble,
  Search,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Save,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  AlertDialogCancel
} from "@/components/ui/alert-dialog";


// =====================================================
// TIPOS DOS DADOS
// =====================================================

type Hierarquia = "Calouro" | "Semi Bixo" | "Morador" | "Decano" | "Ex-morador";

const ordemHierarquias: Hierarquia[] = [ "Calouro", "Semi Bixo", "Morador", "Decano", "Ex-morador" ];

interface Morador {
  id_morador: number;

  nome_completo: string;

  apelido: string;
 
  curso: string;

  ano_ingresso: number;

  ano_saida: number | null;

  data_aceitacao: string | null;

  foto_url: string | null;

  status_hierarquia: Hierarquia;

  periodo_ingresso: string | null;

  instituicao: string | null;

  cidade_origem: string | null;

  id_quarto: number | null;

  nome_quarto: string | null;
}

interface Quarto {
  id_quarto: number;

  nome_identificador: string;

  capacidade_maxima: number;

  ocupantes: number | string;

  vagas_disponiveis: number | string;
}

interface Formulario {
  nome_completo: string;

  apelido: string;

  curso: string;

  ano_ingresso: string;

  foto_url: string;

  periodo_ingresso: string;

  instituicao: string;

  cidade_origem: string;

  id_quarto: string;
}

type Modal =
  | "cadastro"
  | "edicao"
  | "transferencia"
  | "aceitacao"
  | "exclusao"
  | "hierarquia"
  | null;

const formularioInicial: Formulario = {
  nome_completo: "",

  apelido: "",

  curso: "",

  ano_ingresso: String(new Date().getFullYear()),

  foto_url: "",

  periodo_ingresso: "",

  instituicao: "UFOP",

  cidade_origem: "",

  id_quarto: "",
};

// =====================================================
// CORES DAS HIERARQUIAS
// =====================================================

const coresHierarquia: Record<Hierarquia, string> = {
  Decano: "bg-yellow-500 text-black hover:bg-yellow-500",

  Morador: "bg-primary text-primary-foreground",

  "Semi Bixo": "bg-orange-500 text-white hover:bg-orange-500",

  Calouro: "bg-blue-600 text-white hover:bg-blue-600",

  "Ex-morador": "bg-muted text-muted-foreground",
};

// =====================================================
// FUNÇÃO AUXILIAR PARA REQUISIÇÕES
// =====================================================

async function requisicao(url: string, opcoes: RequestInit = {}) {
  const resposta = await fetch(url, {
    ...opcoes,

    credentials: "include",

    cache: "no-store",
  });

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new Error(dados?.mensagem || "Não foi possível concluir a operação.");
  }

  if (dados === null) {
    throw new Error("Resposta inválida do servidor.");
  }

  return dados;
}

// =====================================================
// FORMATAR DATA DE ACEITAÇÃO
// =====================================================

function formatarAceitacao(data: string | null) {
  if (!data) {
    return "Não definida";
  }

  const [ano, mes] = data.split("-");

  return `${mes}/${ano}`;
}

// =====================================================
// COMPONENTE DE FOTOGRAFIA
// =====================================================

function FotoMorador({ morador }: { morador: Morador }) {
  const [erroFoto, setErroFoto] = useState(false);

  useEffect(() => {
    setErroFoto(false);
  }, [morador.foto_url]);

  return (
    <div className="w-16 h-16 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0 border-2 border-primary/30">
      {morador.foto_url && !erroFoto ? (
        <img
          src={morador.foto_url}
          alt={morador.apelido}
          className="w-full h-full object-cover"
          onError={() => setErroFoto(true)}
        />
      ) : (
        <UserRound className="w-8 h-8 text-muted-foreground" />
      )}
    </div>
  );
}

// =====================================================
// COMPONENTE DE GERENCIAMENTO
// =====================================================

export const GestaoMoradores = () => {
  const { usuario } = useAuth();

  const [moradores, setMoradores] = useState<Morador[]>([]);

  const [quartos, setQuartos] = useState<Quarto[]>([]);

  // Filtros

  const [busca, setBusca] = useState("");

  const [filtro, setFiltro] = useState<"ativos" | "ex" | "todos">("ativos");

  // Modal selecionado

  const [modal, setModal] = useState<Modal>(null);

  const [moradorSelecionado, setMoradorSelecionado] = useState<Morador | null>(
    null,
  );

  // Formulários

  const [formulario, setFormulario] = useState<Formulario>(formularioInicial);

  const [quartoDestino, setQuartoDestino] = useState("");

  const [dataAceitacao, setDataAceitacao] = useState("");

  // Controle das alterações hierárquicas

  const [direcao, setDirecao] = useState<"promover" | "regredir">("promover");

  const [hierarquiaDestino, setHierarquiaDestino] = useState<Hierarquia | null>(null);

  const [anoSaida, setAnoSaida] = useState(String(new Date().getFullYear()));

  // Carregamento e mensagens

  const [carregando, setCarregando] = useState(true);

  const [salvando, setSalvando] = useState(false);

  const [erroLista, setErroLista] = useState("");

  const [erroModal, setErroModal] = useState("");

  const [sucesso, setSucesso] = useState("");

  // =====================================================
  // CONSULTAR MORADORES E QUARTOS
  // =====================================================

  async function buscarDados() {
    setCarregando(true);

    setErroLista("");

    try {
      const [dadosMoradores, dadosQuartos] = await Promise.all([
        requisicao("/api/gestao/moradores"),

        requisicao("/api/gestao/quartos"),
      ]);

      if (!Array.isArray(dadosMoradores) || !Array.isArray(dadosQuartos)) {
        throw new Error("Resposta inválida do servidor.");
      }

      setMoradores(dadosMoradores);

      setQuartos(dadosQuartos);
    } catch (erro) {
      setMoradores([]);

      setQuartos([]);

      setErroLista(
        erro instanceof Error
          ? erro.message
          : "Não foi possível consultar os dados.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarDados();
  }, []);

  // =====================================================
  // CONSULTAR QUARTOS DISPONÍVEIS
  // =====================================================

  const quartosDisponiveis = quartos.filter(
    (quarto) => Number(quarto.vagas_disponiveis) > 0,
  );

  // =====================================================
  // ABRIR MODAL DE CADASTRO
  // =====================================================

  function abrirCadastro() {
    setMoradorSelecionado(null);

    setFormulario({
      ...formularioInicial,
    });

    setErroModal("");

    setSucesso("");

    setModal("cadastro");
  }

  // =====================================================
  // ABRIR MODAL DE EDIÇÃO
  // =====================================================

  function abrirEdicao(morador: Morador) {
    setMoradorSelecionado(morador);

    setFormulario({
      nome_completo: morador.nome_completo,

      apelido: morador.apelido,

      curso: morador.curso,

      ano_ingresso: String(morador.ano_ingresso),

      foto_url: morador.foto_url || "",

      periodo_ingresso: morador.periodo_ingresso || "",

      instituicao: morador.instituicao || "",

      cidade_origem: morador.cidade_origem || "",

      id_quarto: morador.id_quarto != null ? String(morador.id_quarto) : "",
    });

    setErroModal("");

    setSucesso("");

    setModal("edicao");
  }

  // =====================================================
  // ABRIR MODAL DE TRANSFERÊNCIA
  // =====================================================

  function abrirTransferencia(morador: Morador) {
    setMoradorSelecionado(morador);

    setQuartoDestino("");

    setErroModal("");

    setSucesso("");

    setModal("transferencia");
  }

  // =====================================================
  // ABRIR MODAL DE ACEITAÇÃO
  // =====================================================

  function abrirAceitacao(morador: Morador) {
    setMoradorSelecionado(morador);

    setDataAceitacao(morador.data_aceitacao?.substring(0, 7) || "");

    setErroModal("");

    setSucesso("");

    setModal("aceitacao");
  }

// =====================================================
// ABRIR MODAL DE ALTERAÇÃO HIERÁRQUICA
// =====================================================

function abrirHierarquia(
    morador: Morador,
    acao: "promover" | "regredir"
) {

    const indiceAtual = ordemHierarquias.indexOf(
        morador.status_hierarquia
    );


    if (indiceAtual === -1) {
        return;
    }


    const novoIndice = acao === "promover"

        ? indiceAtual + 1

        : indiceAtual - 1;


    if (
        novoIndice < 0 ||
        novoIndice >= ordemHierarquias.length
    ) {
        return;
    }


    setMoradorSelecionado(morador);

    setDirecao(acao);

    setHierarquiaDestino(
        ordemHierarquias[novoIndice]
    );


    // Limpa os campos adicionais

    setDataAceitacao("");

    setQuartoDestino("");

    setAnoSaida(
        String(new Date().getFullYear())
    );


    setErroModal("");

    setSucesso("");

    setModal("hierarquia");

}


// =====================================================
// SALVAR ALTERAÇÃO HIERÁRQUICA
// =====================================================

async function salvarHierarquia(
    e: FormEvent<HTMLFormElement>
) {

    e.preventDefault();


    if (
        !moradorSelecionado ||
        !hierarquiaDestino ||
        salvando
    ) {
        return;
    }


    const dados: Record<string, unknown> = {

        direcao,

        hierarquia_atual:
            moradorSelecionado.status_hierarquia

    };


    // Calouro para Semi Bixo

    if (
        moradorSelecionado.status_hierarquia === "Calouro" &&
        hierarquiaDestino === "Semi Bixo"
    ) {

        if (!dataAceitacao) {

            setErroModal(
                "Informe o mês e o ano da aceitação."
            );

            return;

        }

        dados.data_aceitacao =
            `${dataAceitacao}-01`;

    }


    // Decano para Ex-morador

    if (hierarquiaDestino === "Ex-morador") {

        const ano = Number(anoSaida);


        if (
            !Number.isInteger(ano) ||
            ano < moradorSelecionado.ano_ingresso ||
            ano > new Date().getFullYear()
        ) {

            setErroModal(
                "Informe um ano de saída válido."
            );

            return;

        }

        dados.ano_saida = ano;

    }


    // Ex-morador para Decano

    if (
        moradorSelecionado.status_hierarquia === "Ex-morador"
    ) {

        if (!quartoDestino) {

            setErroModal(
                "Selecione um quarto disponível."
            );

            return;

        }

        dados.id_quarto = Number(quartoDestino);

    }


    await executarOperacao(

        `/api/gestao/moradores/${moradorSelecionado.id_morador}/hierarquia`,

        "PATCH",

        dados

    );

}


  // =====================================================
  // ABRIR MODAL DE EXCLUSÃO
  // =====================================================

  function abrirExclusao(morador: Morador) {
    if (!usuario?.admin) {
      return;
    }

    setMoradorSelecionado(morador);

    setErroModal("");

    setSucesso("");

    setModal("exclusao");
  }

  // =====================================================
  // EXCLUIR DEFINITIVAMENTE UM MORADOR
  // =====================================================

  async function excluirMorador() {
    if (!usuario?.admin || !moradorSelecionado || salvando) {
      return;
    }

    await executarOperacao(
      `/api/gestao/moradores/${moradorSelecionado.id_morador}`,

      "DELETE",

      {},
    );
  }

  // =====================================================
  // FECHAR MODAL
  // =====================================================

  function fecharModal() {
    if (salvando) {
      return;
    }

    setModal(null);

    setMoradorSelecionado(null);

    setErroModal("");
  }

  // =====================================================
  // ATUALIZAR CAMPOS
  // =====================================================

  function atualizarCampo(campo: keyof Formulario, valor: string) {
    setFormulario((anterior) => ({
      ...anterior,

      [campo]: valor,
    }));

    setErroModal("");
  }

  // =====================================================
  // EXECUTAR OPERAÇÃO ADMINISTRATIVA
  // =====================================================

  async function executarOperacao(
    url: string,
    metodo: string,
    dados: Record<string, unknown>,
  ) {
    if (salvando) {
      return;
    }

    setSalvando(true);

    setErroModal("");

    setSucesso("");

    try {
      const resultado = await requisicao(url, {
        method: metodo,

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(dados),
      });
      // Atualiza a sessão caso o próprio usuário
      // tenha registrado sua saída da república

      if (
          url.endsWith("/hierarquia") &&
          resultado.status_hierarquia === "Ex-morador" &&
          usuario?.id_morador === moradorSelecionado?.id_morador
      ) {

          window.location.assign("/");

          return;

      }
      setSucesso(resultado.mensagem || "Operação realizada com sucesso!");

      setModal(null);

      setMoradorSelecionado(null);

      // Atualiza os moradores e as vagas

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
  // CADASTRAR OU EDITAR MORADOR
  // =====================================================

  async function salvarMorador(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !formulario.nome_completo.trim() ||
      !formulario.apelido.trim() ||
      !formulario.curso.trim()
    ) {
      setErroModal("Preencha todos os campos obrigatórios.");

      return;
    }

    const ano = Number(formulario.ano_ingresso);

    if (
      !Number.isInteger(ano) ||
      ano < 1900 ||
      ano > new Date().getFullYear()
    ) {
      setErroModal("Informe um ano de ingresso válido.");

      return;
    }

    const dados = {
      nome_completo: formulario.nome_completo.trim(),

      apelido: formulario.apelido.trim(),

      curso: formulario.curso.trim(),

      ano_ingresso: ano,

      foto_url: formulario.foto_url.trim() || null,

      periodo_ingresso: formulario.periodo_ingresso.trim() || null,

      instituicao: formulario.instituicao.trim() || null,

      cidade_origem: formulario.cidade_origem.trim() || null,
    };

    // Cadastro de um novo calouro

    if (modal === "cadastro") {
      if (!formulario.id_quarto) {
        setErroModal("Selecione um quarto disponível.");

        return;
      }

      await executarOperacao(
        "/api/gestao/moradores",

        "POST",

        {
          ...dados,

          id_quarto: Number(formulario.id_quarto),
        },
      );

      return;
    }

    // Edição dos dados pessoais

    if (modal === "edicao" && moradorSelecionado) {
      await executarOperacao(
        `/api/gestao/moradores/${moradorSelecionado.id_morador}`,

        "PUT",

        dados,
      );
    }
  }

  // =====================================================
  // TRANSFERIR MORADOR
  // =====================================================

  async function transferirMorador(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!moradorSelecionado || !quartoDestino) {
      setErroModal("Selecione o quarto de destino.");

      return;
    }

    await executarOperacao(
      `/api/gestao/moradores/${moradorSelecionado.id_morador}/quarto`,

      "PATCH",

      {
        id_quarto: Number(quartoDestino),
      },
    );
  }

  // =====================================================
  // ALTERAR DATA DE ACEITAÇÃO
  // =====================================================

  async function salvarAceitacao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!moradorSelecionado || !dataAceitacao) {
      setErroModal("Informe o mês e o ano da aceitação.");

      return;
    }

    await executarOperacao(
      `/api/gestao/moradores/${moradorSelecionado.id_morador}/aceitacao`,

      "PATCH",

      {
        data_aceitacao: `${dataAceitacao}-01`,
      },
    );
  }

  // =====================================================
  // FILTRAR OS MORADORES
  // =====================================================

  const moradoresFiltrados = moradores.filter((morador) => {
    const exMorador = morador.status_hierarquia === "Ex-morador";

    if (filtro === "ativos" && exMorador) {
      return false;
    }

    if (filtro === "ex" && !exMorador) {
      return false;
    }

    const textoBusca = busca.trim().toLowerCase();

    const dados = [
      morador.nome_completo,

      morador.apelido,

      morador.curso,

      morador.status_hierarquia,

      morador.nome_quarto || "",

      morador.cidade_origem || "",
    ]
      .join(" ")
      .toLowerCase();

    return dados.includes(textoBusca);
  });

  // =====================================================
  // INDICADORES
  // =====================================================

  const totalAtivos = moradores.filter(
    (morador) => morador.status_hierarquia !== "Ex-morador",
  ).length;

  const totalExMoradores = moradores.filter(
    (morador) => morador.status_hierarquia === "Ex-morador",
  ).length;

  const totalVagas = quartos.reduce(
    (total, quarto) => total + Math.max(0, Number(quarto.vagas_disponiveis)),

    0,
  );

  // =====================================================
  // CAMPOS DO FORMULÁRIO
  // =====================================================

  const camposTexto: {
    campo: keyof Formulario;
    titulo: string;
    limite: number;
    obrigatorio?: boolean;
    placeholder?: string;
  }[] = [
    {
      campo: "nome_completo",
      titulo: "Nome completo",
      limite: 150,
      obrigatorio: true,
    },

    {
      campo: "apelido",
      titulo: "Apelido",
      limite: 50,
      obrigatorio: true,
    },

    {
      campo: "curso",
      titulo: "Curso",
      limite: 100,
      obrigatorio: true,
    },

    {
      campo: "periodo_ingresso",
      titulo: "Período de ingresso na universidade",
      limite: 10,
      placeholder: "Ex.: 24.2",
    },

    {
      campo: "instituicao",
      titulo: "Instituição",
      limite: 100,
    },

    {
      campo: "cidade_origem",
      titulo: "Cidade de origem",
      limite: 100,
      placeholder: "Ex.: Divinópolis - MG",
    },

    {
      campo: "foto_url",
      titulo: "Caminho da fotografia",
      limite: 255,
      placeholder: "/moradores/foto.png",
    },
  ];

  const quartosTransferencia = quartosDisponiveis.filter(
    (quarto) => quarto.id_quarto !== moradorSelecionado?.id_quarto,
  );

  const selectClass =
    "flex h-10 w-full rounded-md border " +
    "border-input bg-background px-3 py-2 " +
    "text-sm focus:outline-none focus:ring-2 " +
    "focus:ring-primary disabled:opacity-50";

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="space-y-8">
      {/* Cabeçalho */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Gerenciamento de moradores</h2>

          <p className="text-sm text-muted-foreground">
            Controle os integrantes da República DuBodi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={carregando || salvando}
            onClick={buscarDados}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>

          <Button
            onClick={abrirCadastro}
            disabled={
              carregando ||
              salvando ||
              !!erroLista ||
              quartosDisponiveis.length === 0
            }
          >
            <UserRoundPlus className="w-4 h-4 mr-2" />
            Novo morador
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

      {/* Indicadores */}

      {!carregando && !erroLista && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              titulo: "Moradores ativos",
              valor: totalAtivos,
              icon: Users,
              cor: "text-primary",
            },

            {
              titulo: "Ex-moradores",
              valor: totalExMoradores,
              icon: UserRound,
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

      {/* Aviso de ausência de vagas */}

      {!carregando && !erroLista && quartosDisponiveis.length === 0 && (
        <div className="p-4 rounded-lg border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 text-sm">
          Não existem quartos com vagas disponíveis. O cadastro de novos
          moradores está temporariamente indisponível.
        </div>
      )}

      {/* Pesquisa e filtros */}

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />

          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, apelido, curso ou quarto..."
            className="pl-10"
            aria-label="Buscar moradores"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={filtro === "ativos" ? "default" : "outline"}
            onClick={() => setFiltro("ativos")}
            aria-pressed={filtro === "ativos"}
          >
            Moradores atuais
          </Button>

          <Button
            variant={filtro === "ex" ? "default" : "outline"}
            onClick={() => setFiltro("ex")}
            aria-pressed={filtro === "ex"}
          >
            Ex-moradores
          </Button>

          <Button
            variant={filtro === "todos" ? "default" : "outline"}
            onClick={() => setFiltro("todos")}
            aria-pressed={filtro === "todos"}
          >
            Todos
          </Button>
        </div>
      </div>

      {/* Carregamento */}

      {carregando && (
        <div className="py-16 flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />

          <p className="text-muted-foreground">Consultando moradores...</p>
        </div>
      )}

      {/* Erro na consulta */}

      {erroLista && (
        <div className="py-12 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto" />

          <p className="text-destructive">{erroLista}</p>

          <Button onClick={buscarDados}>Tentar novamente</Button>
        </div>
      )}

      {/* Nenhum resultado */}

      {!carregando && !erroLista && moradoresFiltrados.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />

            <p className="text-muted-foreground">
              Nenhum integrante encontrado.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Lista de integrantes */}

      {!carregando && !erroLista && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {moradoresFiltrados.map((morador) => (
            <Card
              key={morador.id_morador}
              className="border-2 hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-5 space-y-5">
                {/* Fotografia e identificação */}

                <div className="flex items-center gap-4">
                  <FotoMorador morador={morador} />

                  <div className="min-w-0 flex-1 space-y-1">
                    <Badge
                      className={coresHierarquia[morador.status_hierarquia]}
                    >
                      {morador.status_hierarquia}
                    </Badge>

                    <h3 className="text-xl font-bold break-words">
                      {morador.apelido}
                    </h3>

                    <p className="text-sm text-muted-foreground break-words">
                      {morador.nome_completo}
                    </p>
                  </div>
                </div>

                {/* Informações pessoais */}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Curso</p>

                    <p className="font-medium break-words">{morador.curso}</p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">Instituição</p>

                    <p className="font-medium">
                      {morador.instituicao || "Não informada"}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">Período acadêmico</p>

                    <p className="font-medium">
                      {morador.periodo_ingresso || "Não informado"}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">
                      Ingresso na república
                    </p>

                    <p className="font-medium">{morador.ano_ingresso}</p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">Cidade de origem</p>

                    <p className="font-medium break-words">
                      {morador.cidade_origem || "Não informada"}
                    </p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">Aceitação</p>

                    <p className="font-medium">
                      {formatarAceitacao(morador.data_aceitacao)}
                    </p>
                  </div>

                  {morador.ano_saida != null && (
                    <div>
                      <p className="text-muted-foreground">Ano de saída</p>

                      <p className="font-medium">{morador.ano_saida}</p>
                    </div>
                  )}
                </div>

                {/* Quarto vinculado */}

                <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
                  <BedDouble className="w-5 h-5 text-primary" />

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Quarto atual
                    </p>

                    <p className="font-semibold">
                      {morador.nome_quarto || "Sem quarto vinculado"}
                    </p>
                  </div>
                </div>

                {/* Ações administrativas */}

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {/* Editar dados pessoais */}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => abrirEdicao(morador)}
                    disabled={salvando}
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Editar
                  </Button>

                  {/* Transferir de quarto */}

                  {morador.status_hierarquia !== "Ex-morador" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => abrirTransferencia(morador)}
                      disabled={
                        salvando ||
                        !quartosDisponiveis.some(
                          (quarto) => quarto.id_quarto !== morador.id_quarto,
                        )
                      }
                    >
                      <ArrowRightLeft className="w-4 h-4 mr-2" />
                      Transferir
                    </Button>
                  )}

                  {/* Alterar data de aceitação */}

                  {morador.status_hierarquia !== "Calouro" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={salvando}
                      onClick={() => abrirAceitacao(morador)}
                    >
                      <CalendarDays className="w-4 h-4 mr-2" />
                      Aceitação
                    </Button>
                  )}
                  
                    {/* Promover hierarquia */}

                    {morador.status_hierarquia !== "Ex-morador" && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="text-green-500 hover:text-green-500 hover:border-green-500"
                            disabled={salvando}
                            onClick={() =>
                                abrirHierarquia(morador, "promover")
                            }
                        >
                            <ArrowUp className="w-4 h-4 mr-2" />
                            {morador.status_hierarquia === "Decano"
                                ? "Registrar saída"
                                : "Promover"}
                        </Button>
                    )}

                    {/* Regredir hierarquia */}

                    {morador.status_hierarquia !== "Calouro" && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="text-orange-500 hover:text-orange-500 hover:border-orange-500"
                            disabled={
                                salvando ||
                                (
                                    morador.status_hierarquia === "Ex-morador" &&
                                    quartosDisponiveis.length === 0
                                )
                            }
                            onClick={() =>
                                abrirHierarquia(morador, "regredir")
                            }
                        >
                            <ArrowDown className="w-4 h-4 mr-2" />
                            {morador.status_hierarquia === "Ex-morador"
                                ? "Reintegrar"
                                : "Regredir"}
                        </Button>
                    )}

                  {/* Exclusão exclusiva do ADMIN */}

                  {usuario?.admin && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:border-destructive"
                      disabled={salvando}
                      onClick={() => abrirExclusao(morador)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Excluir
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* =====================================
                MODAL DE CADASTRO E EDIÇÃO
            ====================================== */}

      <Dialog
        open={modal === "cadastro" || modal === "edicao"}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharModal();
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {modal === "cadastro"
                ? "Cadastrar novo calouro"
                : "Editar dados do morador"}
            </DialogTitle>

            <DialogDescription>
              {modal === "cadastro"
                ? "O novo integrante será cadastrado como Calouro."
                : `Editando os dados de ${moradorSelecionado?.apelido}.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={salvarMorador} className="space-y-6">
            {/* Campos de texto */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {camposTexto.map((item) => (
                <div
                  key={item.campo}
                  className={`space-y-2 ${
                    item.campo === "foto_url" || item.campo === "nome_completo"
                      ? "md:col-span-2"
                      : ""
                  }`}
                >
                  <Label htmlFor={`morador-${item.campo}`}>
                    {item.titulo}

                    {item.obrigatorio ? " *" : ""}
                  </Label>

                  <Input
                    id={`morador-${item.campo}`}
                    value={formulario[item.campo]}
                    maxLength={item.limite}
                    required={item.obrigatorio}
                    placeholder={item.placeholder}
                    disabled={salvando}
                    onChange={(e) =>
                      atualizarCampo(
                        item.campo,

                        e.target.value,
                      )
                    }
                  />
                </div>
              ))}

              {/* Ano de ingresso na república */}

              <div className="space-y-2">
                <Label htmlFor="ano-ingresso">
                  Ano de ingresso na república *
                </Label>

                <Input
                  id="ano-ingresso"
                  type="number"
                  min={1900}
                  max={new Date().getFullYear()}
                  step={1}
                  value={formulario.ano_ingresso}
                  onChange={(e) =>
                    atualizarCampo(
                      "ano_ingresso",

                      e.target.value,
                    )
                  }
                  required
                  disabled={salvando}
                />
              </div>
            </div>

            {/* Orientação sobre a fotografia */}

            <p className="text-xs text-muted-foreground">
              A fotografia deve estar na pasta public/moradores. Informe o
              caminho correspondente ou deixe o campo vazio.
            </p>

            {/* Hierarquia inicial e quarto */}

            {modal === "cadastro" && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg border border-blue-500/30 bg-blue-500/10">
                  <p className="text-sm font-semibold">
                    Hierarquia inicial: Calouro
                  </p>

                  <p className="text-xs text-muted-foreground mt-1">
                    A data de aceitação será definida posteriormente, durante a
                    promoção.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quarto-inicial">Quarto inicial *</Label>

                  <select
                    id="quarto-inicial"
                    className={selectClass}
                    value={formulario.id_quarto}
                    onChange={(e) =>
                      atualizarCampo(
                        "id_quarto",

                        e.target.value,
                      )
                    }
                    required
                    disabled={salvando}
                  >
                    <option value="">Selecione um quarto</option>

                    {quartosDisponiveis.map((quarto) => (
                      <option key={quarto.id_quarto} value={quarto.id_quarto}>
                        {quarto.nome_identificador}

                        {" — "}

                        {quarto.vagas_disponiveis}

                        {" vaga(s)"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Informação durante a edição */}

            {modal === "edicao" && (
              <div className="p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground">
                A edição de dados pessoais não altera a hierarquia, a data de
                aceitação ou o quarto do integrante.
              </div>
            )}

            {/* Erro */}

            {erroModal && (
              <p role="alert" className="text-sm text-destructive">
                {erroModal}
              </p>
            )}

            {/* Botões */}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={fecharModal}
                disabled={salvando}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                disabled={
                  salvando || (modal === "cadastro" && !formulario.id_quarto)
                }
              >
                {salvando ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}

                {salvando ? "Salvando..." : "Salvar morador"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =====================================
                MODAL DE TRANSFERÊNCIA
            ====================================== */}

      <Dialog
        open={modal === "transferencia"}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharModal();
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Transferir morador</DialogTitle>

            <DialogDescription>
              Alterar o quarto de {moradorSelecionado?.apelido}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={transferirMorador} className="space-y-5">
            <div className="p-4 rounded-lg border border-border">
              <p className="text-sm text-muted-foreground">Quarto atual</p>

              <p className="font-bold">
                {moradorSelecionado?.nome_quarto || "Sem quarto vinculado"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quarto-destino">Quarto de destino *</Label>

              <select
                id="quarto-destino"
                className={selectClass}
                value={quartoDestino}
                onChange={(e) => setQuartoDestino(e.target.value)}
                required
                disabled={salvando}
              >
                <option value="">Selecione um quarto</option>

                {quartosTransferencia.map((quarto) => (
                  <option key={quarto.id_quarto} value={quarto.id_quarto}>
                    {quarto.nome_identificador}

                    {" — "}

                    {quarto.vagas_disponiveis}

                    {" vaga(s)"}
                  </option>
                ))}
              </select>
            </div>

            {quartosTransferencia.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Não existem outros quartos disponíveis.
              </p>
            )}

            <p className="text-sm text-muted-foreground">
              A vaga do quarto anterior será liberada automaticamente após a
              transferência.
            </p>

            {erroModal && (
              <p role="alert" className="text-sm text-destructive">
                {erroModal}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={fecharModal}
                disabled={salvando}
              >
                Cancelar
              </Button>

              <Button type="submit" disabled={salvando || !quartoDestino}>
                {salvando ? "Transferindo..." : "Confirmar transferência"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* =====================================
                MODAL DE DATA DE ACEITAÇÃO
            ====================================== */}

      <Dialog
        open={modal === "aceitacao"}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharModal();
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar data de aceitação</DialogTitle>

            <DialogDescription>
              Corrigir a data de aceitação de {moradorSelecionado?.apelido}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={salvarAceitacao} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="data-aceitacao">Mês e ano de aceitação *</Label>

              <Input
                id="data-aceitacao"
                type="month"
                value={dataAceitacao}
                onChange={(e) => setDataAceitacao(e.target.value)}
                required
                disabled={salvando}
              />
            </div>

            <p className="text-sm text-muted-foreground">
              Essa informação é privada e utilizada para determinar a
              antiguidade dos integrantes.
            </p>

            <p className="text-sm text-muted-foreground">
              A alteração da aceitação não modifica a hierarquia do morador.
            </p>

            {erroModal && (
              <p role="alert" className="text-sm text-destructive">
                {erroModal}
              </p>
            )}

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={fecharModal}
                disabled={salvando}
              >
                Cancelar
              </Button>

              <Button type="submit" disabled={salvando || !dataAceitacao}>
                {salvando ? "Salvando..." : "Salvar aceitação"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      
{/* =====================================
    MODAL DE ALTERAÇÃO HIERÁRQUICA
====================================== */}

<Dialog
    open={modal === "hierarquia"}
    onOpenChange={(aberto) => {

        if (!aberto) {
            fecharModal();
        }

    }}
>

    <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">

        <DialogHeader>

            <DialogTitle>

                {hierarquiaDestino === "Ex-morador"

                    ? "Registrar saída da república"

                    : moradorSelecionado?.status_hierarquia === "Ex-morador"

                        ? "Reintegrar ex-morador"

                        : direcao === "promover"

                            ? "Promover morador"

                            : "Regredir morador"}

            </DialogTitle>


            <DialogDescription>

                Alterar a hierarquia de{" "}

                {moradorSelecionado?.apelido}.

            </DialogDescription>

        </DialogHeader>


        <form
            onSubmit={salvarHierarquia}
            className="space-y-6"
        >


            {/* Comparação entre hierarquias */}

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">

                <div className="border border-border rounded-lg p-4 text-center space-y-2">

                    <p className="text-xs text-muted-foreground">

                        Hierarquia atual

                    </p>

                    {moradorSelecionado && (

                        <Badge
                            className={
                                coresHierarquia[
                                    moradorSelecionado.status_hierarquia
                                ]
                            }
                        >

                            {moradorSelecionado.status_hierarquia}

                        </Badge>

                    )}

                </div>


                <ArrowRightLeft className="w-5 h-5 text-muted-foreground" />


                <div className="border border-primary/40 rounded-lg p-4 text-center space-y-2">

                    <p className="text-xs text-muted-foreground">

                        Nova hierarquia

                    </p>

                    {hierarquiaDestino && (

                        <Badge
                            className={
                                coresHierarquia[hierarquiaDestino]
                            }
                        >

                            {hierarquiaDestino}

                        </Badge>

                    )}

                </div>

            </div>


            {/* =================================
                CALOURO PARA SEMI BIXO
            ================================== */}

            {moradorSelecionado?.status_hierarquia === "Calouro" &&
                hierarquiaDestino === "Semi Bixo" && (

                <div className="space-y-3">

                    <Label htmlFor="hierarquia-aceitacao">

                        Mês e ano da aceitação *

                    </Label>


                    <Input
                        id="hierarquia-aceitacao"
                        type="month"
                        value={dataAceitacao}
                        onChange={(e) =>
                            setDataAceitacao(e.target.value)
                        }
                        required
                        disabled={salvando}
                    />


                    <p className="text-xs text-muted-foreground">

                        Essa informação será utilizada para
                        determinar a antiguidade do integrante
                        e não será exibida publicamente.

                    </p>

                </div>

            )}


            {/* =================================
                DECANO PARA EX-MORADOR
            ================================== */}

            {hierarquiaDestino === "Ex-morador" && (

                <div className="space-y-4">

                    <div className="space-y-2">

                        <Label htmlFor="hierarquia-saida">

                            Ano de saída *

                        </Label>


                        <Input
                            id="hierarquia-saida"
                            type="number"
                            min={moradorSelecionado?.ano_ingresso}
                            max={new Date().getFullYear()}
                            step={1}
                            value={anoSaida}
                            onChange={(e) =>
                                setAnoSaida(e.target.value)
                            }
                            required
                            disabled={salvando}
                        />

                    </div>


                    <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 space-y-2 text-sm">

                        <p className="font-semibold">

                            Consequências da saída:

                        </p>

                        <p>
                            • O quarto ocupado será liberado.
                        </p>

                        <p>
                            • O ano de saída será registrado.
                        </p>

                        <p>
                            • O acesso administrativo será removido.
                        </p>

                        <p>
                            • O histórico do integrante será preservado.
                        </p>

                    </div>

                </div>

            )}


            {/* =================================
                EX-MORADOR PARA DECANO
            ================================== */}

            {moradorSelecionado?.status_hierarquia === "Ex-morador" && (

                <div className="space-y-4">

                    <div className="space-y-2">

                        <Label htmlFor="hierarquia-quarto">

                            Quarto para reintegração *

                        </Label>


                        <select
                            id="hierarquia-quarto"
                            className={selectClass}
                            value={quartoDestino}
                            onChange={(e) =>
                                setQuartoDestino(e.target.value)
                            }
                            required
                            disabled={salvando}
                        >

                            <option value="">

                                Selecione um quarto disponível

                            </option>


                            {quartosDisponiveis.map((quarto) => (

                                <option
                                    key={quarto.id_quarto}
                                    value={quarto.id_quarto}
                                >

                                    {quarto.nome_identificador}

                                    {" — "}

                                    {quarto.vagas_disponiveis}

                                    {" vaga(s)"}

                                </option>

                            ))}

                        </select>

                    </div>


                    {quartosDisponiveis.length === 0 && (

                        <p className="text-sm text-destructive">

                            Não existem quartos disponíveis
                            para realizar a reintegração.

                        </p>

                    )}


                    <div className="p-4 rounded-lg border border-border bg-muted/50 text-sm text-muted-foreground space-y-2">

                        <p>
                            • O ano de saída será removido.
                        </p>

                        <p>
                            • O integrante voltará a ocupar uma vaga.
                        </p>

                        <p>
                            • A conta administrativa não será
                            reativada automaticamente.
                        </p>

                    </div>

                </div>

            )}


            {/* =================================
                SEMI BIXO PARA CALOURO
            ================================== */}

            {moradorSelecionado?.status_hierarquia === "Semi Bixo" &&
                hierarquiaDestino === "Calouro" && (

                <div className="flex items-start gap-3 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30">

                    <AlertCircle className="w-5 h-5 shrink-0 text-orange-500" />

                    <p className="text-sm text-orange-500">

                        A regressão para Calouro removerá
                        a data de aceitação anteriormente registrada.

                    </p>

                </div>

            )}


            {/* Mensagem de erro */}

            {erroModal && (

                <p
                    role="alert"
                    className="text-sm text-destructive"
                >

                    {erroModal}

                </p>

            )}


            {/* Botões de confirmação */}

            <div className="flex justify-end gap-3">
                <Button
                    type="button"
                    variant="outline"
                    disabled={salvando}
                    onClick={fecharModal}
                >
                    Cancelar
                </Button>

                <Button
                    type="submit"
                    disabled={
                        salvando ||
                        !hierarquiaDestino ||
                        (
                            moradorSelecionado?.status_hierarquia === "Ex-morador" &&
                            !quartoDestino
                        )
                    }
                >
                    {salvando
                        ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        : <Save className="w-4 h-4 mr-2" />}
                    {salvando
                        ? "Salvando..."
                        : "Confirmar alteração"}
                </Button>
            </div>
        </form>
    </DialogContent>
</Dialog>


      {/* =====================================
          MODAL DE CONFIRMAÇÃO DE EXCLUSÃO
          ====================================== */}

      <AlertDialog
        open={modal === "exclusao" && !!usuario?.admin}
        onOpenChange={(aberto) => {
          if (!aberto) {
            fecharModal();
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir definitivamente?</AlertDialogTitle>

            <AlertDialogDescription>
              Deseja realmente excluir o cadastro de{" "}
              <strong>{moradorSelecionado?.apelido}</strong>? Essa ação é
              permanente e não poderá ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Informações do integrante */}

          <div className="rounded-lg border border-border p-4 space-y-2">
            <p className="font-semibold">{moradorSelecionado?.nome_completo}</p>

            <p className="text-sm text-muted-foreground">
              Hierarquia: {moradorSelecionado?.status_hierarquia}
            </p>

            <p className="text-sm text-muted-foreground">
              Quarto:{" "}
              {moradorSelecionado?.nome_quarto || "Sem quarto vinculado"}
            </p>
          </div>

          {/* Aviso de exclusão */}

          <div className="flex items-start gap-3 p-4 rounded-lg border border-destructive/30 bg-destructive/10">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0" />

            <div className="text-sm text-destructive space-y-2">
              <p className="font-semibold">Atenção: exclusão definitiva.</p>

              <p>
                O cadastro será removido, a conta vinculada será desativada e a
                vaga anteriormente ocupada será liberada.
              </p>

              <p>
                As participações individuais em eventos serão removidas, mas os
                eventos e depoimentos escritos serão preservados.
              </p>
            </div>
          </div>

          {/* Mensagem de erro */}

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}

          {/* Botões de confirmação */}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>

            <Button
              variant="destructive"
              disabled={salvando}
              onClick={excluirMorador}
            >
              {salvando ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}

              {salvando ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
