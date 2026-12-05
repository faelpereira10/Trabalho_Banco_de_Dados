
import { useState } from "react";
import { X } from "lucide-react";

import { Card } from "@/components/ui/card";

import {
    Dialog,
    DialogContent,
    DialogClose,
    DialogTitle
} from "@/components/ui/dialog";


// =====================================================
// IMPORTAÇÃO DAS FOTOGRAFIAS DA CASA
// =====================================================

// Sala

import Sala from "./assets/fotoCasa/Sala (1).jpeg";
import Sala1 from "./assets/fotoCasa/Sala (2).jpeg";
import Sala2 from "./assets/fotoCasa/Sala (3).jpeg";


// Cozinha

import Cozinha from "./assets/fotoCasa/Cozinha 1.jpeg";
import Cozinha1 from "./assets/fotoCasa/Cozinha 2.jpeg";
import Cozinha2 from "./assets/fotoCasa/Cozinha 3.jpeg";


// Suíte 01

import QuartoDory from "./assets/fotoCasa/QuartoDory (1).jpeg";
import QuartoDory1 from "./assets/fotoCasa/QuartoDory (2).jpeg";
import QuartoDory3 from "./assets/fotoCasa/QuartoDory (3).jpeg";

import BanheiroDory from "./assets/fotoCasa/BanheiroDory (1).jpeg";
import BanheiroDory2 from "./assets/fotoCasa/BanheiroDory (2).jpeg";


// Suíte 02

import QuartoTaliba from "./assets/fotoCasa/QuartoTaliba.jpeg";


// Demais quartos

import Quartofalazada from "./assets/fotoCasa/QuartoFalazada.jpeg";
import Quartocasado from "./assets/fotoCasa/QuartoCasado.jpeg";


// Banheiros

import Banheiro from "./assets/fotoCasa/Banheiro.jpeg";
import Banheiro2 from "./assets/fotoCasa/Banheiro2.jpeg";
import Lavabo from "./assets/fotoCasa/Lavabo.jpeg";


// Áreas externas e demais ambientes

import Fachada from "./assets/fotoCasa/Fachada.jpeg";
import Lavanderia from "./assets/fotoCasa/Lavanderia.jpeg";
import AreaExterna from "./assets/fotoCasa/AreaExterna1.jpeg";
import AreaExterna2 from "./assets/fotoCasa/AreaExterna2.png";


// =====================================================
// DADOS DA GALERIA
// =====================================================

const galleryImages = [

    { id: 1, url: Sala, alt: "Sala de estar" },
    { id: 2, url: Sala1, alt: "Sala de estar" },
    { id: 3, url: Sala2, alt: "Sala de estar" },

    { id: 4, url: Cozinha, alt: "Cozinha" },
    { id: 5, url: Cozinha1, alt: "Cozinha" },
    { id: 6, url: Cozinha2, alt: "Cozinha" },

    { id: 7, url: QuartoDory, alt: "Suíte 01" },
    { id: 8, url: QuartoDory1, alt: "Suíte 01" },
    { id: 9, url: QuartoDory3, alt: "Suíte 01" },

    { id: 10, url: BanheiroDory, alt: "Banheiro Suíte 01" },
    { id: 11, url: BanheiroDory2, alt: "Banheiro Suíte 01" },

    { id: 12, url: QuartoTaliba, alt: "Suíte 02" },

    { id: 14, url: Quartofalazada, alt: "Quarto 02" },
    { id: 15, url: Quartocasado, alt: "Quarto 01" },

    { id: 17, url: Banheiro, alt: "Banheiro" },
    { id: 18, url: Banheiro2, alt: "Banheiro" },
    { id: 19, url: Lavabo, alt: "Lavabo" },

    { id: 20, url: Fachada, alt: "Fachada" },
    { id: 21, url: Lavanderia, alt: "Lavanderia" },

    { id: 22, url: AreaExterna, alt: "Área externa" },
    { id: 23, url: AreaExterna2, alt: "Área externa 2" }

];


// =====================================================
// COMPONENTE GALLERY
// =====================================================

export const Gallery = () => {

    // Armazena a imagem selecionada para ampliação

    const [selectedImage, setSelectedImage] =
        useState<string | null>(null);


    return (

        <section
            id="gallery"
            className="py-24 bg-secondary/10 border-y border-border/50"
        >

            <div className="container mx-auto px-4">


                {/* Título da seção */}

                <div className="text-center mb-16">

                    <h2 className="text-4xl md:text-5xl font-bold mb-4">

                        Galeria de <span className="text-primary">Fotos</span>

                    </h2>

                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">

                        Conheça cada cantinho da nossa república

                    </p>

                </div>


                {/* Grade de fotografias */}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">

                    {galleryImages.map((image) => (

                        <Card
                            key={image.id}
                            className="overflow-hidden cursor-pointer group border-2 hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                            onClick={() => setSelectedImage(image.url)}
                        >

                            <div className="relative aspect-[4/3] overflow-hidden">

                                <img
                                    src={image.url}
                                    alt={image.alt}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />


                                {/* Descrição exibida ao passar o mouse */}

                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-6">

                                    <span className="text-white font-bold text-lg tracking-wide px-4 text-center">

                                        {image.alt}

                                    </span>

                                </div>

                            </div>

                        </Card>

                    ))}

                </div>

            </div>


            {/* =====================================
                MODAL DE AMPLIAÇÃO DAS FOTOGRAFIAS
            ====================================== */}

            <Dialog
                open={!!selectedImage}
                onOpenChange={(open) => {
                    if (!open) {
                        setSelectedImage(null);
                    }
                }}
            >

                <DialogContent className="max-w-5xl p-0 bg-black/95 border-primary/20 overflow-hidden">


                    {/* Título acessível do modal */}

                    <DialogTitle className="sr-only">
                        Fotografia ampliada da República DuBodi
                    </DialogTitle>


                    {/* Botão de fechamento */}

                    <DialogClose className="absolute right-4 top-4 z-50 rounded-full bg-black/50 p-2 text-white hover:bg-white/20">

                        <X className="h-6 w-6" />

                        <span className="sr-only">
                            Fechar
                        </span>

                    </DialogClose>


                    {/* Imagem ampliada */}

                    {selectedImage && (

                        <div className="relative flex items-center justify-center h-full w-full">

                            <img
                                src={selectedImage}
                                alt="Imagem ampliada"
                                className="max-h-[85vh] w-auto object-contain rounded-lg"
                            />

                        </div>

                    )}

                </DialogContent>

            </Dialog>

        </section>

    );

};
