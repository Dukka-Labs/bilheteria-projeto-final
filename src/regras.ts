// Passo 2: regra da meia-entrada.
import type { Pessoa } from "./tipos.ts";

export const IDADE_MINIMA_IDOSO = 60;

// Estudante, PcD ou quem tem 60 anos ou mais paga meia.
export function direitoAMeia(pessoa: Pessoa): boolean {
  return pessoa.estudante || pessoa.pcd || pessoa.idade >= IDADE_MINIMA_IDOSO;
}
