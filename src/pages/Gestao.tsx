import { GestaoDepoimentos } from "@/components/gestao/GestaoDepoimentos";

import { GestaoEventos } from "@/components/gestao/GestaoEventos";

import { GestaoContas } from "@/components/gestao/GestaoContas";

import { GestaoMoradores } from "@/components/gestao/GestaoMoradores";import { GestaoQuartos } from "@/components/gestao/GestaoQuartos";

import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import {
  LayoutDashboard,
  BedDouble,
  Users,
  ShieldCheck,
  CalendarDays,
  MessageSquareQuote,
  ClipboardList,
  ArrowLeft,
  Construction,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

import { Dashboard } from "@/components/gestao/Dashboard";

import { Button } from "@/components/ui/button";

import { Card, CardContent } from "@/components/ui/card";

// =====================================================
// MÓDULOS ADMINISTRATIVOS
// =====================================================

const modulos = [
  {
    id: "dashboard",
    titulo: "Visão geral",
    icon: LayoutDashboard,
  },

  {
    id: "quartos",
    titulo: "Quartos",
    icon: BedDouble,
  },

  {
    id: "moradores",
    titulo: "Moradores",
    icon: Users,
  },

  {
    id: "contas",
    titulo: "Contas de acesso",
    icon: ShieldCheck,
  },

  {
    id: "eventos",
    titulo: "Eventos",
    icon: CalendarDays,
  },

  {
    id: "depoimentos",
    titulo: "Depoimentos",
    icon: MessageSquareQuote,
  },

  {
    id: "interessados",
    titulo: "Interessados",
    icon: ClipboardList,
  },
];

// =====================================================
// COMPONENTE TEMPORÁRIO PARA MÓDULOS PENDENTES
// =====================================================

function ModuloPendente({ titulo }: { titulo: string }) {
  return (
    <Card className="border-2 border-dashed border-border">
      <CardContent className="py-20 px-6 text-center space-y-4">
        <Construction className="w-16 h-16 text-primary mx-auto" />

        <h2 className="text-2xl font-bold">{titulo}</h2>

        <p className="text-muted-foreground">
          Este módulo será implementado nas próximas etapas do projeto.
        </p>
      </CardContent>
    </Card>
  );
}

// =====================================================
// PÁGINA DE GESTÃO
// =====================================================

const Gestao = () => {
  const { usuario } = useAuth();

  // Controla o módulo selecionado

  const [moduloAtivo, setModuloAtivo] = useState("dashboard");

  // Posiciona a página no início ao acessar a gestão

  useEffect(() => {
    window.scrollTo({
      top: 0,

      left: 0,

      behavior: "instant",
    });
  }, []);

  // =================================================
  // EXIBIR O MÓDULO SELECIONADO
  // =================================================

  function renderizarModulo() {
    switch (moduloAtivo) {
      case "dashboard":
        return <Dashboard />;

      case "quartos":
        return <GestaoQuartos />;

      case "moradores":
        return <GestaoMoradores />;

      case "contas":
        return <GestaoContas />;

      case "eventos":
        return <GestaoEventos />;

      case "depoimentos":
        return <GestaoDepoimentos />;

      case "interessados":
        return <ModuloPendente titulo="Gerenciamento de interessados" />;

      default:
        return <Dashboard />;
    }
  }

  return (
    <main className="min-h-screen pt-28 pb-16 bg-background">
      <div className="container mx-auto px-4 max-w-[1600px]">
        {/* =====================================
                    CABEÇALHO DO PAINEL
                ====================================== */}

        <div className="mb-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para o site
          </Link>

          <div className="flex items-center gap-4">
            <div className="bg-primary/10 p-4 rounded-xl">
              <ShieldCheck className="w-10 h-10 text-primary" />
            </div>

            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold">
                Painel de <span className="text-primary">Gestão</span>
              </h1>

              <p className="text-muted-foreground mt-2">
                Bem-vindo,{" "}
                <span className="font-semibold text-foreground">
                  {usuario?.nome_exibicao}
                </span>
                .
              </p>
            </div>
          </div>
        </div>

        {/* =====================================
                    ESTRUTURA DO PAINEL
                ====================================== */}

        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8">
          {/* Menu de navegação administrativo */}

          <aside className="min-w-0">
            <Card className="border-2 border-border lg:sticky lg:top-24">
              <CardContent className="p-4">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                  Administração
                </p>

                <nav
                  aria-label="Módulos administrativos"
                  className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0"
                >
                  {modulos.map((modulo) => (
                    <Button
                      key={modulo.id}
                      type="button"
                      variant={moduloAtivo === modulo.id ? "default" : "ghost"}
                      aria-pressed={moduloAtivo === modulo.id}
                      onClick={() => setModuloAtivo(modulo.id)}
                      className="justify-start gap-3 flex-shrink-0 lg:w-full py-6"
                    >
                      <modulo.icon className="w-5 h-5" />

                      {modulo.titulo}
                    </Button>
                  ))}
                </nav>
              </CardContent>
            </Card>
          </aside>

          {/* Conteúdo do módulo selecionado */}

          <div className="min-w-0">{renderizarModulo()}</div>
        </div>
      </div>
    </main>
  );
};

export default Gestao;
