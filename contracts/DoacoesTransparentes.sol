// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Histórico público de doações e gastos declarados por campanha.
/// @dev Valores em reais inteiros. Os pagamentos (Pix) ocorrem fora do contrato.
/// Fase 2: toda doação entra como PENDENTE, com o código E2E do comprovante Pix,
/// e só passa a contar no arrecadado/saldo depois que a ONG confere o extrato e confirma.
contract DoacoesTransparentes {
    enum StatusDoacao {
        Pendente,
        Confirmada,
        Rejeitada
    }

    struct Campanha {
        uint id;
        string nome;
        uint meta;
        uint totalArrecadado; // soma apenas das doações CONFIRMADAS
        uint totalGasto;
        bool aberta;
        uint dataCriacao;
        uint totalPendente; // soma das doações aguardando validação
    }

    struct Doacao {
        address doador;
        uint valor;
        uint data;
        string comprovantePix; // ID E2E do Pix (32 caracteres, começa com "E")
        StatusDoacao status;
    }

    struct Gasto {
        uint valor;
        string descricao;
        address destinatario;
        string referenciaComprovante; // Exemplo: NF-12345
        uint data;
    }

    address public ong;
    uint public totalCampanhas;

    mapping(uint => Campanha) private campanhas;
    mapping(uint => Doacao[]) private doacoes;
    mapping(uint => Gasto[]) private gastos;

    /// @dev Impede que o mesmo comprovante Pix seja usado em duas doações.
    mapping(bytes32 => bool) public comprovanteUtilizado;

    event CampanhaCriada(uint indexed id, string nome, uint meta);
    event DoacaoRegistrada(uint indexed idCampanha, address indexed doador, uint valor, string comprovantePix);
    event DoacaoConfirmada(uint indexed idCampanha, uint indexed indiceDoacao, uint valor);
    event DoacaoRejeitada(uint indexed idCampanha, uint indexed indiceDoacao, uint valor);
    event GastoRegistrado(uint indexed idCampanha, uint valor, string descricao, address destinatario);
    event CampanhaEncerrada(uint indexed id);

    modifier somenteONG() {
        require(msg.sender == ong, "Apenas a ONG pode executar esta funcao");
        _;
    }

    modifier campanhaExiste(uint _id) {
        require(_id > 0 && _id <= totalCampanhas, "Campanha nao existe");
        _;
    }

    constructor() {
        // A carteira que implanta o contrato fica responsável pelas campanhas.
        ong = msg.sender;
    }

    function criarCampanha(string memory _nome, uint _meta) public somenteONG {
        require(bytes(_nome).length > 0, "Nome obrigatorio");
        require(_meta > 0, "Meta deve ser maior que zero");

        totalCampanhas++;
        campanhas[totalCampanhas] = Campanha({
            id: totalCampanhas,
            nome: _nome,
            meta: _meta,
            totalArrecadado: 0,
            totalGasto: 0,
            aberta: true,
            dataCriacao: block.timestamp,
            totalPendente: 0
        });

        emit CampanhaCriada(totalCampanhas, _nome, _meta);
    }

    /// @notice Registra uma doação PENDENTE. Ela só entra no saldo após confirmarDoacao.
    function doar(uint _idCampanha, uint _valor, string memory _comprovantePix)
        public
        campanhaExiste(_idCampanha)
    {
        Campanha storage c = campanhas[_idCampanha];
        require(c.aberta, "Campanha encerrada");
        require(_valor > 0, "Valor da doacao deve ser maior que zero");

        bytes memory pix = bytes(_comprovantePix);
        require(pix.length == 32 && pix[0] == "E", "Comprovante Pix invalido");

        bytes32 chave = keccak256(pix);
        require(!comprovanteUtilizado[chave], "Comprovante Pix ja utilizado");
        comprovanteUtilizado[chave] = true;

        c.totalPendente += _valor;
        doacoes[_idCampanha].push(
            Doacao(msg.sender, _valor, block.timestamp, _comprovantePix, StatusDoacao.Pendente)
        );

        emit DoacaoRegistrada(_idCampanha, msg.sender, _valor, _comprovantePix);
    }

    /// @notice A ONG confere o Pix no extrato bancário e confirma a doação.
    function confirmarDoacao(uint _idCampanha, uint _indiceDoacao)
        public
        somenteONG
        campanhaExiste(_idCampanha)
    {
        Doacao storage d = _doacaoPendente(_idCampanha, _indiceDoacao);
        Campanha storage c = campanhas[_idCampanha];

        d.status = StatusDoacao.Confirmada;
        c.totalPendente -= d.valor;
        c.totalArrecadado += d.valor;

        emit DoacaoConfirmada(_idCampanha, _indiceDoacao, d.valor);
    }

    /// @notice A ONG rejeita uma doação cujo Pix não aparece no extrato.
    /// @dev O comprovante é liberado para o doador poder corrigir e registrar de novo.
    function rejeitarDoacao(uint _idCampanha, uint _indiceDoacao)
        public
        somenteONG
        campanhaExiste(_idCampanha)
    {
        Doacao storage d = _doacaoPendente(_idCampanha, _indiceDoacao);
        Campanha storage c = campanhas[_idCampanha];

        d.status = StatusDoacao.Rejeitada;
        c.totalPendente -= d.valor;
        comprovanteUtilizado[keccak256(bytes(d.comprovantePix))] = false;

        emit DoacaoRejeitada(_idCampanha, _indiceDoacao, d.valor);
    }

    function registrarGasto(
        uint _idCampanha,
        uint _valor,
        string memory _descricao,
        address _destinatario,
        string memory _referenciaComprovante
    ) public somenteONG campanhaExiste(_idCampanha) {
        Campanha storage c = campanhas[_idCampanha];
        require(_valor > 0, "Valor deve ser maior que zero");
        // Doações pendentes NÃO entram no saldo: só o que foi confirmado pode ser gasto.
        require(_valor <= c.totalArrecadado - c.totalGasto, "Saldo insuficiente na campanha");
        require(bytes(_descricao).length > 0, "Descricao obrigatoria");
        require(_destinatario != address(0), "Destinatario invalido");
        require(bytes(_referenciaComprovante).length > 0, "Comprovante obrigatorio");

        c.totalGasto += _valor;
        gastos[_idCampanha].push(Gasto(_valor, _descricao, _destinatario, _referenciaComprovante, block.timestamp));

        emit GastoRegistrado(_idCampanha, _valor, _descricao, _destinatario);
    }

    /// @notice A ONG pode registrar despesas e validar doações mesmo depois do encerramento.
    function encerrarCampanha(uint _idCampanha) public somenteONG campanhaExiste(_idCampanha) {
        require(campanhas[_idCampanha].aberta, "Campanha ja esta encerrada");
        campanhas[_idCampanha].aberta = false;
        emit CampanhaEncerrada(_idCampanha);
    }

    function consultarCampanha(uint _idCampanha) public view campanhaExiste(_idCampanha) returns (Campanha memory) {
        return campanhas[_idCampanha];
    }

    function saldoCampanha(uint _idCampanha) public view campanhaExiste(_idCampanha) returns (uint) {
        Campanha storage c = campanhas[_idCampanha];
        return c.totalArrecadado - c.totalGasto;
    }

    function listarDoacoes(uint _idCampanha) public view campanhaExiste(_idCampanha) returns (Doacao[] memory) {
        return doacoes[_idCampanha];
    }

    function listarGastos(uint _idCampanha) public view campanhaExiste(_idCampanha) returns (Gasto[] memory) {
        return gastos[_idCampanha];
    }

    function metaAtingida(uint _idCampanha) public view campanhaExiste(_idCampanha) returns (bool) {
        return campanhas[_idCampanha].totalArrecadado >= campanhas[_idCampanha].meta;
    }

    function _doacaoPendente(uint _idCampanha, uint _indiceDoacao) private view returns (Doacao storage) {
        require(_indiceDoacao < doacoes[_idCampanha].length, "Doacao nao existe");
        Doacao storage d = doacoes[_idCampanha][_indiceDoacao];
        require(d.status == StatusDoacao.Pendente, "Doacao ja foi validada");
        return d;
    }
}
