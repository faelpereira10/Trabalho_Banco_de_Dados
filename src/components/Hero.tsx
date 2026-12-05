
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroBackground from "./assets/logoDouradoDuBodi.jpg";


// Dados recebidos do back-end

interface Quarto {
    id_quarto: number;
    vagas_disponiveis: number | string;
}


export const Hero = () => {

    const [totalVagas, setTotalVagas] = useState<number | null>(null);
    const [erro, setErro] = useState(false);


    // Consulta as vagas disponíveis

    useEffect(() => {

        async function buscarVagas() {
            try {
                const resposta = await fetch("/api/vagas");

                if (!resposta.ok) {
                    throw new Error("Erro ao consultar vagas");
                }

                const quartos: Quarto[] = await resposta.json();

                let total = 0;

                for (const quarto of quartos) {
                    total += Number(quarto.vagas_disponiveis);
                }

                setTotalVagas(total);

            } catch (erro) {
                console.error("Erro ao buscar vagas:", erro);
                setErro(true);
            }
        }

        buscarVagas();

    }, []);


    // Navegação entre as seções

    const scrollToSection = (id: string) => {
        document.getElementById(id)?.scrollIntoView({
            behavior: "smooth"
        });
    };


    // Texto apresentado no indicador de vagas

    function textoVagas() {

        if (erro) {
            return "Consulte nossas vagas";
        }

        if (totalVagas === null) {
            return "Consultando vagas...";
        }

        if (totalVagas === 0) {
            return "Sem vagas no momento";
        }

        if (totalVagas === 1) {
            return "1 vaga disponível";
        }

        return `${totalVagas} vagas disponíveis`;
    }


    return (

        <section
            id="home"
            className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary/20 via-background to-accent/10 pt-20"
        >

            {/* Imagem de fundo */}

            <div
                className="absolute inset-0 -z-30 bg-center bg-cover brightness-75"
                style={{
                    backgroundImage: `url(${heroBackground})`
                }}
            />

            {/* Película para legibilidade */}

            <div className="absolute inset-0 -z-20 bg-black/55" />


            {/* Textura do fundo */}

            <div className="absolute inset-0 -z-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNnpNMCA2MGMwLTMuMzEzIDIuNjg2LTYgNi02czYgMi42ODYgNiA2IiBmaWxsPSIjZGJhKDIzMSwgNzYsIDYwLCAwLjA1KSIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9nPjwvc3ZnPg==')] opacity-30" />


            {/* Indicador dinâmico de vagas */}

            <div className="absolute top-28 right-4 md:right-8 bg-accent text-accent-foreground px-6 py-3 rounded-full shadow-lg font-bold animate-pulse z-20 border border-primary/20">
                🏠 {textoVagas()}
            </div>


            <div className="container mx-auto px-4 py-20 relative z-10">

                <div className="text-center animate-fade-in">

                    <h1 className="text-5xl md:text-7xl font-bold text-foreground mb-4 tracking-tight">

                        República

                        <span className="relative inline-block ml-3">

                            {/* Camada vermelha */}

                            <span className="
                                absolute inset-0 -z-20
                                text-transparent
                                font-extrabold
                                [-webkit-text-stroke:18px_#D62828]
                                md:[-webkit-text-stroke:18px_#D62828]
                                [paint-order:stroke_fill]
                            ">
                                DuBodi
                            </span>


                            {/* Camada branca */}

                            <span className="
                                absolute inset-0 -z-10
                                text-transparent
                                font-extrabold
                                [-webkit-text-stroke:5px_white]
                                md:[-webkit-text-stroke:7px_white]
                                [paint-order:stroke_fill]
                            ">
                                DuBodi
                            </span>


                            {/* Camada preta */}

                            <span className="
                                relative z-10
                                text-black
                                font-extrabold
                            ">
                                DuBodi
                            </span>

                        </span>

                    </h1>


                    <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-2xl mx-auto font-light">
                        Tradição, Amizade e Excelência Acadêmica em João Monlevade
                    </p>


                    <div className="flex flex-col sm:flex-row gap-4 justify-center">

                        <Button
                            size="lg"
                            className="text-lg font-semibold shadow-lg shadow-primary/20"
                            onClick={() => scrollToSection("about")}
                        >
                            Conheça a Casa
                        </Button>


                        <Button
                            size="lg"
                            variant="outline"
                            className="text-lg font-semibold"
                            onClick={() => scrollToSection("residents")}
                        >
                            Moradores
                        </Button>

                    </div>

                </div>

            </div>


            {/* Botão para rolar a página */}

            <button
                onClick={() => scrollToSection("about")}
                className="absolute bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground hover:text-primary transition-colors animate-bounce cursor-pointer"
                aria-label="Rolar para baixo"
            >
                <ChevronDown size={40} />
            </button>

        </section>

    );
};
