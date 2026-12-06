
import { useEffect, useState } from "react";

import {
    Users,
    Home as HomeIcon,
    Award,
    Bed,
    Bath,
    Wifi,
    BookOpen,
    Tv
} from "lucide-react";

import { Badge } from "@/components/ui/badge";


// =====================================================
// TIPO DOS DADOS RECEBIDOS DO BANCO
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


// =====================================================
// COMPONENTE ABOUT
// =====================================================

export const About = () => {

    // Armazena os quartos recuperados do banco

    const [quartos, setQuartos] = useState<Quarto[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState(false);


    // Consulta os quartos ao carregar o componente

    useEffect(() => {

        async function buscarQuartos() {

            try {

                const resposta = await fetch("/api/quartos");

                if (!resposta.ok) {
                    throw new Error("Erro ao consultar quartos");
                }

                const dados: Quarto[] = await resposta.json();

                setQuartos(dados);

            } catch (erro) {

                console.error("Erro ao buscar quartos:", erro);

                setErro(true);

            } finally {

                setCarregando(false);

            }
        }

        buscarQuartos();

    }, []);


    // Características da estrutura da república

    const features = [
        {
            icon: Bed,

            title: carregando || erro
                ? "Quartos Espaçosos"
                : `${quartos.length} Quartos Espaçosos`,

            description: "Suítes e quartos equipados para maior conforto e privacidade."
        },

        {
            icon: Bath,
            title: "4 Banheiros",
            description: "Total de 4 banheiros completos, garantindo comodidade para todos."
        },

        {
            icon: Wifi,
            title: "Internet 700 MB",
            description: "Fibra óptica de alta velocidade, ideal para estudos, EAD e entretenimento."
        },

        {
            icon: BookOpen,
            title: "Ambiente de Estudos",
            description: "Espaços silenciosos e organizados, perfeitos para focar nos estudos."
        },

        {
            icon: Tv,
            title: "Serviços de Streaming",
            description: "Acesso completo a todas as principais plataformas de streaming."
        },

        {
            icon: HomeIcon,
            title: "Totalmente Mobiliada",
            description: "Casa equipada com tudo que você precisa: móveis, eletrodomésticos e utensílios."
        }
    ];


    // Define o texto de disponibilidade do quarto

    function textoVagas(vagas: number) {

        if (vagas <= 0) {
            return "Sem vagas";
        }

        if (vagas === 1) {
            return "1 vaga disponível";
        }

        return `${vagas} vagas disponíveis`;
    }


    return (

        <section id="about" className="py-24 bg-background">

            <div className="container mx-auto px-4">


                {/* =====================================
                    HISTÓRIA DA REPÚBLICA
                ====================================== */}

                <div className="max-w-4xl mx-auto mb-20">

                    <h2 className="text-4xl md:text-5xl font-bold text-center mb-12">

                        Nossa <span className="text-primary">História</span>

                    </h2>


                    <div className="bg-card p-8 md:p-12 rounded-2xl shadow-lg border-2 border-border/50">

                        <div className="prose prose-lg max-w-none dark:prose-invert">

                            <p className="text-lg text-muted-foreground leading-relaxed mb-6">

                                Fundada em 18 de março de 2010, a República DuBodi nasceu da iniciativa de quatro estudantes visionários. Inicialmente, o objetivo era acolher alunos que faziam parte da Ordem DeMolay, mas, com o passar dos anos, nossos horizontes se expandiram. Esse critério foi deixado de lado para acolher diversos alunos, prezando pela diversidade e pela integração.

                            </p>


                            <p className="text-lg text-muted-foreground leading-relaxed mb-6">

                                Ao longo de mais de uma década, construímos um legado de companheirismo, união, parceria e respeito. Para nós, viver em república vai muito além de dividir um teto, trata-se de pensar no coletivo, criar vínculos verdadeiros e interagir com todos da casa e com outras repúblicas.

                            </p>


                            <p className="text-lg text-muted-foreground leading-relaxed mb-6">

                                O nome e o símbolo do 'Bode' representam a nossa identidade, marcada pela persistência e pelo compromisso com a república. Aqui, repudiamos o individualismo e a falta de responsabilidade, buscando sempre desenvolver a parte social e acadêmica de cada morador, fazendo a DuBodi alcançar novos lugares.

                            </p>


                            {/* Valores da república */}

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">


                                {/* Fraternidade */}

                                <div className="text-center p-6 bg-secondary/20 rounded-xl hover:bg-secondary/30 transition-colors">

                                    <Users className="w-12 h-12 text-primary mx-auto mb-3" />

                                    <h3 className="font-bold text-xl mb-2">
                                        Fraternidade
                                    </h3>

                                    <p className="text-sm text-muted-foreground">
                                        União que vai além da graduação
                                    </p>

                                </div>


                                {/* Lar acolhedor */}

                                <div className="text-center p-6 bg-accent/10 rounded-xl hover:bg-accent/20 transition-colors">

                                    <HomeIcon className="w-12 h-12 text-accent-foreground mx-auto mb-3" />

                                    <h3 className="font-bold text-xl mb-2">
                                        Lar Acolhedor
                                    </h3>

                                    <p className="text-sm text-muted-foreground">
                                        Conforto e estrutura de primeira
                                    </p>

                                </div>


                                {/* Tradição */}

                                <div className="text-center p-6 bg-secondary/20 rounded-xl hover:bg-secondary/30 transition-colors">

                                    <Award className="w-12 h-12 text-primary mx-auto mb-3" />

                                    <h3 className="font-bold text-xl mb-2">
                                        Tradição
                                    </h3>

                                    <p className="text-sm text-muted-foreground">
                                        Valores que resistem ao tempo
                                    </p>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>


                {/* =====================================
                    ESTRUTURA DA REPÚBLICA
                ====================================== */}

                <div className="mt-24">

                    <div className="text-center mb-16">

                        <h2 className="text-4xl md:text-5xl font-bold mb-4">

                            Estrutura <span className="text-primary">Premium</span>

                        </h2>

                        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                            Tudo que você precisa para uma experiência universitária completa
                        </p>

                    </div>


                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">

                        {features.map((feature, index) => (

                            <div
                                key={index}
                                className="bg-card p-8 rounded-2xl border-2 border-border hover:border-primary transition-all hover:shadow-xl hover:-translate-y-1 group"
                            >

                                <div className="mb-6 inline-block">

                                    <div className="bg-primary/10 p-4 rounded-xl group-hover:bg-primary/20 transition-colors group-hover:scale-110 transform duration-300">

                                        <feature.icon className="w-10 h-10 text-primary" />

                                    </div>

                                </div>


                                <h3 className="text-2xl font-bold mb-3">
                                    {feature.title}
                                </h3>


                                <p className="text-muted-foreground leading-relaxed">
                                    {feature.description}
                                </p>

                            </div>

                        ))}

                    </div>

                </div>


                {/* =====================================
                    QUARTOS DA REPÚBLICA
                ====================================== */}

                <div className="mt-24" id="quartos">

                    <div className="text-center mb-12">

                        <h2 className="text-4xl md:text-5xl font-bold mb-4">

                            Nossos <span className="text-primary">Quartos</span>

                        </h2>

                        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">

                            Conheça a estrutura e a disponibilidade dos nossos quartos.

                        </p>

                    </div>


                    {/* Mensagem de carregamento */}

                    {carregando && (

                        <p className="text-center text-muted-foreground">

                            Consultando quartos...

                        </p>

                    )}


                    {/* Mensagem de erro */}

                    {erro && (

                        <p className="text-center text-muted-foreground">

                            Não foi possível consultar os quartos no momento.

                        </p>

                    )}


                    {/* Nenhum quarto cadastrado */}

                    {!carregando && !erro && quartos.length === 0 && (

                        <p className="text-center text-muted-foreground">

                            Nenhum quarto cadastrado.

                        </p>

                    )}


                    {/* Exibição dos quartos */}

                    {!carregando && !erro && (

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">

                            {quartos.map((quarto) => (

                                <div
                                    key={quarto.id_quarto}
                                    className="bg-card p-6 rounded-2xl border-2 border-border hover:border-primary transition-all hover:shadow-xl"
                                >

                                    {/* Nome do quarto */}

                                    <div className="flex items-center gap-3 mb-4">

                                        <Bed className="w-8 h-8 text-primary" />

                                        <h3 className="text-xl font-bold">

                                            {quarto.nome_identificador}

                                        </h3>

                                    </div>


                                    {/* Disponibilidade */}

                                    <Badge
                                        className={
                                            Number(quarto.vagas_disponiveis) > 0
                                                ? "bg-green-600 text-white hover:bg-green-700 mb-4"
                                                : "bg-muted text-muted-foreground mb-4"
                                        }
                                    >

                                        {textoVagas(
                                            Number(quarto.vagas_disponiveis)
                                        )}

                                    </Badge>


                                    {/* Descrição */}

                                    <p className="text-muted-foreground mb-6">

                                        {quarto.descricao || "Sem descrição cadastrada."}

                                    </p>


                                    {/* Representação das vagas */}

                                    <div className="flex flex-wrap gap-2 mb-6">

                                        {Array.from(
                                            { length: quarto.capacidade_maxima },

                                            (_, index) => (

                                                <div
                                                    key={index}
                                                    className="bg-secondary/10 p-3 rounded-lg"
                                                    title={
                                                        index < Number(quarto.ocupantes)
                                                            ? "Vaga ocupada"
                                                            : "Vaga disponível"
                                                    }
                                                >

                                                    <Bed
                                                        className={
                                                            index < Number(quarto.ocupantes)
                                                                ? "w-6 h-6 text-muted-foreground"
                                                                : "w-6 h-6 text-green-500"
                                                        }
                                                    />

                                                </div>

                                            )
                                        )}

                                    </div>


                                    {/* Informações de ocupação */}

                                    <div className="border-t border-border pt-4 space-y-3">

                                        <div className="flex justify-between">

                                            <span className="text-muted-foreground">
                                                Capacidade
                                            </span>

                                            <span className="font-semibold">

                                                {quarto.capacidade_maxima}

                                            </span>

                                        </div>


                                        <div className="flex justify-between">

                                            <span className="text-muted-foreground">
                                                Ocupantes
                                            </span>

                                            <span className="font-semibold">

                                                {quarto.ocupantes}

                                            </span>

                                        </div>


                                        <div className="flex justify-between">

                                            <span className="text-muted-foreground">
                                                Vagas livres
                                            </span>

                                            <span className="font-semibold text-green-500">

                                                {quarto.vagas_disponiveis}

                                            </span>

                                        </div>

                                    </div>


                                    {/* Comodidades */}

                                    <div className="border-t border-border mt-4 pt-4">

                                        <h4 className="font-semibold mb-2">

                                            Comodidades

                                        </h4>

                                        <p className="text-sm text-muted-foreground">

                                            {quarto.comodidades || "Não informadas."}

                                        </p>

                                    </div>

                                </div>

                            ))}

                        </div>

                    )}

                </div>

            </div>

        </section>

    );

};
