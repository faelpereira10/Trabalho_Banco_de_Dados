import { useState, useEffect } from "react";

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
} from "lucide-react";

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
  const [isOpen, setIsOpen] = useState(false);

  const [activeSection, setActiveSection] = useState("home");

  // =================================================
  // NAVEGAÇÃO ENTRE AS SEÇÕES
  // =================================================

  function scrollToSection(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();

    const element = document.getElementById(id);

    if (!element) {
      return;
    }

    // Fecha o menu lateral
    setIsOpen(false);

    // Atualiza a seção selecionada
    setActiveSection(id);

    // Aguarda o fechamento do menu antes da rolagem

    setTimeout(() => {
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
  // IDENTIFICA A SEÇÃO ATUAL DURANTE A ROLAGEM
  // =================================================

  useEffect(() => {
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
  }, []);

  return (
    <header className="fixed top-0 w-full bg-background/95 backdrop-blur-md border-b border-border/40 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* =================================
                        LOGOTIPO DA REPÚBLICA
                    ================================== */}

          <a
            href="#home"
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
              {/* Cabeçalho do menu */}

              <SheetHeader className="p-6 pt-12 border-b border-border text-left">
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

              {/* Opções de navegação */}

              <nav className="flex flex-col gap-2 p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                  Navegação
                </p>

                {navLinks.map((link) => (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={(e) => scrollToSection(e, link.id)}
                    aria-current={
                      activeSection === link.id ? "location" : undefined
                    }
                    className={`flex items-center gap-4 px-4 py-4 rounded-xl border transition-all duration-300 group ${
                      activeSection === link.id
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

              {/* Rodapé do menu */}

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
