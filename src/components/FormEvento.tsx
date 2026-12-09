import { useState } from "react";
import type { FormEvent } from "react";

import { Save, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface DadosEvento {
  titulo: string;
  ano: number;
  descricao: string;
  tipo: string;
}

interface FormEventoProps {
  inicial?: DadosEvento;

  salvando: boolean;

  onSalvar: (dados: DadosEvento) => Promise<void>;

  onCancelar: () => void;

  textoBotao?: string;
}

export const FormEvento = ({
  inicial,
  salvando,
  onSalvar,
  onCancelar,
  textoBotao = "Salvar evento",
}: FormEventoProps) => {
  const [titulo, setTitulo] = useState(inicial?.titulo || "");

  const [ano, setAno] = useState(
    String(inicial?.ano ?? new Date().getFullYear()),
  );

  const [descricao, setDescricao] = useState(inicial?.descricao || "");

  const [tipo, setTipo] = useState(inicial?.tipo || "");

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (salvando) {
      return;
    }

    await onSalvar({
      titulo: titulo.trim(),

      ano: Number(ano),

      descricao: descricao.trim(),

      tipo: tipo.trim(),
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      {/* Título */}

      <div className="space-y-2">
        <Label htmlFor="evento-titulo">Título do evento *</Label>

        <Input
          id="evento-titulo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={150}
          placeholder="Ex.: Confraternização da DuBodi"
          required
          disabled={salvando}
        />
      </div>

      {/* Ano */}

      <div className="space-y-2">
        <Label htmlFor="evento-ano">Ano *</Label>

        <Input
          id="evento-ano"
          type="number"
          min={1900}
          max={new Date().getFullYear()}
          step={1}
          value={ano}
          onChange={(e) => setAno(e.target.value)}
          required
          disabled={salvando}
        />
      </div>

      {/* Tipo */}

      <div className="space-y-2">
        <Label htmlFor="evento-tipo">Tipo de evento *</Label>

        <Input
          id="evento-tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          maxLength={100}
          placeholder="Ex.: Confraternização, Fundação, Esporte"
          required
          disabled={salvando}
        />
      </div>

      {/* Descrição */}

      <div className="space-y-2">
        <Label htmlFor="evento-descricao">Descrição *</Label>

        <Textarea
          id="evento-descricao"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={1000}
          rows={5}
          placeholder="Descreva o acontecimento..."
          required
          disabled={salvando}
        />

        <p className="text-xs text-muted-foreground text-right">
          {descricao.length}/1000
        </p>
      </div>

      {/* Botões */}

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={salvando}
          onClick={onCancelar}
        >
          Cancelar
        </Button>

        <Button
          type="submit"
          disabled={
            salvando || !titulo.trim() || !tipo.trim() || !descricao.trim()
          }
        >
          {salvando ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}

          {salvando ? "Salvando..." : textoBotao}
        </Button>
      </div>
    </form>
  );
};
