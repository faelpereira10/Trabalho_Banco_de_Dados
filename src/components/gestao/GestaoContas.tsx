import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldX,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface Conta {
  id_conta: number;
  nome_exibicao: string;
  email: string;
  conta_aprovada: boolean;
  data_criacao: string;
  id_morador: number;
  apelido: string;
  status_hierarquia: string;
  aprovador: string | null;
}

type Acao = "aprovar" | "recusar" | "revogar";

type Filtro = "pendentes" | "aprovadas" | "todas";

// =====================================================
// COMPONENTE DE GERENCIAMENTO DE CONTAS
// =====================================================

export const GestaoContas = () => {
  const { usuario } = useAuth();

  const [contas, setContas] = useState<Conta[]>([]);

  const [filtro, setFiltro] = useState<Filtro>("pendentes");

  const [busca, setBusca] = useState("");

  const [carregando, setCarregando] = useState(true);

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  const [sucesso, setSucesso] = useState("");

  const [erroModal, setErroModal] = useState("");

  const [contaSelecionada, setContaSelecionada] = useState<Conta | null>(null);

  const [acao, setAcao] = useState<Acao>("aprovar");

  // =====================================================
  // CONSULTAR CONTAS
  // =====================================================

  async function buscarContas() {
    setCarregando(true);
    setErro("");

    try {
      const resposta = await fetch("/api/gestao/contas", {
        credentials: "include",
        cache: "no-store",
      });

      const dados = await resposta.json();

      if (!resposta.ok || !Array.isArray(dados)) {
        throw new Error(
          dados?.mensagem || "Não foi possível consultar as contas.",
        );
      }

      setContas(dados);
    } catch (erro) {
      setContas([]);

      setErro(
        erro instanceof Error ? erro.message : "Erro ao consultar contas.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarContas();
  }, []);

  // =====================================================
  // ABRIR MODAL DE CONFIRMAÇÃO
  // =====================================================

  function abrirConfirmacao(conta: Conta, operacao: Acao) {
    setContaSelecionada(conta);
    setAcao(operacao);
    setErroModal("");
    setSucesso("");
  }

  // =====================================================
  // EXECUTAR ALTERAÇÃO DA CONTA
  // =====================================================

  async function alterarConta() {
    if (!contaSelecionada || salvando) {
      return;
    }

    setSalvando(true);
    setErroModal("");

    try {
      const resposta = await fetch(
        `/api/gestao/contas/${contaSelecionada.id_conta}/${acao}`,

        {
          method: "PATCH",
          credentials: "include",
        },
      );

      const dados = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(dados.mensagem || "Não foi possível alterar a conta.");
      }

      setSucesso(dados.mensagem || "Operação realizada com sucesso!");

      setContaSelecionada(null);

      await buscarContas();
    } catch (erro) {
      setErroModal(
        erro instanceof Error ? erro.message : "Erro ao alterar conta.",
      );
    } finally {
      setSalvando(false);
    }
  }

  // =====================================================
  // INDICADORES E FILTROS
  // =====================================================

  const totalAprovadas = contas.filter((conta) => conta.conta_aprovada).length;

  const totalPendentes = contas.filter((conta) => !conta.conta_aprovada).length;

  const contasFiltradas = contas.filter((conta) => {
    if (filtro === "pendentes" && conta.conta_aprovada) {
      return false;
    }

    if (filtro === "aprovadas" && !conta.conta_aprovada) {
      return false;
    }

    const texto = [
      conta.nome_exibicao,
      conta.email,
      conta.apelido,
      conta.status_hierarquia,
    ]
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
          <h2 className="text-2xl font-bold">Contas de acesso</h2>

          <p className="text-sm text-muted-foreground">
            Gerencie as permissões dos moradores da república.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={buscarContas}
          disabled={carregando || salvando}
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Mensagens */}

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

      {!carregando && !erro && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              titulo: "Total de contas",
              valor: contas.length,
              icon: Users,
              cor: "text-primary",
            },

            {
              titulo: "Aprovadas",
              valor: totalAprovadas,
              icon: ShieldCheck,
              cor: "text-green-500",
            },

            {
              titulo: "Pendentes",
              valor: totalPendentes,
              icon: Clock,
              cor: "text-yellow-500",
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

      {/* Pesquisa */}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />

        <Input
          className="pl-10"
          placeholder="Buscar por nome, apelido ou e-mail..."
          aria-label="Buscar contas"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      {/* Filtros */}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["pendentes", "Pendentes"],
            ["aprovadas", "Aprovadas"],
            ["todas", "Todas"],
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
        <div className="py-16 flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />

          <p className="text-muted-foreground">Consultando contas...</p>
        </div>
      )}

      {/* Erro na consulta */}

      {erro && (
        <div className="text-center py-12 space-y-4">
          <AlertCircle className="w-10 h-10 mx-auto text-destructive" />

          <p className="text-destructive">{erro}</p>

          <Button onClick={buscarContas}>Tentar novamente</Button>
        </div>
      )}

      {/* Nenhum resultado */}

      {!carregando && !erro && contasFiltradas.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <ShieldCheck className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />

            <p className="text-muted-foreground">
              Nenhuma conta encontrada neste filtro.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Listagem das contas */}

      {!carregando && !erro && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {contasFiltradas.map((conta) => (
            <Card
              key={conta.id_conta}
              className="border-2 hover:border-primary/40 transition-colors"
            >
              <CardContent className="p-5 space-y-5">
                {/* Identificação */}

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <UserRound className="w-6 h-6 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg break-words">
                      {conta.nome_exibicao}
                    </h3>

                    <p className="text-sm text-muted-foreground break-all">
                      {conta.email}
                    </p>
                  </div>
                </div>

                {/* Status da conta */}

                <Badge
                  className={
                    conta.conta_aprovada
                      ? "bg-green-600 text-white"
                      : "bg-yellow-500 text-black"
                  }
                >
                  {conta.conta_aprovada ? "Aprovada" : "Pendente"}
                </Badge>

                {/* Informações do vínculo */}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Morador vinculado</p>

                    <p className="font-semibold">{conta.apelido}</p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">Hierarquia</p>

                    <p className="font-semibold">{conta.status_hierarquia}</p>
                  </div>

                  <div>
                    <p className="text-muted-foreground">Cadastro</p>

                    <p className="font-semibold">
                      {new Date(conta.data_criacao).toLocaleDateString("pt-BR")}
                    </p>
                  </div>

                  {conta.conta_aprovada && (
                    <div>
                      <p className="text-muted-foreground">Aprovado por</p>

                      <p className="font-semibold">
                        {conta.aprovador || "Sem aprovador vinculado"}
                      </p>
                    </div>
                  )}
                </div>

                {/* Ações administrativas */}

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {conta.id_conta === usuario?.id_conta ? (
                    <Badge variant="secondary">Sua conta</Badge>
                  ) : !conta.conta_aprovada ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-green-500 hover:text-green-500 hover:border-green-500"
                        disabled={salvando}
                        onClick={() => abrirConfirmacao(conta, "aprovar")}
                      >
                        <Check className="w-4 h-4 mr-2" />
                        Aprovar
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        disabled={salvando}
                        onClick={() => abrirConfirmacao(conta, "recusar")}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Recusar
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={salvando}
                      onClick={() => abrirConfirmacao(conta, "revogar")}
                    >
                      <ShieldX className="w-4 h-4 mr-2" />
                      Revogar acesso
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal de confirmação */}

      <AlertDialog
        open={!!contaSelecionada}
        onOpenChange={(aberto) => {
          if (!aberto && !salvando) {
            setContaSelecionada(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {acao === "aprovar"
                ? "Aprovar conta?"
                : acao === "recusar"
                  ? "Recusar solicitação?"
                  : "Revogar acesso administrativo?"}
            </AlertDialogTitle>

            <AlertDialogDescription>
              Confirme a alteração da conta de{" "}
              <strong>{contaSelecionada?.nome_exibicao}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="rounded-lg border border-border p-4 space-y-2">
            <p className="font-semibold">{contaSelecionada?.apelido}</p>

            <p className="text-sm text-muted-foreground">
              {contaSelecionada?.email}
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            {acao === "aprovar"
              ? "Confirme a identidade do solicitante. Esta conta receberá acesso ao painel de gestão."
              : "A conta será convertida em visitante e perderá o vínculo com o morador. Seu histórico será preservado."}
          </p>

          {erroModal && (
            <p role="alert" className="text-sm text-destructive">
              {erroModal}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>

            <Button
              variant={acao === "aprovar" ? "default" : "destructive"}
              disabled={salvando}
              onClick={alterarConta}
            >
              {salvando ? "Processando..." : "Confirmar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
