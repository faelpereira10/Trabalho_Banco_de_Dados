import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Gallery } from "@/components/Gallery";
import { Residents } from "@/components/Residents";
import { Events } from "@/components/Events";
import { Testimonials } from "@/components/Testimonials";
import { ContactSection } from "@/components/ContactSection"; // Mantenha seu componente se já existir

const Home = () => {
  return (
    <main className="min-h-screen">

        <Hero />

      {/* --- . SOBRE (HISTÓRIA + ESTRUTURA) --- */}

        <About /> 

      {/* --- . GALERIA --- */}
      
        <Gallery />
      {/* --- . MORADORES --- */}

      <Residents />

      {/* --- . EVENTOS ---  */}
            <Events />
      
      {/* --- . Livro de visitas --- */}
            <Testimonials />

      {/* --- 6. CONTATO --- */}
      <section id="contact" className="bg-gradient-to-t from-black to-background">
        <ContactSection />
      </section>

    </main>
  );
};

export default Home;