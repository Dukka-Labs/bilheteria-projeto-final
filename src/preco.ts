// Passo 3: preço, no paradigma funcional.
// Só funções puras: recebem dados, devolvem dados novos, não alteram nada fora delas.
// Sem let, var, for, while, forEach, push nem class.
import type { Ingresso, Pessoa, TipoIngresso } from "./tipos.ts";

export const TAXA_DE_SERVICO = 0.1;

// Arredonda em 2 casas decimais devolvendo número (o toFixed devolveria texto).
const arredondar = (valor: number): number => Math.round(valor * 100) / 100;

// Fábrica: recebe o preço base e devolve uma função que, dado o tipo, devolve o valor.
//   valorDoIngresso(80)("meia") → 40
export const valorDoIngresso =
  (precoBase: number) =>
  (tipo: TipoIngresso): number =>
    tipo === "meia" ? arredondar(precoBase / 2) : precoBase;

// Fábrica: recebe o percentual e devolve uma função que soma a taxa a um valor.
//   aplicarTaxa(0.1)(100) → 110
export const aplicarTaxa =
  (percentual: number) =>
  (valor: number): number =>
    arredondar(valor * (1 + percentual));

// Cria um Ingresso por pessoa, na mesma ordem. Quem decide a meia é a função recebida.
export const montarIngressos = (
  precoBase: number,
  pessoas: readonly Pessoa[],
  temDireitoAMeia: (pessoa: Pessoa) => boolean,
): Ingresso[] => {
  const valorPorTipo = valorDoIngresso(precoBase);
  return pessoas.map((pessoa): Ingresso => {
    const tipo: TipoIngresso = temDireitoAMeia(pessoa) ? "meia" : "inteira";
    return { nome: pessoa.nome, poltrona: pessoa.poltrona, tipo, valor: valorPorTipo(tipo) };
  });
};

// Soma os ingressos com reduce e aplica a taxa de serviço de 10%.
export const calcularTotal = (ingressos: readonly Ingresso[]): number =>
  aplicarTaxa(TAXA_DE_SERVICO)(ingressos.reduce((soma, ingresso) => soma + ingresso.valor, 0));
