
import { useEffect, useState } from "react";

import {
    MapPin,
    GraduationCap,
    Calendar,
    School,
    UserRound,
    Home as HomeIcon
} from "lucide-react";

import {
    Card,
    CardContent,
    CardHeader
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent
} from "@/components/ui/tabs";


// =====================================================
// TIPO DOS DADOS RECEBIDOS DO BANCO
// =====================================================

interface Morador {
    id_morador: number;
    nome_completo: string;
    apelido: string;
    curso: string;
    ano_ingresso: number;
    ano_saida?: number | null;
    foto_url: string | null;
    status_hierarquia: string;
    periodo_ingresso: string | null;
    instituicao: string | null;
    cidade_origem: string | null;
}


// =====================================================
// CORES DAS HIERARQUIAS
// =====================================================

function getHierarchyColor(hierarquia: string) {

    switch (hierarquia) {

        case "Decano":
            return "bg-yellow-500 text-black hover:bg-yellow-600";

        case "Morador":
            return "bg-red-600 text-white hover:bg-red-700";

        case "Semi Bixo":
            return "bg-orange-600 text-white hover:bg-orange-700";

        case "Calouro":
            return "bg-blue-600 text-white hover:bg-blue-700";

        case "Ex-morador":
            return "bg-neutral-600 text-white hover:bg-neutral-700";

        default:
            return "bg-muted text-muted-foreground";
    }
}


// =====================================================
// CARD INDIVIDUAL DO MORADOR
// =====================================================

