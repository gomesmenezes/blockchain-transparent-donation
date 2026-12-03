import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

describe("DoacoesTransparentes", function () {
  async function deployFixture() {
    const [ong, doador1, doador2, fornecedor] = await ethers.getSigners();
    const contrato = await ethers.deployContract("DoacoesTransparentes");
    await contrato.waitForDeployment();
    return { contrato, ong, doador1, doador2, fornecedor };
  }

  it("define a carteira que implantou o contrato como ONG administradora", async function () {
    const { contrato, ong } = await deployFixture();
    expect(await contrato.ong()).to.equal(ong.address);
    expect(await contrato.totalCampanhas()).to.equal(0n);
  });

  it("executa o fluxo completo da Fase 1 (criar, doar, consultar saldo/meta, registrar gasto)", async function () {
    const { contrato, doador1, doador2, fornecedor } = await deployFixture();

    await expect(contrato.criarCampanha("Cestas básicas", 1000n))
      .to.emit(contrato, "CampanhaCriada")
      .withArgs(1n, "Cestas básicas", 1000n);

    const campanhaInicial = await contrato.consultarCampanha(1n);
    expect(campanhaInicial.nome).to.equal("Cestas básicas");
    expect(campanhaInicial.meta).to.equal(1000n);
    expect(campanhaInicial.aberta).to.equal(true);
    expect(campanhaInicial.totalArrecadado).to.equal(0n);
    expect(campanhaInicial.totalGasto).to.equal(0n);

    await expect(contrato.connect(doador1).doar(1n, 500n))
      .to.emit(contrato, "DoacaoRegistrada")
      .withArgs(1n, doador1.address, 500n);

    await expect(contrato.connect(doador2).doar(1n, 200n))
      .to.emit(contrato, "DoacaoRegistrada")
      .withArgs(1n, doador2.address, 200n);

    expect(await contrato.saldoCampanha(1n)).to.equal(700n);
    expect(await contrato.metaAtingida(1n)).to.equal(false);

    await expect(
      contrato.registrarGasto(1n, 300n, "Compra de cestas", fornecedor.address, "NF-12345")
    )
      .to.emit(contrato, "GastoRegistrado")
      .withArgs(1n, 300n, "Compra de cestas", fornecedor.address);

    expect(await contrato.saldoCampanha(1n)).to.equal(400n);

    const doacoes = await contrato.listarDoacoes(1n);
    expect(doacoes.length).to.equal(2);
    expect(doacoes[0].valor).to.equal(500n);
    expect(doacoes[1].valor).to.equal(200n);

    const gastos = await contrato.listarGastos(1n);
    expect(gastos.length).to.equal(1);
    expect(gastos[0].valor).to.equal(300n);
    expect(gastos[0].referenciaComprovante).to.equal("NF-12345");
  });

  it("aplica todas as regras de negócio e permissões", async function () {
    const { contrato, doador1, fornecedor } = await deployFixture();
    await contrato.criarCampanha("Cestas básicas", 1000n);
    await contrato.connect(doador1).doar(1n, 400n);

    await expect(
      contrato.connect(doador1).criarCampanha("Campanha ilegal", 500n)
    ).to.be.revertedWith("Apenas a ONG pode executar esta funcao");

    await expect(
      contrato.connect(doador1).registrarGasto(1n, 10n, "Teste", fornecedor.address, "NF-001")
    ).to.be.revertedWith("Apenas a ONG pode executar esta funcao");

    await expect(
      contrato.registrarGasto(1n, 5000n, "Acima do saldo", fornecedor.address, "NF-002")
    ).to.be.revertedWith("Saldo insuficiente na campanha");

    await expect(
      contrato.connect(doador1).doar(1n, 0n)
    ).to.be.revertedWith("Valor da doacao deve ser maior que zero");

    await expect(
      contrato.connect(doador1).doar(99n, 100n)
    ).to.be.revertedWith("Campanha nao existe");

    await expect(
      contrato.consultarCampanha(99n)
    ).to.be.revertedWith("Campanha nao existe");
  });

  it("bloqueia novas doações após encerrar mas permite registrar gastos dentro do saldo", async function () {
    const { contrato, doador1, fornecedor } = await deployFixture();
    await contrato.criarCampanha("Cestas básicas", 1000n);
    await contrato.connect(doador1).doar(1n, 400n);

    await expect(contrato.encerrarCampanha(1n))
      .to.emit(contrato, "CampanhaEncerrada")
      .withArgs(1n);

    const campanha = await contrato.consultarCampanha(1n);
    expect(campanha.aberta).to.equal(false);

    await expect(
      contrato.connect(doador1).doar(1n, 100n)
    ).to.be.revertedWith("Campanha encerrada");

    await contrato.registrarGasto(1n, 100n, "Transporte das cestas", fornecedor.address, "NF-12346");
    expect(await contrato.saldoCampanha(1n)).to.equal(300n);
  });
});
