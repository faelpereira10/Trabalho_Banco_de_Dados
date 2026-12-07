import { useEffect, useState } from "react";

import {
  Users,
  UserRound,
  BedDouble,
  Home,
  DoorOpen,
  UserRoundCheck,
  CalendarDays,
  MessageSquareQuote,
  ClipboardList,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

import { Button } from "@/components/ui/button";

// =====================================================
// DADOS RECEBIDOS DO BACK-END
// =====================================================

// COUNT e SUM podem ser retornados como strings pelo pg

interface Indicadores {
  total_moradores: number | string;

  total_ex_moradores: number | string;

  total_quartos: number | string;

  capacidade_total: number | string;

  vagas_ocupadas: number | string;

  vagas_disponiveis: number | string;

  contas_pendentes: number | string;

  eventos_aprovados: number | string;

  eventos_pendentes: number | string;

  depoimentos_aprovados: number | string;

  depoimentos_pendentes: number | string;

  total_interessados: number | string;
}

// =====================================================
// COMPONENTE DASHBOARD
// =====================================================

export const Dashboard = () => {
  const [indicadores, setIndicadores] = useState<Indicadores | null>(null);

  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState("");

  const [acessoNegado, setAcessoNegado] = useState(false);

  // =================================================
  // CONSULTAR INDICADORES
  // =================================================

  async function buscarIndicadores() {
    setCarregando(true);

    setErro("");

    setAcessoNegado(false);

    try {
      const resposta = await fetch("/api/gestao/dashboard", {
        credentials: "include",

        cache: "no-store",
      });

      if (resposta.status === 401 || resposta.status === 403) {
        setIndicadores(null);

        setAcessoNegado(true);

        return;
      }

      if (!resposta.ok) {
        throw new Error("Não foi possível consultar os indicadores.");
      }

      const dados: Indicadores = await resposta.json();

      setIndicadores(dados);
    } catch (erro) {
      console.error(erro);

      setIndicadores(null);

      setErro("Não foi possível carregar os dados do painel.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarIndicadores();
  }, []);

  // =================================================
  // CARREGAMENTO
  // =================================================

  if (carregando) {
    return (
      <div className="py-20 flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />

        <p className="text-muted-foreground">Consultando indicadores...</p>
      </div>
    );
  }

  // =================================================
  // ACESSO REVOGADO
  // =================================================

  if (acessoNegado) {
    return (
      <div className="py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-primary mx-auto" />

        <p className="font-semibold">
          Sua sessão ou permissão administrativa não está mais disponível.
        </p>

        <Button onClick={() => window.location.reload()}>
          Verificar acesso novamente
        </Button>
      </div>
    );
  }

  // =================================================
  // ERRO
  // =================================================

  if (erro || !indicadores) {
    return (
      <div className="py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto" />

        <p className="text-muted-foreground">
          {erro || "Nenhum indicador disponível."}
        </p>

        <Button onClick={buscarIndicadores}>Tentar novamente</Button>
      </div>
    );
  }

  // =================================================
  // CALCULAR A PORCENTAGEM DE OCUPAÇÃO
  // =================================================

  const capacidade = Number(indicadores.capacidade_total);

  const ocupantes = Number(indicadores.vagas_ocupadas);

  const vagasLivres = Number(indicadores.vagas_disponiveis);

  const porcentagemOcupacao =
    capacidade > 0 ? (ocupantes / capacidade) * 100 : 0;

  // =================================================
  // ORGANIZAÇÃO DOS INDICADORES
  // =================================================

  const cards = [
    {
      titulo: "Moradores ativos",
      valor: indicadores.total_moradores,
      icon: Users,
      cor: "text-primary",
    },

    {
      titulo: "Ex-moradores",
      valor: indicadores.total_ex_moradores,
      icon: UserRound,
      cor: "text-primary",
    },

    {
      titulo: "Quartos",
      valor: indicadores.total_quartos,
      icon: BedDouble,
      cor: "text-primary",
    },

    {
      titulo: "Capacidade total",
      valor: indicadores.capacidade_total,
      icon: Home,
      cor: "text-primary",
    },

    {
      titulo: "Vagas disponíveis",
      valor: indicadores.vagas_disponiveis,
      icon: DoorOpen,
      cor: vagasLivres < 0 ? "text-destructive" : "text-green-500",
    },

    {
      titulo: "Contas pendentes",
      valor: indicadores.contas_pendentes,
      icon: UserRoundCheck,
      cor: "text-yellow-500",
    },

    {
      titulo: "Eventos aprovados",
      valor: indicadores.eventos_aprovados,
      icon: CalendarDays,
      cor: "text-primary",
    },

    {
      titulo: "Eventos pendentes",
      valor: indicadores.eventos_pendentes,
      icon: CalendarDays,
      cor: "text-yellow-500",
    },

    {
      titulo: "Depoimentos aprovados",
      valor: indicadores.depoimentos_aprovados,
      icon: MessageSquareQuote,
      cor: "text-primary",
    },

    {
      titulo: "Depoimentos pendentes",
      valor: indicadores.depoimentos_pendentes,
      icon: MessageSquareQuote,
      cor: "text-yellow-500",
    },

    {
      titulo: "Interessados em morar",
      valor: indicadores.total_interessados,
      icon: ClipboardList,
      cor: "text-primary",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Cabeçalho dos indicadores */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Visão geral</h2>

          <p className="text-sm text-muted-foreground">
            Acompanhe os principais dados da república.
          </p>
        </div>

        <Button variant="outline" onClick={buscarIndicadores}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar dados
        </Button>
      </div>

      {/* Indicadores */}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {cards.map((card) => (
          <Card
            key={card.titulo}
            className="border-2 hover:border-primary/40 transition-colors"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <p className="text-sm text-muted-foreground">{card.titulo}</p>

                <card.icon className={`w-6 h-6 flex-shrink-0 ${card.cor}`} />
              </div>

              <p className={`text-3xl font-extrabold ${card.cor}`}>
                {card.valor}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Ocupação da república */}

      <Card className="border-2 border-border">
        <CardContent className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">Ocupação da república</h3>

              <p className="text-sm text-muted-foreground">
                Capacidade atual da casa
              </p>
            </div>

            <span className="text-3xl font-extrabold text-primary">
              {porcentagemOcupacao.toFixed(1)}%
            </span>
          </div>

          {/* Barra de ocupação */}

          <div
            className="h-4 w-full rounded-full bg-muted overflow-hidden"
            role="progressbar"
            aria-label="Ocupação da república"
            aria-valuenow={Math.min(100, Math.max(0, porcentagemOcupacao))}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, porcentagemOcupacao))}%`,
              }}
            />
          </div>

          {/* Informações de ocupação */}

          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold">{capacidade}</p>

              <p className="text-sm text-muted-foreground">Capacidade</p>
            </div>

            <div>
              <p className="text-2xl font-bold text-primary">{ocupantes}</p>

              <p className="text-sm text-muted-foreground">Ocupadas</p>
            </div>

            <div>
              <p
                className={`text-2xl font-bold ${
                  vagasLivres < 0 ? "text-destructive" : "text-green-500"
                }`}
              >
                {vagasLivres}
              </p>

              <p className="text-sm text-muted-foreground">Disponíveis</p>
            </div>
          </div>

          {vagasLivres < 0 && (
            <p className="text-sm text-destructive">
              Atenção: existem mais ocupantes do que vagas cadastradas.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
