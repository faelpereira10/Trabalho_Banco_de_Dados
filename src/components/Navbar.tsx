import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { SolicitarAcesso } from "@/components/SolicitarAcesso";

import {
  Menu,
  Home,
  Building2,
  Images,
  Users,
  CalendarDays,
  MessageSquareQuote,
  Phone,
  ChevronRight,
  LogIn,
  LogOut,
  UserRound,
  LayoutDashboard,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

import { Button } from "@/components/ui/button";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet";

import logoDuBodi from "./assets/image.svg";

// =====================================================
// OPÇÕES DE NAVEGAÇÃO
// =====================================================

const navLinks = [
  {
    id: "home",
    label: "Início",
    icon: Home,
  },
  {
    id: "about",
    label: "A Casa",
    icon: Building2,
  },
  {
    id: "gallery",
    label: "Galeria",
    icon: Images,
  },
  {
    id: "residents",
    label: "Moradores",
    icon: Users,
  },
  {
    id: "events",
    label: "Trajetória",
    icon: CalendarDays,
  },
  {
    id: "testimonials",
    label: "Depoimentos",
    icon: MessageSquareQuote,
  },
  {
    id: "contact",
    label: "Contato",
    icon: Phone,
  },
];

// =====================================================
// COMPONENTE NAVBAR
// =====================================================

export const Navbar = () => {
  // Controle do menu lateral

  const [isOpen, setIsOpen] = useState(false);

  const [activeSection, setActiveSection] = useState("home");

  // Navegação entre páginas

  const navigate = useNavigate();

  const location = useLocation();

  // Contexto de autenticação

  const { usuario, carregando, logout } = useAuth();

  // Controle do logout

  const [saindo, setSaindo] = useState(false);

  const [erroLogout, setErroLogout] = useState("");

  // =================================================
  // NAVEGAÇÃO ENTRE AS SEÇÕES
  // =================================================

  function scrollToSection(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();

    // Fecha o menu lateral

    setIsOpen(false);

    setActiveSection(id);

    // Caso esteja fora da página inicial

    if (location.pathname !== "/") {
      navigate(`/#${id}`);

      return;
    }

    // Caso já esteja na página inicial

    setTimeout(() => {
      const element = document.getElementById(id);

      if (!element) {
        return;
      }

      const headerOffset = 80;

      const elementPosition = element.getBoundingClientRect().top;

      const offsetPosition = elementPosition + window.scrollY - headerOffset;

      window.scrollTo({
        top: Math.max(0, offsetPosition),

        behavior: "smooth",
      });
    }, 350);
  }

  // =================================================
  // NAVEGAÇÃO PARA UMA SEÇÃO A PARTIR DE OUTRA PÁGINA
  // =================================================

  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) {
      return;
    }

    const id = location.hash.substring(1);

    const timeout = setTimeout(() => {
      const element = document.getElementById(id);

      if (element) {
        const headerOffset = 80;

        const offsetPosition =
          element.getBoundingClientRect().top + window.scrollY - headerOffset;

        window.scrollTo({
          top: Math.max(0, offsetPosition),

          behavior: "smooth",
        });

        setActiveSection(id);
      }
    }, 350);

    return () => clearTimeout(timeout);
  }, [location.pathname, location.hash]);

  // =================================================
  // IDENTIFICA A SEÇÃO ATUAL DURANTE A ROLAGEM
  // =================================================

  useEffect(() => {
    // Executa somente na página inicial

    if (location.pathname !== "/") {
      return;
    }

    function handleScroll() {
      const scrollPosition = window.scrollY + 100;

      for (const link of navLinks) {
        const section = document.getElementById(link.id);

        if (section) {
          const sectionTop =
            section.getBoundingClientRect().top + window.scrollY;

          const sectionHeight = section.offsetHeight;

          if (
            scrollPosition >= sectionTop &&
            scrollPosition < sectionTop + sectionHeight
          ) {
            setActiveSection(link.id);

            break;
          }
        }
      }
    }

    handleScroll();

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [location.pathname]);

  // =================================================
  // REALIZAR LOGOUT
  // =================================================

  async function realizarLogout() {
    if (saindo) {
      return;
    }

    setSaindo(true);

    setErroLogout("");

    try {
      // Encerra a sessão no back-end

      await logout();

      // Fecha o menu lateral

      setIsOpen(false);

      // Retorna para a página inicial

      navigate("/", { replace: true });
    } catch (erro) {
      console.error("Erro ao sair:", erro);

      setErroLogout("Não foi possível encerrar a sessão.");
    } finally {
      setSaindo(false);
    }
  }

  // =================================================
  // INTERFACE DA NAVBAR
  // =================================================

  return (
    <header className="fixed top-0 w-full bg-background/95 backdrop-blur-md border-b border-border/40 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* =================================
                        LOGOTIPO DA REPÚBLICA
                    ================================== */}

          <a
            href="/#home"
            onClick={(e) => scrollToSection(e, "home")}
            className="relative flex items-center h-16 w-44 hover:opacity-80 transition-opacity"
          >
            <img
              src={logoDuBodi}
              alt="Logo DuBodi"
              className="h-60 w-44 object-contain"
            />
          </a>

          {/* =================================
                        MENU LATERAL
                    ================================== */}

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            {/* Botão de abertura */}

            <SheetTrigger asChild>
              <Button
                variant="outline"
                className="flex items-center gap-3 border-border hover:border-primary hover:text-primary transition-all rounded-lg px-4"
                aria-label="Abrir menu de navegação"
              >
                <Menu className="w-6 h-6" />

                <span className="font-bold uppercase tracking-wider">Menu</span>
              </Button>
            </SheetTrigger>

            {/* Conteúdo do menu lateral */}

            <SheetContent
              side="right"
              className="w-[85vw] sm:max-w-[340px] bg-background border-l-2 border-primary/20 p-0 overflow-y-auto"
            >
              {/* =================================
                                CABEÇALHO DO MENU
                            ================================== */}

              <SheetHeader className="p-6 pt-12 border-b border-border text-left">
                {/* Logo centralizada */}

                <div className="relative h-20 w-full overflow-hidden flex items-center justify-center">
                  <img
                    src={logoDuBodi}
                    alt="República DuBodi"
                    className="h-60 w-44 object-contain translate-x-12"
                  />
                </div>

                <SheetTitle className="text-2xl font-bold text-center">
                  República <span className="text-primary">DuBodi</span>
                </SheetTitle>

                <SheetDescription className="text-center">
                  Tradição, amizade e união.
                </SheetDescription>
              </SheetHeader>

              {/* =================================
                                OPÇÕES DE NAVEGAÇÃO
                            ================================== */}

              <nav className="flex flex-col gap-2 p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                  Navegação
                </p>

                {navLinks.map((link) => (
                  <a
                    key={link.id}
                    href={`/#${link.id}`}
                    onClick={(e) => scrollToSection(e, link.id)}
                    aria-current={
                      location.pathname === "/" && activeSection === link.id
                        ? "location"
                        : undefined
                    }
                    className={`flex items-center gap-4 px-4 py-4 rounded-xl border transition-all duration-300 group ${
                      location.pathname === "/" && activeSection === link.id
                        ? "bg-primary/10 text-primary border-primary/20"
                        : "border-transparent text-foreground/80 hover:bg-muted hover:text-primary"
                    }`}
                  >
                    {/* Ícone da seção */}

                    <link.icon className="w-5 h-5 flex-shrink-0" />

                    {/* Nome da seção */}

                    <span className="font-semibold flex-1">{link.label}</span>

                    {/* Indicador de navegação */}

                    <ChevronRight className="w-4 h-4 opacity-50 group-hover:translate-x-1 transition-transform" />
                  </a>
                ))}
              </nav>

              {/* =================================
                                ÁREA DE AUTENTICAÇÃO
                            ================================== */}

              <div className="border-t border-border p-6 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Área de acesso
                </p>

                {/* Verificando sessão */}

                {carregando && (
                  <p className="text-sm text-muted-foreground">
                    Verificando sessão...
                  </p>
                )}

                {/* =========================
                                    USUÁRIO NÃO AUTENTICADO
                                ========================== */}

                {!carregando && !usuario && (
                  <Button
                    className="w-full font-semibold"
                    size="lg"
                    onClick={() => {
                      setIsOpen(false);

                      navigate("/login");
                    }}
                  >
                    <LogIn className="w-5 h-5 mr-2" />
                    Entrar / Cadastrar
                  </Button>
                )}

                {/* =========================
                                    USUÁRIO AUTENTICADO
                                ========================== */}

                {!carregando && usuario && (
                  <>
                    {/* Informações da conta */}

                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <UserRound className="w-6 h-6 text-primary" />
                      </div>

                      <div className="min-w-0">
                        <p className="font-bold truncate">
                          {usuario.nome_exibicao}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {usuario.admin
                            ? "Administrador institucional"
                            : usuario.administrador
                              ? "Morador autorizado"
                              : "Visitante autenticado"}
                        </p>
                      </div>
                    </div>

                    {/* Acesso ao painel administrativo */}

                    {usuario.administrador && (
                      <Button
                        className="w-full font-semibold"
                        onClick={() => {
                          setIsOpen(false);

                          navigate("/gestao");
                        }}
                      >
                        <LayoutDashboard className="w-5 h-5 mr-2" />
                        Painel de Gestão
                      </Button>
                    )}

                    {/* Solicitar vínculo de morador */}

                    {usuario.tipo_conta === "VISITANTE" && <SolicitarAcesso />}

                    {/* Botão de logout */}

                    <Button
                      variant="outline"
                      className="w-full border-primary/30 text-primary hover:text-primary"
                      disabled={saindo}
                      onClick={realizarLogout}
                    >
                      <LogOut className="w-5 h-5 mr-2" />

                      {saindo ? "Saindo..." : "Sair da conta"}
                    </Button>

                    {/* Mensagem de erro do logout */}

                    {erroLogout && (
                      <p role="alert" className="text-xs text-destructive">
                        {erroLogout}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* =================================
                                RODAPÉ DO MENU
                            ================================== */}

              <div className="border-t border-border p-6 text-center">
                <p className="text-sm font-semibold text-primary">
                  República DuBodi
                </p>

                <p className="text-xs text-muted-foreground mt-2">
                  Desde 18 de março de 2010
                </p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};
