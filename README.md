<div align="center">

# Doações Transparentes para ONGs com Blockchain

Aplicação web (dApp) para registrar e acompanhar campanhas, doações e gastos de ONGs de forma pública.

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat-square&logo=solidity)](https://soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Hardhat-3-FFF100?style=flat-square&logo=ethereum&logoColor=111)](https://hardhat.org/)
[![ethers.js](https://img.shields.io/badge/ethers.js-v6-2535A0?style=flat-square)](https://docs.ethers.org/v6/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/Licença-MIT-0D7A5F?style=flat-square)](LICENSE)

*Projeto acadêmico do curso de Sistemas de Informação (Centro Universitário Unifacisa)*  
*Competência: Elaborar plano de implementação de um blockchain. Docente: Roberta Ribeiro Guedes Pereira.*

</div>

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Como funciona a integração](#como-funciona-a-integração)
- [Quem pode fazer o quê](#quem-pode-fazer-o-quê)
- [Validação das doações (Fase 2)](#validação-das-doações-fase-2)
- [Contrato inteligente](#contrato-inteligente)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Configurando o MetaMask](#configurando-o-metamask)
- [Scripts disponíveis](#scripts-disponíveis)
- [Testes automatizados](#testes-automatizados)
- [Fundamentos técnicos (Fase 2)](#fundamentos-técnicos-fase-2)
- [Equipe](#equipe)

## Sobre o projeto

Quando alguém doa para uma campanha social por Pix, seja para cestas básicas, material escolar ou ajuda em enchentes, normalmente precisa esperar um relatório fechado para saber o que foi feito com o dinheiro. Mesmo depois que esse relatório sai, nem sempre é fácil conferir cada entrada e cada nota fiscal.

O Doações Transparentes cria um registro público na blockchain para cada campanha. Os valores são salvos em reais inteiros, sem centavos, enquanto o dinheiro continua circulando por fora, via Pix ou transferência. Qualquer pessoa consegue abrir o site e conferir quanto entrou, quanto saiu, qual é o saldo disponível e o número da nota fiscal de cada compra.

As regras ficam travadas no próprio contrato: a ONG não consegue lançar um gasto maior do que o saldo em caixa, e nenhuma outra carteira pode criar campanhas, registrar despesas ou encerrar uma arrecadação.

## Como funciona a integração

O contrato em Solidity é compilado e publicado com Hardhat 3 e Ignition. O site em React, Vite, Tailwind CSS e Framer Motion conversa com a rede usando ethers.js v6 e MetaMask, com suporte a EIP-6963 para detectar a extensão certa e EIP-2255 para pedir permissão de conta.

```mermaid
flowchart LR
    UI["Interface Web<br/>React + Vite + Framer Motion"]
    READ["Leitura Pública (view)<br/>ethers.JsonRpcProvider<br/>Sem gas · Sem carteira"]
    WRITE["Escrita (Transações)<br/>ethers.BrowserProvider<br/>Assinatura + Gas"]
    MM["MetaMask<br/>EIP-6963 / EIP-2255"]
    NODE["Nó Hardhat Local<br/>http://127.0.0.1:8545<br/>Chain ID 31337"]
    SC["Contrato Solidity<br/>DoacoesTransparentes.sol"]

    UI -->|"consultarCampanha · saldoCampanha<br/>listarDoacoes · listarGastos"| READ
    READ --> NODE
    UI -->|"criarCampanha · doar<br/>registrarGasto · encerrarCampanha"| WRITE
    WRITE --> MM
    MM --> NODE
    NODE --> SC
```

## Quem pode fazer o quê

A tela muda conforme a carteira conectada, comparando o endereço atual com o endereço `ong()` guardado no contrato.

| Perfil | Como é identificado | O que pode fazer no site |
| :--- | :--- | :--- |
| Visitante | Sem carteira conectada | Ver campanhas, metas, saldos, lista de doações, gastos com comprovante (`NF-...`) e histórico de registros da rede. |
| Doador | Qualquer carteira diferente de `ong()` | Tudo o que o visitante vê, além de registrar doações (`doar`) em campanhas abertas. Os botões da ONG não aparecem na tela e também são bloqueados no contrato. |
| ONG | Carteira que publicou o contrato (`== ong()`) | Criar campanhas (`criarCampanha`), lançar gastos com comprovante (`registrarGasto`, mesmo depois que a campanha fecha, desde que haja saldo) e encerrar campanhas (`encerrarCampanha`). |

No botão de detalhes da rede, no topo da tela, também dá para conferir o endereço do contrato, acompanhar os registros em tempo real e testar o bloqueio `somenteONG` usando uma conta de doador para ver o contrato recusar a operação na hora.

## Validação das doações (Fase 2)

Na Fase 1, qualquer carteira podia informar um valor de doação sem comprovar o pagamento, e esse valor já entrava no saldo. Na Fase 2, toda doação passa por validação:

1. **Doador:** faz o Pix para a ONG e registra a doação informando o valor e o **código do comprovante Pix (ID E2E)**, com 32 caracteres e começando com `E`. A doação entra como **Pendente**.
2. **Contrato:** recusa comprovante em formato inválido e comprovante já utilizado em outra doação.
3. **ONG:** confere o Pix no extrato bancário e **confirma** a doação (o valor entra em `totalArrecadado` e no saldo) ou **rejeita** (o valor é descartado e o comprovante é liberado para correção).
4. **Saldo:** doações pendentes não contam na meta nem no saldo, então a ONG não consegue lançar gastos com dinheiro que não foi confirmado.

Todas as etapas ficam registradas na blockchain (`DoacaoRegistrada`, `DoacaoConfirmada`, `DoacaoRejeitada`), e qualquer pessoa consegue auditar o status de cada doação.

**Limitação:** a blockchain não acessa o sistema bancário. Por isso, a conferência do Pix é feita pela ONG, que fica pública e auditável. Uma evolução possível é usar um oráculo ou a API Pix do banco para confirmar automaticamente.

## Contrato inteligente

O código fica em [`contracts/DoacoesTransparentes.sol`](contracts/DoacoesTransparentes.sol). A versão original entregue na Fase 1 continua na raiz em [`DoacoesTransparentes.sol`](DoacoesTransparentes.sol).

### Funções que gravam dados (pedem assinatura na carteira)

| Função | Quem pode chamar | O que faz |
| :--- | :--- | :--- |
| `criarCampanha(string _nome, uint _meta)` | `somenteONG` | Abre uma nova campanha com meta maior que zero. |
| `doar(uint _idCampanha, uint _valor, string _comprovantePix)` | Qualquer conta | Registra uma doação **pendente** numa campanha aberta, com o ID E2E do Pix (32 caracteres, começa com `E`, sem repetir). |
| `confirmarDoacao(uint _idCampanha, uint _indiceDoacao)` | `somenteONG` | Confirma uma doação pendente após conferir o extrato. O valor entra no arrecadado e no saldo. |
| `rejeitarDoacao(uint _idCampanha, uint _indiceDoacao)` | `somenteONG` | Rejeita uma doação pendente. O valor não entra no saldo e o comprovante é liberado. |
| `registrarGasto(uint _idCampanha, uint _valor, string _descricao, address _destinatario, string _referenciaComprovante)` | `somenteONG` | Lança um gasto com comprovante (`NF-...`), desde que `_valor <= saldo`. Funciona mesmo depois de encerrar a campanha. |
| `encerrarCampanha(uint _idCampanha)` | `somenteONG` | Fecha a campanha para novas doações, mas deixa a ONG continuar lançando gastos do saldo que sobrou. |

### Funções só de leitura (`view`, sem custo e sem MetaMask)

- `ong()`: devolve o endereço da carteira da ONG.
- `totalCampanhas()`: mostra quantas campanhas já foram criadas.
- `consultarCampanha(uint _idCampanha)`: traz todos os dados de uma campanha (incluindo `totalPendente`) e recusa IDs que não existem.
- `saldoCampanha(uint _idCampanha)`: calcula `totalArrecadado - totalGasto`.
- `listarDoacoes(uint _idCampanha)`: lista todas as doações (`doador`, `valor`, `data`, `comprovantePix`, `status`: 0 Pendente, 1 Confirmada, 2 Rejeitada).
- `comprovanteUtilizado(bytes32 _hash)`: diz se um comprovante Pix já foi usado.
- `listarGastos(uint _idCampanha)`: lista todos os gastos (`valor`, `descricao`, `destinatario`, `referenciaComprovante`, `data`).
- `metaAtingida(uint _idCampanha)`: diz se `totalArrecadado >= meta`.

### Eventos emitidos

- `CampanhaCriada(uint indexed id, string nome, uint meta)`
- `DoacaoRegistrada(uint indexed idCampanha, address indexed doador, uint valor, string comprovantePix)`
- `DoacaoConfirmada(uint indexed idCampanha, uint indexed indiceDoacao, uint valor)`
- `DoacaoRejeitada(uint indexed idCampanha, uint indexed indiceDoacao, uint valor)`
- `GastoRegistrado(uint indexed idCampanha, uint valor, string descricao, address destinatario)`
- `CampanhaEncerrada(uint indexed id)`

## Estrutura do repositório

```text
blockchain-transparent-donation/
├── contracts/
│   └── DoacoesTransparentes.sol        # Contrato inteligente compilado pelo Hardhat
├── ignition/
│   └── modules/
│       └── DoacoesTransparentes.ts     # Módulo de publicação com Hardhat Ignition
├── test/
│   └── DoacoesTransparentes.ts         # Testes automatizados (Mocha + Chai + Ethers)
├── scripts/
│   ├── sync-frontend.mjs               # Copia endereço publicado e ABI para o frontend
│   └── seed-local.mjs                  # (Opcional) Carrega 3 campanhas de exemplo
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx                  # Barra superior e menu de carteiras
│   │   │   ├── CampaignCard.tsx            # Cartão de cada campanha com barra de progresso
│   │   │   ├── CampaignDrawer.tsx          # Painel lateral de detalhes, doações e gastos
│   │   │   ├── CreateCampaignModal.tsx     # Janela para criar campanha (ONG)
│   │   │   ├── ContractInspectorDrawer.tsx # Painel de detalhes da rede e histórico
│   │   │   └── TxToast.tsx                 # Avisos de envio, confirmação e erro
│   │   ├── contracts/
│   │   │   └── DoacoesTransparentes.json   # Endereço e ABI atualizados automaticamente
│   │   ├── hooks/
│   │   │   └── useDoacoesContract.ts       # Conexão com ethers.js v6, MetaMask e EIP-6963
│   │   ├── lib/format.ts                   # Formatação de reais, datas, endereços e erros
│   │   ├── types/blockchain.ts             # Tipos TypeScript do contrato
│   │   ├── index.css                       # Estilos e variáveis CSS
│   │   └── App.tsx                         # Tela principal
│   └── package.json
├── DoacoesTransparentes.sol            # Arquivo original da Fase 1
├── hardhat.config.ts                   # Configuração Hardhat 3 + Solidity 0.8.20
└── package.json                        # Scripts do projeto
```

## Como rodar o projeto

### O que você precisa ter instalado

- Node.js `22.13+` (exigido pelo Hardhat 3)
- npm
- Navegador com a extensão MetaMask instalada

### Passo 1: baixar o projeto e instalar as dependências

```bash
git clone https://github.com/gomesmenezes/blockchain-transparent-donation.git
cd blockchain-transparent-donation
npm run install:all
```

### Passo 2: compilar o contrato e rodar os testes

```bash
npm run compile
npm test
```

### Passo 3: ligar a rede local (Terminal 1)

Deixe este terminal aberto enquanto estiver usando o site:

```bash
npm run node
```

O Hardhat sobe uma rede local em `http://127.0.0.1:8545` (`Chain ID 31337`) com 20 contas de teste, cada uma com `10.000 ETH` fictícios.

### Passo 4: publicar o contrato na rede local (Terminal 2)

```bash
npm run deploy:local
```

Esse comando envia `DoacoesTransparentes.sol` para a rede `localhost` e roda `scripts/sync-frontend.mjs`, gravando o endereço do contrato e a ABI em `frontend/src/contracts/DoacoesTransparentes.json`.

Se quiser já começar com 3 campanhas de exemplo (incluindo cestas básicas com doações confirmadas, uma doação pendente de R$ 300 e nota `NF-12345`), rode também:

```bash
npm run seed:local
```

### Passo 5: abrir o site (Terminal 3)

```bash
npm run dev
```

Depois acesse `http://localhost:5173` no navegador.

## Configurando o MetaMask

1. No site, clique em Conectar carteira e depois em Conectar MetaMask.
2. Se o MetaMask estiver em outra rede, clique em Mudar para rede local (31337) para adicionar automaticamente, ou cadastre na mão:
   - Nome da rede: `Hardhat Local`
   - URL RPC: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Símbolo da moeda: `ETH`
3. Para testar os dois perfis no MetaMask, importe as contas que aparecem no Terminal 1 (`npm run node`):
   - Account #0 (`0xf39F...2266`): entra como ONG.
   - Account #1 (`0x7099...79C8`): entra como Doador.
   - Account #3 (`0x90F7...b906`): serve como endereço de fornecedor na hora de lançar um gasto.

Para demonstrações rápidas, o menu da carteira no canto superior direito também tem contas de teste do Hardhat para alternar em um clique entre ONG (Conta #0), Doador (Conta #1) e modo visitante, sem atrapalhar o uso normal do MetaMask.

Atenção: nunca envie dinheiro de verdade para chaves de teste do Hardhat e não coloque chaves privadas reais em repositórios ou documentos.

## Scripts disponíveis

| Comando | O que faz |
| :--- | :--- |
| `npm run install:all` | Instala as dependências da raiz (Hardhat) e da pasta `frontend/`. |
| `npm run compile` | Compila os contratos Solidity e gera ABI e bytecode em `artifacts/`. |
| `npm test` | Roda os testes automatizados com Hardhat e Mocha. |
| `npm run node` | Liga a rede local em `http://127.0.0.1:8545` (Chain ID `31337`). |
| `npm run deploy:local` | Publica o contrato com Hardhat Ignition e atualiza ABI e endereço no frontend. |
| `npm run seed:local` | Cria 3 campanhas de exemplo na rede local. |
| `npm run dev` | Abre o frontend em modo de desenvolvimento (`http://localhost:5173`). |
| `npm run build:frontend` | Checa o TypeScript (`tsc -b`) e gera o build de produção do frontend. |

## Testes automatizados

O arquivo [`test/DoacoesTransparentes.ts`](test/DoacoesTransparentes.ts) testa as principais regras do contrato:

- Se a carteira que publica o contrato vira automaticamente a `ong` no `constructor()`.
- O fluxo completo: criar campanha, fazer doações, consultar saldo, checar `metaAtingida`, lançar gasto com comprovante e listar históricos.
- Os bloqueios de erro: `somenteONG`, gasto maior que o saldo, valor zero e campanha que não existe.
- O encerramento: impedir novas doações, mas deixar a ONG validar pendentes e lançar gastos dentro do saldo restante.
- A validação (Fase 2): doação sem confirmação fica pendente e não libera gasto; a ONG confirma ou rejeita; comprovante Pix inválido ou repetido é recusado; só a ONG valida.

## Fundamentos técnicos (Fase 2)

<details>
<summary>1. Qual a diferença entre compilar e publicar um contrato?</summary>

Compilar (`npm run compile`) transforma o código em Solidity em bytecode (o que a EVM executa) e ABI (um JSON descrevendo funções, parâmetros, retornos e eventos), tudo salvo localmente em `artifacts/`.

Publicar (`npm run deploy:local`) envia esse bytecode numa transação para a rede, roda o `constructor()` definindo `ong = msg.sender` e cria o contrato num endereço hexadecimal (`0x...`).
</details>

<details>
<summary>2. Por que funções de escrita pedem MetaMask e funções <code>view</code> não?</summary>

Funções como `criarCampanha`, `doar`, `registrarGasto` e `encerrarCampanha` mudam os dados salvos na rede. Por isso precisam de assinatura no MetaMask, gas e confirmação em bloco (`tx.wait()`).

Já as funções `view` (`consultarCampanha`, `saldoCampanha`, `listarDoacoes`, `listarGastos`, `metaAtingida`) só leem o que já está guardado no nó via RPC, sem mudar nada e sem gastar gas.
</details>

<details>
<summary>3. Para que serve a ABI no JavaScript?</summary>

A ABI (Application Binary Interface) é o mapa das funções do contrato. O `ethers.js` usa a ABI junto com o endereço do contrato para traduzir chamadas JavaScript no formato binário que a EVM entende e, na volta, transformar a resposta e os eventos em dados legíveis.
</details>

<details>
<summary>4. Qual a diferença entre a rede local e uma rede pública?</summary>

O nó local do Hardhat roda na memória do seu computador, confirma blocos na hora, usa ETH fictício e apaga tudo quando você fecha o terminal.

Numa rede pública, como Ethereum Mainnet ou a testnet Sepolia, os dados ficam espalhados por vários nós independentes, as transações cobram taxas reais (ou moedas de teste em faucets) e o histórico fica disponível para qualquer pessoa consultar.
</details>

## Equipe

Projeto feito por estudantes de Sistemas de Informação do Centro Universitário Unifacisa (Campina Grande, PB, 2026):

- Natália Galdino Bronzeado
- José Gomes de Menezes
- Wictor Erick Firmino de Oliveira Martins
- Diogo Canuto Costa

<div align="center">
  <sub>Licenciado sob a licença MIT.</sub>
</div>
