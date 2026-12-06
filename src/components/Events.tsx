
import { useEffect, useState, useRef } from "react";

import {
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

interface Evento {
    id_evento: number;
    titulo: string;
    ano: number;
    descricao: string;
    tipo: string;
}


// =====================================================
// COMPONENTE EVENTS
// =====================================================

export const Events = () => {

    const [eventos, setEventos] = useState<Evento[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState(false);

    // Referência para controlar a rolagem horizontal
    const timelineRef = useRef<HTMLDivElement>(null);

    // Controle dos botões de navegação
    const [podeVoltar, setPodeVoltar] = useState(false);
    const [podeAvancar, setPodeAvancar] = useState(false);


    // =================================================
    // CONSULTA DOS EVENTOS
    // =================================================

    useEffect(() => {

        async function buscarEventos() {

            try {

                const resposta = await fetch("/api/eventos");

                if (!resposta.ok) {
                    throw new Error("Erro ao consultar eventos");
                }

                const dados: Evento[] = await resposta.json();

                setEventos(dados);

            } catch (erro) {

                console.error("Erro ao buscar eventos:", erro);
                setErro(true);

            } finally {

                setCarregando(false);

            }

        }

        buscarEventos();

    }, []);


    // =================================================
    // CONTROLE DA NAVEGAÇÃO HORIZONTAL
    // =================================================

    function verificarRolagem() {

        const timeline = timelineRef.current;

        if (!timeline) {
            return;
        }

        setPodeVoltar(timeline.scrollLeft > 1);

        setPodeAvancar(
            timeline.scrollLeft + timeline.clientWidth
            < timeline.scrollWidth - 1
        );

    }


    // Verifica a disponibilidade de rolagem após carregar
    // os eventos ou redimensionar a tela

    useEffect(() => {

        verificarRolagem();

        window.addEventListener("resize", verificarRolagem);

        return () => {
            window.removeEventListener("resize", verificarRolagem);
        };

    }, [eventos, carregando]);


    // Movimenta a linha do tempo

    function moverTimeline(direcao: "esquerda" | "direita") {

        const timeline = timelineRef.current;

        if (!timeline) {
            return;
        }

        const distancia = timeline.clientWidth;

        timeline.scrollBy({

            left: direcao === "esquerda"
                ? -distancia
                : distancia,

            behavior: "smooth"

        });

    }


    return (

        <section
            id="events"
            className="py-24 bg-secondary/10 border-y border-border/50 scroll-mt-20"
        >

            <div className="container mx-auto px-4">


                {/* Título da seção */}

                <div className="text-center mb-16">

                    <h2 className="text-4xl md:text-5xl font-bold mb-4">

                        Nossa <span className="text-primary">Trajetória</span>

                    </h2>

                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">

                        Conheça os momentos que marcaram a história
                        da República DuBodi.

                    </p>

                </div>


                {/* Carregamento */}

                {carregando && (

                    <p className="text-center text-muted-foreground">

                        Consultando eventos...

                    </p>

                )}


                {/* Erro */}

                {erro && (

                    <p className="text-center text-muted-foreground">

                        Não foi possível consultar os eventos no momento.

                    </p>

                )}


                {/* Nenhum evento cadastrado */}

                {!carregando && !erro && eventos.length === 0 && (

                    <p className="text-center text-muted-foreground">

                        Nenhum evento disponível no momento.

                    </p>

                )}


                {/* =====================================
                    LINHA DO TEMPO HORIZONTAL
                ====================================== */}

                {!carregando && !erro && eventos.length > 0 && (

                    <div className="max-w-7xl mx-auto">


                        {/* Botões de navegação */}

                        <div className="flex justify-end gap-3 mb-6">

                            <Button
                                variant="outline"
                                size="icon"
                                disabled={!podeVoltar}
                                onClick={() => moverTimeline("esquerda")}
                                className="rounded-full w-12 h-12"
                                aria-label="Eventos anteriores"
                            >

                                <ChevronLeft className="w-6 h-6" />

                            </Button>


                            <Button
                                variant="outline"
                                size="icon"
                                disabled={!podeAvancar}
                                onClick={() => moverTimeline("direita")}
                                className="rounded-full w-12 h-12"
                                aria-label="Próximos eventos"
                            >

                                <ChevronRight className="w-6 h-6" />

                            </Button>

                        </div>


                        {/* Área de rolagem horizontal */}

                        <div
                            ref={timelineRef}
                            onScroll={verificarRolagem}
                            tabIndex={0}
                            aria-label="Linha do tempo histórica"
                            className="overflow-x-auto pb-6 snap-x snap-mandatory focus-visible:outline-primary"
                        >


                            {/* Container dos eventos */}

                            <div className="flex w-max min-w-full items-stretch">


                                {eventos.map((evento, index) => (

                                    <div
                                        key={evento.id_evento}
                                        className="w-[280px] md:w-[340px] flex-shrink-0 snap-start px-3 flex flex-col"
                                    >


                                        {/* Ano do evento */}

                                        <h3 className="text-4xl font-extrabold text-primary text-center mb-6">

                                            {evento.ano}

                                        </h3>


                                        {/* Marcador e linha horizontal */}

                                        <div className="relative flex justify-center items-center mb-8">


                                            {/* Linha à esquerda */}

                                            {index > 0 && (

                                                <div className="absolute right-1/2 -left-3 h-1 bg-primary/40" />

                                            )}


                                            {/* Linha à direita */}

                                            {index < eventos.length - 1 && (

                                                <div className="absolute left-1/2 -right-3 h-1 bg-primary/40" />

                                            )}


                                            {/* Marcador circular */}

                                            <div className="relative z-10 w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg">

                                                <CalendarDays className="w-6 h-6" />

                                            </div>

                                        </div>


                                        {/* Card do evento */}

                                        <Card className="flex-1 border-2 hover:border-primary transition-all duration-300 hover:shadow-xl">

                                            <CardContent className="p-6 space-y-4">


                                                {/* Tipo do evento */}

                                                <Badge className="bg-primary/10 text-primary hover:bg-primary/20">

                                                    {evento.tipo}

                                                </Badge>


                                                {/* Título */}

                                                <h4 className="text-xl font-bold break-words">

                                                    {evento.titulo}

                                                </h4>


                                                {/* Descrição */}

                                                <p className="text-muted-foreground leading-relaxed whitespace-pre-line break-words">

                                                    {evento.descricao}

                                                </p>

                                            </CardContent>

                                        </Card>

                                    </div>

                                ))}

                            </div>

                        </div>


                        {/* Orientação de navegação */}

                        {(podeVoltar || podeAvancar) && (

                            <p className="text-center text-sm text-muted-foreground mt-6">

                                Deslize para conhecer mais momentos da nossa história.

                            </p>

                        )}

                    </div>

                )}

            </div>

        </section>

    );

};
