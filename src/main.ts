// Passo 6: liga as peças e sobe o servidor.
import { criarBilheteria } from "./bilheteria.ts";
import { Evento } from "./dominio.ts";
import { criarPagamentoFalso } from "./pagamento.ts";
import { criarServidor } from "./servidor.ts";

const PORTA = 3000;

const eventos = [
  new Evento(1, "Show de abertura", 100, 100), // o evento 1 é o que o bench usa
  new Evento(2, "Festival de Jazz", 150, 50),
  new Evento(3, "Peça de teatro", 60, 30),
];

const pagar = criarPagamentoFalso({ latenciaMs: 80, taxaDeFalha: 0.1 });

const bilheteria = criarBilheteria({ eventos, pagar, limitePagamentoMs: 500 });

criarServidor(bilheteria).listen(PORTA, () => {
  console.log(`Bilheteria no ar em http://localhost:${PORTA}`);
});