function ResidentCard({ morador }: { morador: Morador }) {

    // Controla possíveis erros ao carregar a fotografia

    const [erroFoto, setErroFoto] = useState(false);


    // Separa o primeiro nome do restante do nome

    const partesNome = morador.nome_completo.trim().split(/\s+/);

    const primeiroNome = partesNome[0];

    const sobrenome = partesNome.slice(1).join(" ");


    return (

        <Card className="overflow-hidden border-2 hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-2 group">

            <CardHeader className="p-0">


                {/* Fotografia do morador */}

                <div className="relative aspect-square overflow-hidden bg-muted">

                    {morador.foto_url && !erroFoto ? (

                        <img
                            src={morador.foto_url}
                            alt={morador.nome_completo}
                            loading="lazy"
                            onError={() => setErroFoto(true)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                    ) : (

                        <div className="w-full h-full flex items-center justify-center">

                            <UserRound className="w-24 h-24 text-muted-foreground" />

                        </div>

                    )}

                </div>


                {/* Hierarquia */}

                <div className="px-4 pt-4 pb-2">

                    <Badge
                        className={`w-full justify-center py-1.5 font-bold text-xs uppercase tracking-wide border-0 ${getHierarchyColor(morador.status_hierarquia)}`}
                    >

                        {morador.status_hierarquia}

                    </Badge>

                </div>

            </CardHeader>


            <CardContent className="p-4 space-y-3">


                {/* Nome e apelido */}

                <div className="text-center">

                    <h3 className="font-bold text-lg leading-tight">

                        {primeiroNome}{" "}

                        <span className="text-primary">

                            "{morador.apelido}"

                        </span>

                        {" "}{sobrenome}

                    </h3>

                </div>


                {/* Informações acadêmicas */}

                <div className="space-y-2 text-sm text-muted-foreground">


                    {/* Curso */}

                    <div className="flex items-start gap-2">

                        <GraduationCap className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />

                        <span>{morador.curso}</span>

                    </div>


                    {/* Período de ingresso na instituição */}

                    <div className="flex items-center gap-2">

                        <Calendar className="w-4 h-4 text-primary flex-shrink-0" />

                        <span>

                            Período {morador.periodo_ingresso || "Não informado"}

                        </span>

                    </div>


                    {/* Instituição */}

                    <div className="flex items-center gap-2">

                        <School className="w-4 h-4 text-primary flex-shrink-0" />

                        <span>

                            {morador.instituicao || "Não informada"}

                        </span>

                    </div>


                    {/* Cidade de origem */}

                    <div className="flex items-center gap-2">

                        <MapPin className="w-4 h-4 text-primary flex-shrink-0" />

                        <span>

                            {morador.cidade_origem || "Não informada"}

                        </span>

                    </div>


                    {/* Ano de entrada e saída dos ex-moradores */}

                    {morador.status_hierarquia === "Ex-morador" && (

                        <div className="border-t border-border pt-3 mt-3">

                            <div className="flex items-center gap-2">

                                <HomeIcon className="w-4 h-4 text-primary flex-shrink-0" />

                                <span>

                                    {morador.ano_ingresso} — {morador.ano_saida ?? "Não informado"}

                                </span>

                            </div>

                        </div>

                    )}

                </div>

            </CardContent>

        </Card>

    );

}


// =====================================================
// COMPONENTE PRINCIPAL DE MORADORES
// =====================================================

export const Residents = () => {


    // Armazena os moradores atuais

    const [moradores, setMoradores] = useState<Morador[]>([]);


    // Armazena os antigos moradores

    const [exMoradores, setExMoradores] = useState<Morador[]>([]);


    // Controle de carregamento

    const [carregandoMoradores, setCarregandoMoradores] = useState(true);

    const [carregandoExMoradores, setCarregandoExMoradores] = useState(true);


    // Controle de erros

    const [erroMoradores, setErroMoradores] = useState(false);

    const [erroExMoradores, setErroExMoradores] = useState(false);


    // =================================================
    // CONSULTAR OS MORADORES NO BACK-END
    // =================================================

    useEffect(() => {


        // Consulta os moradores atuais

        async function buscarMoradores() {

            try {

                const resposta = await fetch("/api/moradores");

                if (!resposta.ok) {
                    throw new Error("Erro ao consultar moradores");
                }

                const dados: Morador[] = await resposta.json();

                setMoradores(dados);

            } catch (erro) {

                console.error("Erro ao buscar moradores:", erro);

                setErroMoradores(true);

            } finally {

                setCarregandoMoradores(false);

            }

        }


        // Consulta os ex-moradores

        async function buscarExMoradores() {

            try {

                const resposta = await fetch("/api/ex-moradores");

                if (!resposta.ok) {
                    throw new Error("Erro ao consultar ex-moradores");
                }

                const dados: Morador[] = await resposta.json();

                setExMoradores(dados);

            } catch (erro) {

                console.error("Erro ao buscar ex-moradores:", erro);

                setErroExMoradores(true);

            } finally {

                setCarregandoExMoradores(false);

            }

        }


        // Executa as duas consultas

        buscarMoradores();

        buscarExMoradores();

    }, []);


    return (

        <section id="residents" className="py-24 bg-background">

            <div className="container mx-auto px-4">


                {/* Título da seção */}

                <div className="text-center mb-16">

                    <h2 className="text-4xl md:text-5xl font-bold mb-4">

                        Nossos <span className="text-primary">Moradores</span>

                    </h2>

                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">

                        Conheça as pessoas que fazem da DuBodi um lar especial

                    </p>

                </div>


                {/* Abas de moradores */}

                <Tabs defaultValue="atuais" className="max-w-7xl mx-auto">


                    <div className="flex justify-center mb-10">

                        <TabsList className="h-auto p-1">

                            <TabsTrigger
                                value="atuais"
                                className="px-4 py-3 font-semibold"
                            >

                                Moradores atuais

                                {!carregandoMoradores && !erroMoradores && (
                                    ` (${moradores.length})`
                                )}

                            </TabsTrigger>


                            <TabsTrigger
                                value="antigos"
                                className="px-4 py-3 font-semibold"
                            >

                                Ex-moradores

                                {!carregandoExMoradores && !erroExMoradores && (
                                    ` (${exMoradores.length})`
                                )}

                            </TabsTrigger>

                        </TabsList>

                    </div>


                    {/* =================================
                        ABA DE MORADORES ATUAIS
                    ================================== */}

                    <TabsContent value="atuais">


                        {/* Carregamento */}

                        {carregandoMoradores && (

                            <p className="text-center text-muted-foreground">

                                Consultando moradores...

                            </p>

                        )}


                        {/* Erro */}

                        {erroMoradores && (

                            <p className="text-center text-muted-foreground">

                                Não foi possível consultar os moradores.

                            </p>

                        )}


                        {/* Nenhum morador cadastrado */}

                        {!carregandoMoradores &&
                            !erroMoradores &&
                            moradores.length === 0 && (

                                <p className="text-center text-muted-foreground">

                                    Nenhum morador cadastrado.

                                </p>

                            )}


                        {/* Cards dos moradores atuais */}

                        {!carregandoMoradores && !erroMoradores && (

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">

                                {moradores.map((morador) => (

                                    <ResidentCard
                                        key={morador.id_morador}
                                        morador={morador}
                                    />

                                ))}

                            </div>

                        )}

                    </TabsContent>


                    {/* =================================
                        ABA DE EX-MORADORES
                    ================================== */}

                    <TabsContent value="antigos">


                        <p className="text-center text-muted-foreground mb-10">

                            Conheça aqueles que também fazem parte da história da República DuBodi.

                        </p>


                        {/* Carregamento */}

                        {carregandoExMoradores && (

                            <p className="text-center text-muted-foreground">

                                Consultando ex-moradores...

                            </p>

                        )}


                        {/* Erro */}

                        {erroExMoradores && (

                            <p className="text-center text-muted-foreground">

                                Não foi possível consultar os ex-moradores.

                            </p>

                        )}


                        {/* Nenhum ex-morador cadastrado */}

                        {!carregandoExMoradores &&
                            !erroExMoradores &&
                            exMoradores.length === 0 && (

                                <p className="text-center text-muted-foreground">

                                    Nenhum ex-morador cadastrado.

                                </p>

                            )}


                        {/* Cards dos ex-moradores */}

                        {!carregandoExMoradores && !erroExMoradores && (

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">

                                {exMoradores.map((morador) => (

                                    <ResidentCard
                                        key={morador.id_morador}
                                        morador={morador}
                                    />

                                ))}

                            </div>

                        )}

                    </TabsContent>

                </Tabs>

            </div>

        </section>

    );

};
