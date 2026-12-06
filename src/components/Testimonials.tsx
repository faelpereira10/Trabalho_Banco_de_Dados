
import { useEffect, useState, useRef } from "react";

import {
    Quote,
    UserRound,
    CalendarDays,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";


// =====================================================
// TIPO DOS DADOS RECEBIDOS DO BANCO
// =====================================================

interface Depoimento {
    id_depoimento: number;
    nome_exibicao: string;
    vinculo: string;
    mensagem: string;
    data_envio: string | null;
}


// =====================================================
// COMPONENTE TESTIMONIALS
// =====================================================

export const Testimonials = () => {

    const [depoimentos, setDepoimentos] = useState<Depoimento[]>([]);

    const [carregando, setCarregando] = useState(true);

    const [erro, setErro] = useState(false);


    // Controle da rolagem horizontal

    const depoimentosRef = useRef<HTMLDivElement>(null);

    const [podeVoltar, setPodeVoltar] = useState(false);

    const [podeAvancar, setPodeAvancar] = useState(false);


    // =================================================
    // CONSULTAR DEPOIMENTOS APROVADOS
    // =================================================

    useEffect(() => {

        async function buscarDepoimentos() {

            try {

                const resposta = await fetch("/api/depoimentos");

                if (!resposta.ok) {
                    throw new Error("Erro ao consultar depoimentos");
                }

                const dados: Depoimento[] = await resposta.json();

                setDepoimentos(dados);

            } catch (erro) {

                console.error("Erro ao buscar depoimentos:", erro);

                setErro(true);

            } finally {

                setCarregando(false);

            }

        }

        buscarDepoimentos();

    }, []);


    // =================================================
    // FORMATAÇÃO DA DATA
    // =================================================

    function formatarData(data: string | null) {

        if (!data) {
            return "Data não informada";
        }

        const dataFormatada = new Date(data);

        if (Number.isNaN(dataFormatada.getTime())) {
            return "Data não informada";
        }

        return dataFormatada.toLocaleDateString("pt-BR");

    }


    // =================================================
    // CONTROLE DA ROLAGEM HORIZONTAL
    // =================================================

    function verificarRolagem() {

        const container = depoimentosRef.current;

        if (!container) {
            return;
        }

        setPodeVoltar(container.scrollLeft > 1);

        setPodeAvancar(
            container.scrollLeft + container.clientWidth
            < container.scrollWidth - 1
        );

    }


    useEffect(() => {

        verificarRolagem();

        window.addEventListener("resize", verificarRolagem);

        return () => {
            window.removeEventListener("resize", verificarRolagem);
        };

    }, [depoimentos, carregando]);


    // Movimenta os cards horizontalmente

    function moverDepoimentos(direcao: "esquerda" | "direita") {

        const container = depoimentosRef.current;

        if (!container) {
            return;
        }

        const distancia = container.clientWidth;

        container.scrollBy({

            left: direcao === "esquerda"
                ? -distancia
                : distancia,

            behavior: "smooth"

        });

    }


    return (

        <section
            id="testimonials"
            className="py-24 bg-background scroll-mt-20"
        >

            <div className="container mx-auto px-4">


                {/* Título da seção */}

                <div className="text-center mb-16">

                    <h2 className="text-4xl md:text-5xl font-bold mb-4">

                        Livro de <span className="text-primary">Visitas</span>

                    </h2>

                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">

                        Histórias, experiências e lembranças de quem
                        faz parte da nossa trajetória.

                    </p>

                </div>


                {/* Mensagem de carregamento */}

                {carregando && (

                    <p className="text-center text-muted-foreground">

                        Consultando depoimentos...

                    </p>

                )}


                {/* Mensagem de erro */}

                {erro && (

                    <p className="text-center text-muted-foreground">

                        Não foi possível consultar os depoimentos
                        no momento.

                    </p>

                )}


                {/* Nenhum depoimento aprovado */}

                {!carregando && !erro && depoimentos.length === 0 && (

                    <p className="text-center text-muted-foreground">

                        Nenhum depoimento disponível no momento.

                    </p>

                )}


                {/* =====================================
                    CARROSSEL DE DEPOIMENTOS
                ====================================== */}

                {!carregando && !erro && depoimentos.length > 0 && (

                    <div className="max-w-7xl mx-auto">


                        {/* Botões de navegação */}

                        <div className="flex justify-end gap-3 mb-6">

                            <Button
                                variant="outline"
                                size="icon"
                                disabled={!podeVoltar}
                                onClick={() => moverDepoimentos("esquerda")}
                                className="rounded-full w-12 h-12"
                                aria-label="Depoimentos anteriores"
                            >

                                <ChevronLeft className="w-6 h-6" />

                            </Button>


                            <Button
                                variant="outline"
                                size="icon"
                                disabled={!podeAvancar}
                                onClick={() => moverDepoimentos("direita")}
                                className="rounded-full w-12 h-12"
                                aria-label="Próximos depoimentos"
                            >

                                <ChevronRight className="w-6 h-6" />

                            </Button>

                        </div>


                        {/* Área de rolagem horizontal */}

                        <div
                            ref={depoimentosRef}
                            onScroll={verificarRolagem}
                            tabIndex={0}
                            aria-label="Depoimentos da República DuBodi"
                            className="overflow-x-auto pb-6 snap-x snap-mandatory focus-visible:outline-primary"
                        >


                            <div className="flex w-max min-w-full items-stretch">


                                {depoimentos.map((depoimento) => (

                                    <div
                                        key={depoimento.id_depoimento}
                                        className="w-[280px] md:w-[380px] flex-shrink-0 snap-start px-3 flex"
                                    >

                                        <Card className="w-full border-2 hover:border-primary transition-all duration-300 hover:shadow-xl">


                                            <CardContent className="p-6 h-full flex flex-col">


                                                {/* Ícone de aspas */}

                                                <Quote className="w-12 h-12 text-primary mb-6" />


                                                {/* Mensagem do depoimento */}

                                                <blockquote className="text-lg italic text-muted-foreground leading-relaxed whitespace-pre-line break-words mb-8">

                                                    "{depoimento.mensagem}"

                                                </blockquote>


                                                {/* Informações do autor */}

                                                <div className="border-t border-border pt-6 mt-auto">


                                                    <div className="flex items-center gap-4">


                                                        {/* Ícone do autor */}

                                                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">

                                                            <UserRound className="w-6 h-6 text-primary" />

                                                        </div>


                                                        <div className="min-w-0">


                                                            {/* Nome */}

                                                            <h3 className="font-bold text-lg break-words mb-1">

                                                                {depoimento.nome_exibicao}

                                                            </h3>


                                                            {/* Vínculo com a república */}

                                                            <Badge className="bg-primary/10 text-primary hover:bg-primary/20">

                                                                {depoimento.vinculo}

                                                            </Badge>

                                                        </div>

                                                    </div>


                                                    {/* Data de envio */}

                                                    <div className="flex items-center gap-2 mt-4 text-sm text-muted-foreground">

                                                        <CalendarDays className="w-4 h-4 text-primary" />

                                                        <span>

                                                            {formatarData(
                                                                depoimento.data_envio
                                                            )}

                                                        </span>

                                                    </div>

                                                </div>

                                            </CardContent>

                                        </Card>

                                    </div>

                                ))}

                            </div>

                        </div>


                        {/* Orientação de navegação */}

                        {(podeVoltar || podeAvancar) && (

                            <p className="text-center text-sm text-muted-foreground mt-6">

                                Deslize para conhecer mais histórias.

                            </p>

                        )}

                    </div>

                )}

            </div>

        </section>

    );

};
