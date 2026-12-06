
import { useState, useEffect } from "react";

import type { FormEvent } from "react";

import {
    Home as HomeIcon,
    Send,
    CheckCircle2,
    AlertCircle
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";


// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface Quarto {
    id_quarto: number;
    nome_identificador: string;
    vagas_disponiveis: number | string;
}


interface Formulario {
    nome_interessado: string;
    curso_pretendido: string;
    telefone_whatsapp: string;
    observacao: string;
    id_quarto_desejado: string;
}


// Valores iniciais dos campos

const formularioInicial: Formulario = {

    nome_interessado: "",
    curso_pretendido: "",
    telefone_whatsapp: "",
    observacao: "",
    id_quarto_desejado: ""

};


// =====================================================
// COMPONENTE INTEREST FORM
// =====================================================

export const InterestForm = () => {

    const [formulario, setFormulario] =
        useState<Formulario>(formularioInicial);

    const [quartos, setQuartos] = useState<Quarto[]>([]);

    const [carregandoQuartos, setCarregandoQuartos] =
        useState(true);

    const [erroQuartos, setErroQuartos] = useState(false);

    const [enviando, setEnviando] = useState(false);

    const [sucesso, setSucesso] = useState("");

    const [erro, setErro] = useState("");


    // =================================================
    // CONSULTAR QUARTOS COM VAGAS
    // =================================================

    async function buscarQuartos() {

        setCarregandoQuartos(true);
        setErroQuartos(false);

        try {

            const resposta = await fetch("/api/vagas");

            if (!resposta.ok) {
                throw new Error("Erro ao consultar vagas");
            }

            const dados: Quarto[] = await resposta.json();

            setQuartos(dados);

        } catch (erro) {

            console.error("Erro ao consultar quartos:", erro);

            setErroQuartos(true);

            setQuartos([]);

        } finally {

            setCarregandoQuartos(false);

        }

    }


    useEffect(() => {

        buscarQuartos();

    }, []);


    // =================================================
    // ATUALIZAR OS CAMPOS DO FORMULÁRIO
    // =================================================

    function atualizarCampo(
        campo: keyof Formulario,
        valor: string
    ) {

        setFormulario((anterior) => ({

            ...anterior,

            [campo]: valor

        }));

        setSucesso("");
        setErro("");

    }


    // =================================================
    // ENVIAR FORMULÁRIO PARA O BACK-END
    // =================================================

    async function enviarFormulario(e: FormEvent<HTMLFormElement>) {

        e.preventDefault();

        if (enviando) {
            return;
        }

        setErro("");
        setSucesso("");
        setEnviando(true);

        try {

            // Prepara os dados para o envio

            const dados = {

                nome_interessado:
                    formulario.nome_interessado.trim(),

                curso_pretendido:
                    formulario.curso_pretendido.trim(),

                telefone_whatsapp:
                    formulario.telefone_whatsapp.trim(),

                observacao:
                    formulario.observacao.trim() || null,

                id_quarto_desejado:
                    formulario.id_quarto_desejado
                        ? Number(formulario.id_quarto_desejado)
                        : null

            };


            // Requisição POST

            const resposta = await fetch("/api/interessados", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(dados)

            });


            const resultado = await resposta.json();


            // Verifica se o cadastro foi realizado

            if (!resposta.ok) {

                // Atualiza as vagas se o quarto ficou indisponível

                if (resposta.status === 409) {

                    setFormulario((anterior) => ({

                        ...anterior,

                        id_quarto_desejado: ""

                    }));

                    await buscarQuartos();

                }

                throw new Error(
                    resultado.mensagem ||
                    "Erro ao enviar formulário."
                );

            }


            // Mensagem de sucesso

            setSucesso(
                "Interesse cadastrado com sucesso! Entraremos em contato pelo WhatsApp informado."
            );


            // Limpa o formulário

            setFormulario(formularioInicial);

        } catch (erro) {

            setErro(

                erro instanceof Error
                    ? erro.message
                    : "Não foi possível enviar o formulário."

            );

        } finally {

            setEnviando(false);

        }

    }


    return (

        <Card
            id="interesse"
            className="border-2 border-border mb-12 scroll-mt-24"
        >

            <CardContent className="p-6 md:p-8">


                {/* Título do formulário */}

                <div className="flex items-center gap-4 mb-4">

                    <div className="bg-primary/10 p-3 rounded-xl">

                        <HomeIcon className="w-8 h-8 text-primary" />

                    </div>

                    <h3 className="text-2xl md:text-3xl font-bold">

                        Quer morar na{" "}

                        <span className="text-primary">

                            DuBodi?

                        </span>

                    </h3>

                </div>


                <p className="text-muted-foreground mb-8">

                    Preencha o formulário abaixo e entraremos
                    em contato para conversar melhor.

                </p>


                <form
                    onSubmit={enviarFormulario}
                    className="space-y-6"
                >


                    {/* Nome completo */}

                    <div className="space-y-2">

                        <Label htmlFor="nome_interessado">

                            Nome completo *

                        </Label>

                        <Input
                            id="nome_interessado"
                            placeholder="Digite seu nome completo"
                            value={formulario.nome_interessado}
                            onChange={(e) =>
                                atualizarCampo(
                                    "nome_interessado",
                                    e.target.value
                                )
                            }
                            maxLength={150}
                            autoComplete="name"
                            required
                        />

                    </div>


                    {/* Curso e telefone */}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">


                        {/* Curso pretendido */}

                        <div className="space-y-2">

                            <Label htmlFor="curso_pretendido">

                                Curso pretendido *

                            </Label>

                            <Input
                                id="curso_pretendido"
                                placeholder="Ex.: Sistemas de Informação"
                                value={formulario.curso_pretendido}
                                onChange={(e) =>
                                    atualizarCampo(
                                        "curso_pretendido",
                                        e.target.value
                                    )
                                }
                                maxLength={100}
                                required
                            />

                        </div>


                        {/* Telefone */}

                        <div className="space-y-2">

                            <Label htmlFor="telefone_whatsapp">

                                Telefone / WhatsApp *

                            </Label>

                            <Input
                                id="telefone_whatsapp"
                                type="tel"
                                placeholder="(00) 00000-0000"
                                value={formulario.telefone_whatsapp}
                                onChange={(e) =>
                                    atualizarCampo(
                                        "telefone_whatsapp",
                                        e.target.value
                                    )
                                }
                                maxLength={20}
                                autoComplete="tel"
                                required
                            />

                        </div>

                    </div>


                    {/* Quarto desejado */}

                    <div className="space-y-2">

                        <Label htmlFor="id_quarto_desejado">

                            Quarto desejado (opcional)

                        </Label>

                        <select
                            id="id_quarto_desejado"
                            value={formulario.id_quarto_desejado}
                            onChange={(e) =>
                                atualizarCampo(
                                    "id_quarto_desejado",
                                    e.target.value
                                )
                            }
                            disabled={carregandoQuartos || erroQuartos}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                        >

                            <option value="">

                                Sem preferência

                            </option>

                            {quartos.map((quarto) => (

                                <option
                                    key={quarto.id_quarto}
                                    value={quarto.id_quarto}
                                >

                                    {quarto.nome_identificador}

                                    {" — "}

                                    {quarto.vagas_disponiveis}

                                    {Number(quarto.vagas_disponiveis) === 1
                                        ? " vaga disponível"
                                        : " vagas disponíveis"}

                                </option>

                            ))}

                        </select>


                        {carregandoQuartos && (

                            <p className="text-xs text-muted-foreground">

                                Consultando vagas disponíveis...

                            </p>

                        )}


                        {erroQuartos && (

                            <p className="text-xs text-muted-foreground">

                                Não foi possível consultar as vagas.
                                Você ainda pode enviar seu interesse
                                sem indicar um quarto.

                            </p>

                        )}


                        {!carregandoQuartos &&
                            !erroQuartos &&
                            quartos.length === 0 && (

                                <p className="text-xs text-muted-foreground">

                                    Não há vagas disponíveis no momento.
                                    Você ainda pode registrar seu interesse.

                                </p>

                            )}

                    </div>


                    {/* Observações */}

                    <div className="space-y-2">

                        <Label htmlFor="observacao">

                            Observações (opcional)

                        </Label>

                        <Textarea
                            id="observacao"
                            placeholder="Conte um pouco sobre você ou deixe alguma dúvida..."
                            value={formulario.observacao}
                            onChange={(e) =>
                                atualizarCampo(
                                    "observacao",
                                    e.target.value
                                )
                            }
                            maxLength={500}
                            rows={4}
                        />

                        <p className="text-xs text-muted-foreground text-right">

                            {formulario.observacao.length}/500

                        </p>

                    </div>


                    {/* Mensagem de sucesso */}

                    {sucesso && (

                        <div
                            role="status"
                            className="flex items-start gap-3 p-4 rounded-lg bg-green-500/10 border border-green-500/30 text-green-500"
                        >

                            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />

                            <p>{sucesso}</p>

                        </div>

                    )}


                    {/* Mensagem de erro */}

                    {erro && (

                        <div
                            role="alert"
                            className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive"
                        >

                            <AlertCircle className="w-5 h-5 flex-shrink-0" />

                            <p>{erro}</p>

                        </div>

                    )}


                    {/* Informação sobre o cadastro */}

                    <p className="text-xs text-muted-foreground">

                        Seus dados serão utilizados para contato
                        sobre o interesse em morar na república.
                        O envio deste formulário não garante uma vaga.

                    </p>


                    {/* Botão de envio */}

                    <Button
                        type="submit"
                        disabled={enviando}
                        className="w-full font-semibold"
                        size="lg"
                    >

                        <Send className="w-5 h-5 mr-2" />

                        {enviando
                            ? "Enviando..."
                            : "Enviar interesse"}

                    </Button>

                </form>

            </CardContent>

        </Card>

    );

};
