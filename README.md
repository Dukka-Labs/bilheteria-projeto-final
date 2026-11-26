# Bilheteria concorrente

Projeto final de Paradigmas de Linguagens de Programação. Enunciado completo no Blackboard.

Os arquivos de `src/` que vocês escrevem já existem, vazios; o `tipos.ts` e o `servidor.ts` vêm prontos. O que vai em cada um está no passo
indicado do enunciado:

| Arquivo | Passo do enunciado |
| :--- | :--- |
| `src/tipos.ts` (pronto) | 1: os tipos |
| `src/regras.ts` | 2: meia-entrada |
| `src/preco.ts` | 3: preço (funcional) |
| `src/dominio.ts` | 4: evento e erros (orientado a objetos) |
| `src/bilheteria.ts` | 5: a venda, onde a concorrência aparece |
| `src/servidor.ts` (pronto) e `src/main.ts` | 6: ligar o servidor |

Não alterem `src/pagamento.ts`, `src/servidor.ts`, `src/bench.ts` nem `testes/`: a correção usa os originais.

Para começar, sigam o `GUIA.md`. Depois dele, os comandos são:

```bash
npm install
npm test          # correção automática: mostra os pontos
npm start         # serviço em http://localhost:3000
npm run bench     # com o serviço no ar: 200 pedidos simultâneos no evento 1, dois por poltrona
```

Exemplo de pedido:

```bash
curl -X POST localhost:3000/reservas -H 'Content-Type: application/json' \
  -d '{"eventoId":1,"ingressos":[{"nome":"Ana","idade":20,"estudante":true,"pcd":false,"poltrona":7}]}'
```

---

## Preencham (avaliado no vídeo)

**Link do vídeo:** COLOCAR_O_LINK_AQUI

### Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| João Pedro Bezerra Meireles | jonhmeireles-del | `regras.ts`, `preco.ts` (funcional), `main.ts` e README |
| Rafhael Casemiro Barbosa Dantas | rafhaeldantas | `dominio.ts` (orientado a objetos) e `bilheteria.ts` (concorrência) |

### Decisões

1. **Concorrência.** A poltrona é marcada com `evento.reservar(poltronas)` **antes** do `await` do pagamento. Esse
   trecho (conferir e marcar) é síncrono: o Node roda o JavaScript numa linha só e só troca de pedido num `await`,
   então nenhum outro pedido consegue entrar no meio. Quem chega depois encontra a poltrona ocupada e recebe 409
   sem ser cobrado. O `await` perigoso era o do pagamento: se as poltronas fossem marcadas só depois dele, os
   200 pedidos passariam pela conferência enquanto todos esperavam a operadora, e todos seriam cobrados
   (no teste, 200 cobranças para 50 poltronas). Além disso, o `comTempoLimite` (com `Promise.race`) impede que
   uma operadora travada prenda o pedido para sempre, e se o pagamento falha ou estoura o tempo as poltronas
   voltam com `evento.liberar` e o cliente recebe `PagamentoErro` (502).
2. **OO.** O `Evento` esconde a lista de poltronas vendidas num campo privado `#vendidas`. De fora só se lê
   `disponivel`, que é um `get` sem `set`: tentar `evento.disponivel = 999` não muda nada. Assim a única forma
   de mudar as poltronas é pelos métodos `reservar` e `liberar`, que validam tudo. O `reservar` é tudo ou nada
   porque um pedido é de uma família: vender metade das poltronas e recusar o resto deixaria poltronas presas
   sem ninguém pagar por elas. Por isso ele confere todas primeiro e só depois marca. Os erros são uma hierarquia
   (`ErroDeNegocio` abstrata e quatro filhas) porque cada um carrega o próprio `status` HTTP: o servidor só
   precisa de um `instanceof ErroDeNegocio` e responde `erro.status`, sem `switch`. Para criar um erro novo
   basta outra subclasse, sem mexer no servidor.
3. **Funcional.** As funções do `preco.ts` são puras: a mesma entrada dá sempre a mesma saída, não alteram os
   dados recebidos (o teste passa objetos congelados) e não dependem de servidor, rede nem estado. Isso deixa o
   cálculo previsível e fácil de reaproveitar (as fábricas `valorDoIngresso` e `aplicarTaxa` geram funções
   configuradas, e o `montarIngressos` recebe a regra da meia como parâmetro). Para testar basta importar e
   chamar: `assert.equal(calcularTotal([{ nome: "A", poltrona: 1, tipo: "meia", valor: 50 }]), 55)`, sem subir
   Express nem operadora.
4. **Se fosse em outro paradigma.** O `preco.ts` em estilo imperativo usaria `let total = 0` e um `for` somando
   cada ingresso e um `push` num array de ingressos. Funciona, mas o estado mutável espalha a lógica, fica fácil
   esquecer de zerar o acumulador ou alterar sem querer o array recebido, e testar exige olhar o estado no meio
   do laço. Para um cálculo que é só transformar dados, o funcional fica menor e mais seguro. Já o `Evento` em
   estilo funcional (devolvendo um evento novo a cada reserva) seria possível, mas a bilheteria precisaria
   trocar a referência do evento a cada venda; aí o OO, com o estado encapsulado, fica mais natural.
5. **Concorrente × paralelo.** Hoje a segurança vem de o trecho "confere e marca" rodar sem interrupção numa
   thread só. Com vários núcleos rodando ao mesmo tempo (worker threads, vários processos ou várias máquinas),
   dois pedidos poderiam conferir a mesma poltrona no mesmo instante, os dois a veriam livre e os dois a
   marcariam: venda dupla. Seria preciso uma trava (mutex/`Atomics`), uma operação atômica ou deixar a
   exclusividade com o banco de dados (transação, `UNIQUE` na poltrona ou `SELECT ... FOR UPDATE`).

### Resultados do bench

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | 196 | 91 | 100 | 9 |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra
vez.

O que os números mostram: os 200 pedidos terminaram em cerca de 200 ms, embora cada cobrança demore 80 ms.
Um por um levaria uns 16 segundos; como cada pedido espera o pagamento no `await` sem bloquear os outros,
todos são atendidos de forma concorrente. Nenhuma poltrona foi vendida duas vezes: os 100 recusados (409) são
o segundo pedido de cada poltrona, que chegou quando ela já estava marcada, e nenhum deles foi cobrado. Os 9
erros de pagamento (502) vêm da operadora falsa, que falha 10% das vezes; nesses casos as poltronas voltaram
para a venda, por isso o evento 1 terminou com 9 poltronas disponíveis (91 vendidos + 9 livres = 100).
