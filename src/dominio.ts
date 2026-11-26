// Passo 4: evento e erros, no paradigma orientado a objetos.
import type { EventoInfo } from "./tipos.ts";

// ---------------------------------------------------------------- Erros
// Classe abstrata: ninguém cria um ErroDeNegocio "genérico", só as filhas.
// Cada erro carrega o próprio status HTTP, então o servidor não precisa de um switch:
// basta ler erro.status.
export abstract class ErroDeNegocio extends Error {
  readonly status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.status = status;
    this.name = new.target.name;
  }
}

// Pedido ou poltrona inválidos.
export class DadosInvalidosErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 400);
  }
}

// O evento não existe.
export class NaoEncontradoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 404);
  }
}

// A poltrona já foi vendida.
export class PoltronaOcupadaErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 409);
  }
}

// A operadora não aprovou o pagamento (ou travou).
export class PagamentoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 502);
  }
}

// ---------------------------------------------------------------- Evento
export class Evento {
  readonly id: number;
  readonly nome: string;
  readonly preco: number;
  readonly capacidade: number;

  // Privado de verdade (campo #): quem está fora da classe não lê nem altera.
  #vendidas: number[] = [];

  constructor(id: number, nome: string, preco: number, capacidade: number) {
    this.id = id;
    this.nome = nome;
    this.preco = preco;
    this.capacidade = capacidade;
  }

  // Só leitura: não há setter, então evento.disponivel = 999 não muda nada.
  get disponivel(): number {
    return this.capacidade - this.#vendidas.length;
  }

  #existe(poltrona: number): boolean {
    return Number.isInteger(poltrona) && poltrona >= 1 && poltrona <= this.capacidade;
  }

  // Tudo ou nada: primeiro confere todas as poltronas, só depois marca.
  // Se qualquer uma der erro, nenhuma da lista fica marcada.
  reservar(poltronas: number[]): void {
    if (!Array.isArray(poltronas) || poltronas.length === 0) {
      throw new DadosInvalidosErro("o pedido não tem poltronas");
    }
    const vistas = new Set<number>();
    for (const poltrona of poltronas) {
      if (!this.#existe(poltrona)) {
        throw new DadosInvalidosErro(`a poltrona ${poltrona} não existe neste evento`);
      }
      if (vistas.has(poltrona)) {
        throw new DadosInvalidosErro(`a poltrona ${poltrona} aparece duas vezes no pedido`);
      }
      vistas.add(poltrona);
    }
    for (const poltrona of poltronas) {
      if (this.#vendidas.includes(poltrona)) {
        throw new PoltronaOcupadaErro(`a poltrona ${poltrona} já foi vendida`);
      }
    }
    // Chegou aqui: todas conferidas, agora marca.
    this.#vendidas.push(...poltronas);
  }

  // Devolve as poltronas para a venda (também tudo ou nada).
  liberar(poltronas: number[]): void {
    for (const poltrona of poltronas) {
      if (!this.#vendidas.includes(poltrona)) {
        throw new DadosInvalidosErro(`a poltrona ${poltrona} não estava vendida`);
      }
    }
    this.#vendidas = this.#vendidas.filter((poltrona) => !poltronas.includes(poltrona));
  }

  info(): EventoInfo {
    return {
      id: this.id,
      nome: this.nome,
      preco: this.preco,
      capacidade: this.capacidade,
      disponivel: this.disponivel,
    };
  }
}
