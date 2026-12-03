<div align="center">

# Doações Transparentes para ONGs com Blockchain

**Plataforma descentralizada (dApp) para registro público e auditoria de campanhas, doações declaradas e prestação de contas de ONGs.**

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat-square&logo=solidity)](https://soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Hardhat-3-FFF100?style=flat-square&logo=ethereum&logoColor=111)](https://hardhat.org/)
[![ethers.js](https://img.shields.io/badge/ethers.js-v6-2535A0?style=flat-square)](https://docs.ethers.org/v6/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/Licença-MIT-0D7A5F?style=flat-square)](LICENSE)

*Projeto acadêmico — Centro Universitário Unifacisa · Sistemas de Informação*  
*Competência: Elaborar plano de implementação de um blockchain · Docente: Roberta Ribeiro Guedes Pereira*

</div>

---

## Sumário

- [Sobre o Projeto](#sobre-o-projeto)
- [Arquitetura da Integração](#arquitetura-da-integração)
- [Perfis de Uso e Permissões](#perfis-de-uso-e-permissões)
- [Contrato Inteligente](#contrato-inteligente)
- [Estrutura do Repositório](#estrutura-do-repositório)
- [Como Rodar o Projeto](#como-rodar-o-projeto)
- [Configurando o MetaMask](#configurando-o-metamask)
- [Scripts Disponíveis](#scripts-disponíveis)
- [Testes Automatizados](#testes-automatizados)
- [Fundamentos Técnicos (Fase 2)](#fundamentos-técnicos-fase-2)
- [Equipe](#equipe)

---

## Sobre o Projeto

Em campanhas sociais (como arrecadação para cestas básicas, material escolar ou apoio emergencial), quem doa por meios externos como Pix geralmente precisa aguardar relatórios fechados para saber como o recurso foi aplicado — e, mesmo com o relatório em mãos, pode ser difícil cruzar cada entrada com cada despesa.

O **Doações Transparentes** resolve essa lacuna criando um **histórico público, imutável e auditável em blockchain** para cada campanha:

- Os valores são registrados em **reais inteiros** (os pagamentos financeiros continuam ocorrendo por meios externos como Pix).
- Qualquer pessoa ou auditor pode consultar o saldo contábil, as doações declaradas e os gastos com **referência de nota fiscal/comprovante** diretamente na rede.
- O smart contract garante regras contábeis imutáveis na EVM — como bloquear gastos acima do saldo disponível e restringir funções administrativas exclusivamente à carteira da ONG.

---

## Arquitetura da Integração

A aplicação conecta o contrato Solidity compilado e implantado com **Hardhat 3 + Ignition** a uma interface web moderna (**React + Vite + Tailwind CSS + Framer Motion**) via **ethers.js v6** e **MetaMask** (com descoberta padrão **EIP-6963** e solicitação explícita de permissões **EIP-2255**).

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

---

## Perfis de Uso e Permissões

A interface adapta-se automaticamente conforme a carteira conectada em comparação com o endereço `ong()` salvo no contrato:

| Perfil | Identificação | O que pode fazer na interface |
| :--- | :--- | :--- |
| **Visitante / Auditor** | Sem carteira conectada | Consultar campanhas, metas, saldos contábeis, histórico de doações, prestação de contas (`NF-...`) e eventos da blockchain em tempo real. |
| **Doador** | Qualquer carteira `≠ ong()` | Tudo do perfil Visitante + registrar doações declaradas (`doar`) em campanhas abertas. Ações administrativas ficam ocultas na UI e bloqueadas no contrato. |
| **ONG Administradora** | Carteira que fez o deploy (`== ong()`) | Criar novas campanhas (`criarCampanha`), registrar despesas com comprovante (`registrarGasto`, inclusive após encerramento dentro do saldo) e encerrar campanhas (`encerrarCampanha`). |

> No **Inspetor da Blockchain** (botão no topo da interface), também é possível inspecionar o endereço do contrato, visualizar o feed de eventos on-chain e disparar um **teste de segurança `somenteONG`** com conta de doador para comprovar ao vivo o `revert` do contrato.

---

## Contrato Inteligente

Localizado em [`contracts/DoacoesTransparentes.sol`](contracts/DoacoesTransparentes.sol) (e mantido em [`DoacoesTransparentes.sol`](DoacoesTransparentes.sol) na raiz como referência da Fase 1).

### Funções de Escrita (alteram estado · exigem transação)
| Função | Permissão | Descrição |
| :--- | :--- | :--- |
| `criarCampanha(string _nome, uint _meta)` | `somenteONG` | Cria uma nova campanha aberta com meta maior que zero. |
| `doar(uint _idCampanha, uint _valor)` | Pública | Registra uma doação declarada em reais inteiros em uma campanha aberta. |
| `registrarGasto(uint _idCampanha, uint _valor, string _descricao, address _destinatario, string _referenciaComprovante)` | `somenteONG` | Registra uma despesa com comprovante (`NF-...`), desde que `_valor <= saldo`. Aceita registros mesmo após o encerramento da campanha. |
| `encerrarCampanha(uint _idCampanha)` | `somenteONG` | Bloqueia novas doações na campanha mantendo a prestação de contas ativa. |

### Funções de Leitura (`view` · gratuitas · sem MetaMask)
- `ong()` — retorna o endereço da carteira administradora.
- `totalCampanhas()` — retorna o número total de campanhas criadas.
- `consultarCampanha(uint _idCampanha)` — retorna os dados completos da campanha (rejeita IDs inexistentes).
- `saldoCampanha(uint _idCampanha)` — retorna `totalArrecadado - totalGasto`.
- `listarDoacoes(uint _idCampanha)` — retorna o histórico de doações (`doador`, `valor`, `data`).
- `listarGastos(uint _idCampanha)` — retorna o histórico de gastos (`valor`, `descricao`, `destinatario`, `referenciaComprovante`, `data`).
- `metaAtingida(uint _idCampanha)` — informa se `totalArrecadado >= meta`.

### Eventos Emitidos
- `CampanhaCriada(uint indexed id, string nome, uint meta)`
- `DoacaoRegistrada(uint indexed idCampanha, address indexed doador, uint valor)`
- `GastoRegistrado(uint indexed idCampanha, uint valor, string descricao, address destinatario)`
- `CampanhaEncerrada(uint indexed id)`

---

## Estrutura do Repositório

```text
blockchain-transparent-donation/
├── contracts/
│   └── DoacoesTransparentes.sol        # Contrato inteligente compilado pelo Hardhat
├── ignition/
│   └── modules/
│       └── DoacoesTransparentes.ts     # Módulo de implantação com Hardhat Ignition
├── test/
│   └── DoacoesTransparentes.ts         # Suíte de testes automatizados (Mocha + Chai + Ethers)
├── scripts/
│   ├── sync-frontend.mjs               # Exporta endereço implantado + ABI para o frontend
│   └── seed-local.mjs                  # (Opcional) Popula 3 campanhas de demonstração
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.tsx                  # Barra Liquid Glass + seletor de carteira/perfis
│   │   │   ├── CampaignCard.tsx            # Card de campanha com barra de progresso animada
│   │   │   ├── CampaignDrawer.tsx          # Painel lateral de auditoria, doação e gastos
│   │   │   ├── CreateCampaignModal.tsx     # Modal de criação de campanha (ONG)
│   │   │   ├── ContractInspectorDrawer.tsx # Inspetor de rede, contrato e feed de eventos
│   │   │   └── TxToast.tsx                 # Ciclo de vida da transação e erros Solidity
│   │   ├── contracts/
│   │   │   └── DoacoesTransparentes.json   # Endereço + ABI sincronizados automaticamente
│   │   ├── hooks/
│   │   │   └── useDoacoesContract.ts       # Integração ethers.js v6, MetaMask e EIP-6963
│   │   ├── lib/format.ts                   # Formatação BRL, datas, endereços e reverts
│   │   ├── types/blockchain.ts             # Tipagens TypeScript do contrato
│   │   ├── index.css                       # Tokens CSS do design essencialista Liquid Glass
│   │   └── App.tsx                         # Aplicação principal
│   └── package.json
├── DoacoesTransparentes.sol            # Arquivo original da entrega da Fase 1
├── hardhat.config.ts                   # Configuração Hardhat 3 + Solidity 0.8.20
└── package.json                        # Scripts unificados de blockchain e frontend
```

---

## Como Rodar o Projeto

### Pré-requisitos
- **Node.js `22.13+`** (compatível com Hardhat 3)
- **npm**
- Navegador com a extensão **MetaMask** instalada

### Passo 1 — Clonar e instalar todas as dependências
```bash
git clone https://github.com/gomesmenezes/blockchain-transparent-donation.git
cd blockchain-transparent-donation
npm run install:all
```

### Passo 2 — Compilar o contrato e executar os testes
```bash
npm run compile
npm test
```

### Passo 3 — Iniciar o nó local da blockchain (Terminal 1)
Mantenha este terminal aberto durante todo o uso da aplicação:
```bash
npm run node
```
O Hardhat iniciará uma blockchain local em `http://127.0.0.1:8545` (`Chain ID 31337`) com 20 contas de teste carregadas com `10.000 ETH` fictícios cada.

### Passo 4 — Implantar o contrato via Hardhat Ignition (Terminal 2)
```bash
npm run deploy:local
```
Esse comando implanta `DoacoesTransparentes.sol` na rede `localhost` e executa `scripts/sync-frontend.mjs`, atualizando automaticamente o endereço do contrato e a ABI em `frontend/src/contracts/DoacoesTransparentes.json`.

*(Opcional)* Para popular 3 campanhas de demonstração (incluindo *Cestas básicas* com doações e gasto `NF-12345`):
```bash
npm run seed:local
```

### Passo 5 — Iniciar a interface web (Terminal 3)
```bash
npm run dev
```
Abra **`http://localhost:5173`** no navegador.

---

## Configurando o MetaMask

1. Na interface web, clique em **Conectar carteira → Conectar MetaMask**.
2. Se estiver em outra rede, clique em **Trocar para Hardhat (31337)** para adicionar a rede automaticamente, ou configure manualmente:
   - **Nome da rede:** `Hardhat Local`
   - **URL RPC:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Símbolo da moeda:** `ETH`
3. Para testar os dois papéis no MetaMask, importe duas contas de teste exibidas no Terminal 1 (`npm run node`):
   - **Account #0 (`0xf39F…2266`)** → entra como **ONG Administradora**.
   - **Account #1 (`0x7099…79C8`)** → entra como **Doador**.
   - **Account #3 (`0x90F7…b906`)** → pode ser usada como endereço de **destinatário/fornecedor** ao registrar gastos.

> **Dica de testes rápidos:** o menu da carteira no topo direito também oferece **Acesso rápido (contas locais Hardhat)** para alternar em 1 clique entre *ONG (Conta #0)*, *Doador (Conta #1)* e *Visitante* durante demonstrações locais, mantendo o fluxo oficial do **MetaMask** totalmente funcional.

> **Aviso de segurança:** jamais envie fundos reais para chaves de teste do Hardhat e nunca compartilhe chaves privadas reais em repositórios ou documentos.

---

## Scripts Disponíveis

| Comando | O que faz |
| :--- | :--- |
| `npm run install:all` | Instala dependências da raiz (Hardhat) e do `frontend/`. |
| `npm run compile` | Compila os contratos Solidity e gera ABI + bytecode em `artifacts/`. |
| `npm test` | Executa a suíte de testes automatizados com Hardhat + Mocha. |
| `npm run node` | Inicia a blockchain local em `http://127.0.0.1:8545` (Chain ID `31337`). |
| `npm run deploy:local` | Faz deploy via Hardhat Ignition e sincroniza ABI + endereço com o frontend. |
| `npm run seed:local` | Popula 3 campanhas de exemplo na blockchain local ativa. |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite do frontend (`http://localhost:5173`). |
| `npm run build:frontend` | Valida TypeScript (`tsc -b`) e gera o build de produção do frontend. |

---

## Testes Automatizados

A suíte em [`test/DoacoesTransparentes.ts`](test/DoacoesTransparentes.ts) valida automaticamente todos os cenários do roteiro de regras de negócio:

- Definição automática da carteira `ong` no `constructor()`.
- Fluxo completo: criar campanha, registrar múltiplas doações, consultar saldo contábil, verificar `metaAtingida`, registrar gasto com comprovante e listar históricos.
- Reversões de permissão e validação: `somenteONG`, gasto acima do saldo, valor zero e campanha inexistente.
- Encerramento de campanha: bloqueio de novas doações mantendo a permissão de registrar despesas dentro do saldo restante.

---

## Fundamentos Técnicos (Fase 2)

<details>
<summary><strong>1. Qual a diferença entre compilar e implantar um contrato?</strong></summary>

- **Compilar (`npm run compile`)** transforma o código-fonte Solidity em **bytecode** (instruções executadas pela EVM) e **ABI** (descrição JSON das funções, parâmetros, retornos e eventos), armazenados localmente em `artifacts/`.
- **Implantar (`npm run deploy:local`)** envia o bytecode em uma transação para a blockchain, executa o `constructor()` (definindo `ong = msg.sender`) e cria uma instância permanente em um endereço hexadecimal único (`0x...`).
</details>

<details>
<summary><strong>2. Por que funções de escrita exigem MetaMask e funções <code>view</code> não?</strong></summary>

- Funções como `criarCampanha`, `doar`, `registrarGasto` e `encerrarCampanha` alteram o estado armazenado na blockchain; por isso exigem assinatura criptográfica no MetaMask, consumo de gas e confirmação em bloco (`tx.wait()`).
- Funções `view` (`consultarCampanha`, `saldoCampanha`, `listarDoacoes`, `listarGastos`, `metaAtingida`) apenas consultam o estado atual do nó via RPC, sem modificar dados e sem custo de gas.
</details>

<details>
<summary><strong>3. Qual é o papel da ABI na integração com JavaScript?</strong></summary>

- A **ABI** (*Application Binary Interface*) funciona como o contrato de comunicação entre o frontend e a EVM. O `ethers.js` utiliza a ABI em conjunto com o endereço do contrato implantado para codificar chamadas JavaScript em dados binários compreendidos pela EVM e decodificar os retornos e eventos emitidos.
</details>

<details>
<summary><strong>4. Qual a principal diferença entre a blockchain local e uma rede pública?</strong></summary>

- O **nó Hardhat local** executa em memória na própria máquina, com blocos instantâneos, ETH fictício e estado volátil (reiniciar o nó apaga os dados).
- Uma **rede pública** (como Ethereum Mainnet ou testnet Sepolia) mantém o estado replicado entre milhares de nós independentes, exige taxas reais (ou de faucet em testnets) e oferece auditabilidade pública e resistência a adulteração em escala global.
</details>

---

## Equipe

Desenvolvido por estudantes de **Sistemas de Informação — Centro Universitário Unifacisa** (Campina Grande – PB, 2026):

- **Natália Galdino Bronzeado**
- **José Gomes de Menezes**
- **Wictor Erick Firmino de Oliveira Martins**
- **Diogo Canuto Costa**

---

<div align="center">
  <sub>Licenciado sob a licença MIT.</sub>
</div>
