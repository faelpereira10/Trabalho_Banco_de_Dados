import { useEffect, useState } from "react";

import type { FormEvent } from "react";

import { Link, Navigate, useNavigate } from "react-router-dom";

import {
  LogIn,
  UserPlus,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "@/contexts/AuthContext";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// =====================================================
// TIPOS DOS DADOS
// =====================================================

interface MoradorDisponivel {
  id_morador: number;

  nome_completo: string;

  apelido: string;
}

// =====================================================
// PÁGINA DE LOGIN E CADASTRO
// =====================================================

const Login = () => {
  const navigate = useNavigate();

  const { usuario, carregando, login } = useAuth();

  // Aba selecionada

  const [aba, setAba] = useState("login");

  // Campos de autenticação

  const [email, setEmail] = useState("");

  const [senha, setSenha] = useState("");

  const [confirmarSenha, setConfirmarSenha] = useState("");

  // Campos de cadastro

  const [nome, setNome] = useState("");

  const [tipoConta, setTipoConta] = useState<"VISITANTE" | "MORADOR">(
    "VISITANTE",
  );

  const [idMorador, setIdMorador] = useState("");

  // Moradores disponíveis para vinculação

  const [moradores, setMoradores] = useState<MoradorDisponivel[]>([]);

  const [carregandoMoradores, setCarregandoMoradores] = useState(false);

  const [erroMoradores, setErroMoradores] = useState(false);

  // Controle de mensagens e carregamento

  const [enviando, setEnviando] = useState(false);

  const [erro, setErro] = useState("");

  const [sucesso, setSucesso] = useState("");

  const [mostrarSenha, setMostrarSenha] = useState(false);

  // =================================================
  // CONSULTAR MORADORES DISPONÍVEIS
  // =================================================
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, []);

  useEffect(() => {
    if (aba !== "cadastro" || tipoConta !== "MORADOR") {
      return;
    }

    const controller = new AbortController();

    async function buscarMoradores() {
      setCarregandoMoradores(true);

      setErroMoradores(false);

      setMoradores([]);

      try {
        const resposta = await fetch("/api/auth/moradores-disponiveis", {
          signal: controller.signal,
        });

        if (!resposta.ok) {
          throw new Error("Erro ao consultar moradores.");
        }

        const dados: MoradorDisponivel[] = await resposta.json();

        setMoradores(dados);
      } catch (erro) {
        if (!controller.signal.aborted) {
          console.error(erro);

          setErroMoradores(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCarregandoMoradores(false);
        }
      }
    }

    buscarMoradores();

    return () => {
      controller.abort();
    };
  }, [aba, tipoConta]);

  // =================================================
  // ALTERNAR ENTRE LOGIN E CADASTRO
  // =================================================

  function alterarAba(novaAba: string) {
    setAba(novaAba);

    setErro("");

    setSucesso("");

    setSenha("");

    setConfirmarSenha("");

    setMostrarSenha(false);
  }

  // =================================================
  // REALIZAR LOGIN
  // =================================================

  async function realizarLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (enviando) {
      return;
    }

    setErro("");

    setSucesso("");

    setEnviando(true);

    try {
      await login(email.trim(), senha);

      setSenha("");

      // Retorna para a página inicial

      navigate("/", { replace: true });
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível realizar o login.",
      );
    } finally {
      setEnviando(false);
    }
  }

  // =================================================
  // CADASTRAR UMA NOVA CONTA
  // =================================================

  async function realizarCadastro(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (enviando) {
      return;
    }

    setErro("");

    setSucesso("");

    // Valida a confirmação de senha

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");

      return;
    }

    // Valida o tamanho da senha

    if (senha.length < 8 || new TextEncoder().encode(senha).length > 72) {
      setErro(
        "A senha deve possuir no mínimo 8 caracteres e no máximo 72 bytes.",
      );

      return;
    }

    // Valida o vínculo com um morador

    if (tipoConta === "MORADOR" && !idMorador) {
      setErro("Selecione seu cadastro de morador.");

      return;
    }

    setEnviando(true);

    try {
      const dados = {
        nome_exibicao: nome.trim(),

        email: email.trim(),

        senha: senha,

        tipo_conta: tipoConta,

        id_morador: tipoConta === "MORADOR" ? Number(idMorador) : null,
      };

      const resposta = await fetch("/api/auth/cadastro", {
        method: "POST",

        credentials: "include",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(dados),
      });

      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || "Não foi possível realizar o cadastro.",
        );
      }

      // Limpa os campos do cadastro

      setNome("");

      setSenha("");

      setConfirmarSenha("");

      setIdMorador("");

      setTipoConta("VISITANTE");

      setMostrarSenha(false);

      // Retorna para a aba de login

      setAba("login");

      // Exibe a mensagem retornada pelo back-end

      setSucesso(resultado.mensagem);
    } catch (erro) {
      setErro(
        erro instanceof Error
          ? erro.message
          : "Não foi possível realizar o cadastro.",
      );
    } finally {
      setEnviando(false);
    }
  }

  // =================================================
  // VERIFICAR A SESSÃO ATUAL
  // =================================================

  if (carregando) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Verificando sessão...</p>
      </main>
    );
  }

  // Impede que usuários autenticados voltem ao login

  if (usuario) {
    return <Navigate to="/" replace />;
  }

  // =================================================
  // INTERFACE DA PÁGINA
  // =================================================

  return (
    <main className="min-h-screen flex items-center justify-center pt-24 pb-8 bg-gradient-to-br from-primary/10 via-background to-background">
      <div className="container mx-auto px-4">
        <div className="max-w-md mx-auto">
          {/* Voltar para o site */}

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para o site
          </Link>

          {/* Cabeçalho da página */}

          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-3">
              República <span className="text-primary">DuBodi</span>
            </h1>

            <p className="text-muted-foreground">Tradição, amizade e união.</p>
          </div>

          <Card className="border-2 border-border shadow-xl">
            <CardContent className="p-6 md:p-8">
              {/* Abas de autenticação */}

              <Tabs value={aba} onValueChange={alterarAba}>
                <TabsList className="grid w-full grid-cols-2 h-12 mb-8">
                  <TabsTrigger value="login" disabled={enviando}>
                    Entrar
                  </TabsTrigger>

                  <TabsTrigger value="cadastro" disabled={enviando}>
                    Cadastrar
                  </TabsTrigger>
                </TabsList>

                {/* Mensagem de erro */}

                {erro && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 p-4 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive mb-6"
                  >
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />

                    <p className="text-sm">{erro}</p>
                  </div>
                )}

                {/* Mensagem de sucesso */}

                {sucesso && (
                  <div
                    role="status"
                    className="flex items-start gap-3 p-4 rounded-lg border border-green-500/30 bg-green-500/10 text-green-500 mb-6"
                  >
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />

                    <p className="text-sm">{sucesso}</p>
                  </div>
                )}

                {/* =====================
                                    FORMULÁRIO DE LOGIN
                                ====================== */}

                <TabsContent value="login">
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold mb-2">
                      Bem-vindo à DuBodi
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Entre na sua conta para continuar.
                    </p>
                  </div>

                  <form onSubmit={realizarLogin} className="space-y-5">
                    {/* E-mail */}

                    <div className="space-y-2">
                      <Label htmlFor="login-email">E-mail</Label>

                      <Input
                        id="login-email"
                        type="email"
                        placeholder="seu@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        maxLength={150}
                        autoComplete="email"
                        required
                        disabled={enviando}
                      />
                    </div>

                    {/* Senha */}

                    <div className="space-y-2">
                      <Label htmlFor="login-senha">Senha</Label>

                      <div className="relative">
                        <Input
                          id="login-senha"
                          type={mostrarSenha ? "text" : "password"}
                          value={senha}
                          onChange={(e) => setSenha(e.target.value)}
                          placeholder="Digite sua senha"
                          className="pr-12"
                          autoComplete="current-password"
                          required
                          disabled={enviando}
                        />

                        <button
                          type="button"
                          onClick={() => setMostrarSenha(!mostrarSenha)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                          aria-label={
                            mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                          }
                        >
                          {mostrarSenha ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Botão de login */}

                    <Button
                      type="submit"
                      size="lg"
                      disabled={enviando}
                      className="w-full font-semibold"
                    >
                      <LogIn className="w-5 h-5 mr-2" />

                      {enviando ? "Entrando..." : "Entrar na conta"}
                    </Button>
                  </form>

                  <p className="text-sm text-muted-foreground text-center mt-6">
                    Ainda não possui uma conta?{" "}
                    <button
                      type="button"
                      disabled={enviando}
                      onClick={() => alterarAba("cadastro")}
                      className="text-primary font-semibold hover:underline"
                    >
                      Cadastre-se
                    </button>
                  </p>
                </TabsContent>

                {/* =====================
                                    FORMULÁRIO DE CADASTRO
                                ====================== */}

                <TabsContent value="cadastro">
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold mb-2">Crie sua conta</h2>

                    <p className="text-sm text-muted-foreground">
                      Faça parte da nossa comunidade.
                    </p>
                  </div>

                  <form onSubmit={realizarCadastro} className="space-y-5">
                    {/* Tipo de conta */}

                    <div className="space-y-2">
                      <Label>Tipo de conta</Label>

                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          type="button"
                          variant={
                            tipoConta === "VISITANTE" ? "default" : "outline"
                          }
                          aria-pressed={tipoConta === "VISITANTE"}
                          disabled={enviando}
                          onClick={() => {
                            setTipoConta("VISITANTE");

                            setIdMorador("");
                          }}
                        >
                          Visitante
                        </Button>

                        <Button
                          type="button"
                          variant={
                            tipoConta === "MORADOR" ? "default" : "outline"
                          }
                          aria-pressed={tipoConta === "MORADOR"}
                          disabled={enviando}
                          onClick={() => setTipoConta("MORADOR")}
                        >
                          Morador
                        </Button>
                      </div>
                    </div>

                    {/* Selecionar morador */}

                    {tipoConta === "MORADOR" && (
                      <div className="space-y-4">
                        <div className="flex items-start gap-3 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                          <ShieldCheck className="w-5 h-5 text-yellow-500 flex-shrink-0" />

                          <p className="text-sm text-yellow-500">
                            Sua conta precisará ser aprovada por um morador
                            autorizado antes do login.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="id-morador">
                            Selecione seu cadastro
                          </Label>

                          <select
                            id="id-morador"
                            value={idMorador}
                            onChange={(e) => setIdMorador(e.target.value)}
                            disabled={
                              carregandoMoradores || erroMoradores || enviando
                            }
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="">Selecione um morador</option>

                            {moradores.map((morador) => (
                              <option
                                key={morador.id_morador}
                                value={morador.id_morador}
                              >
                                {morador.nome_completo}

                                {" — "}

                                {morador.apelido}
                              </option>
                            ))}
                          </select>

                          {carregandoMoradores && (
                            <p className="text-xs text-muted-foreground">
                              Consultando moradores...
                            </p>
                          )}

                          {erroMoradores && (
                            <p className="text-xs text-destructive">
                              Não foi possível consultar os moradores
                              disponíveis.
                            </p>
                          )}

                          {!carregandoMoradores &&
                            !erroMoradores &&
                            moradores.length === 0 && (
                              <p className="text-xs text-muted-foreground">
                                Nenhum morador disponível para vinculação.
                              </p>
                            )}
                        </div>
                      </div>
                    )}

                    {/* Nome de exibição */}

                    <div className="space-y-2">
                      <Label htmlFor="cadastro-nome">Nome de exibição</Label>

                      <Input
                        id="cadastro-nome"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        placeholder="Digite seu nome"
                        maxLength={150}
                        autoComplete="name"
                        required
                        disabled={enviando}
                      />
                    </div>

                    {/* E-mail */}

                    <div className="space-y-2">
                      <Label htmlFor="cadastro-email">E-mail</Label>

                      <Input
                        id="cadastro-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu@email.com"
                        maxLength={150}
                        autoComplete="email"
                        required
                        disabled={enviando}
                      />
                    </div>

                    {/* Senha */}

                    <div className="space-y-2">
                      <Label htmlFor="cadastro-senha">Senha</Label>

                      <div className="relative">
                        <Input
                          id="cadastro-senha"
                          type={mostrarSenha ? "text" : "password"}
                          value={senha}
                          onChange={(e) => setSenha(e.target.value)}
                          placeholder="Mínimo de 8 caracteres"
                          className="pr-12"
                          autoComplete="new-password"
                          minLength={8}
                          required
                          disabled={enviando}
                        />

                        <button
                          type="button"
                          onClick={() => setMostrarSenha(!mostrarSenha)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
                          aria-label={
                            mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                          }
                        >
                          {mostrarSenha ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Confirmação da senha */}

                    <div className="space-y-2">
                      <Label htmlFor="confirmar-senha">Confirmar senha</Label>

                      <Input
                        id="confirmar-senha"
                        type={mostrarSenha ? "text" : "password"}
                        value={confirmarSenha}
                        onChange={(e) => setConfirmarSenha(e.target.value)}
                        placeholder="Repita sua senha"
                        autoComplete="new-password"
                        required
                        disabled={enviando}
                      />
                    </div>

                    {/* Botão de cadastro */}

                    <Button
                      type="submit"
                      size="lg"
                      disabled={
                        enviando ||
                        (tipoConta === "MORADOR" &&
                          (carregandoMoradores || erroMoradores || !idMorador))
                      }
                      className="w-full font-semibold"
                    >
                      <UserPlus className="w-5 h-5 mr-2" />

                      {enviando ? "Cadastrando..." : "Criar conta"}
                    </Button>
                  </form>

                  <p className="text-sm text-muted-foreground text-center mt-6">
                    Já possui uma conta?{" "}
                    <button
                      type="button"
                      disabled={enviando}
                      onClick={() => alterarAba("login")}
                      className="text-primary font-semibold hover:underline"
                    >
                      Entrar
                    </button>
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
};

export default Login;
