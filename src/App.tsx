import { Toaster } from "@/components/ui/toaster";

import { Toaster as Sonner } from "@/components/ui/sonner";

import { TooltipProvider } from "@/components/ui/tooltip";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "@/contexts/AuthContext";

import { Navbar } from "@/components/Navbar";

import { Footer } from "@/components/Footer";

import { WhatsAppButton } from "@/components/WhatsAppButton";

import { RotaProtegida } from "@/components/RotaProtegida";

import Home from "./pages/Home";

import Login from "./pages/Login";

import Gestao from "./pages/Gestao";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />

      <Sonner />

      <BrowserRouter>
        <AuthProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar />

            <div className="flex-1">
              <Routes>
                {/* Página inicial */}

                <Route path="/" element={<Home />} />

                {/* Página de autenticação */}

                <Route path="/login" element={<Login />} />

                {/* Painel administrativo protegido */}

                <Route
                  path="/gestao"
                  element={
                    <RotaProtegida>
                      <Gestao />
                    </RotaProtegida>
                  }
                />

                {/* Página não encontrada */}

                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>

            <Footer />

            <WhatsAppButton />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
