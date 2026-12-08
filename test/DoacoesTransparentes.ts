import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.getOrCreate();

// Códigos E2E de Pix fictícios (32 caracteres, começando com "E")
const PIX_1 = "E00000000202612031000ABCDEF00001";
const PIX_2 = "E00000000202612031000ABCDEF00002";
const PIX_3 = "E00000000202612031000ABCDEF00003";

// Status da doação no contrato
const PENDENTE = 0n;
const CONFIRMADA = 1n;
const REJEITADA = 2n;

describe("DoacoesTransparentes", function () {
  async function deployFixture() {
    const [ong, doador1, doador2, fornecedor] = await ethers.getSigners();
    const contrato = await ethers.deployContract("DoacoesTransparentes");
    await contrato.waitForDeployment();
    return { contrato, ong, doador1, doador2, fornecedor };
  }

  async function campanhaComDoacaoConfirmada(valor: bigint) {
    const ctx = await deployFixture();
    await ctx.contrato.criarCampanha("Cestas básicas", 1000n);
    await ctx.contrato.connect(ctx.doador1).doar(1n, valor, PIX_1);
    await ctx.contrato.confirmarDoacao(1n, 0n);
    return ctx;
  }

  it("define a carteira que implantou o contrato como ONG administradora", async function () {
    const { contrato, ong } = await deployFixture();
    expect(await contrato.ong()).to.equal(ong.address);
    expect(await contrato.totalCampanhas()).to.equal(0n);
  });

  it("executa o fluxo completo (criar, doar, validar, consultar saldo/meta, registrar gasto)", async function () {
    const { contrato, doador1, doador2, fornecedor } = await deployFixture();

    await expect(contrato.criarCampanha("Cestas básicas", 1000n))
      .to.emit(contrato, "CampanhaCriada")
      .withArgs(1n, "Cestas básicas", 1000n);

    await expect(contrato.connect(doador1).doar(1n, 500n, PIX_1))
      .to.emit(contrato, "DoacaoRegistrada")
      .withArgs(1n, doador1.address, 500n, PIX_1);
    await contrato.connect(doador2).doar(1n, 200n, PIX_2);

    await expect(contrato.confirmarDoacao(1n, 0n))
      .to.emit(contrato, "DoacaoConfirmada")
      .withArgs(1n, 0n, 500n);
    await contrato.confirmarDoacao(1n, 1n);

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
    expect(doacoes[0].comprovantePix).to.equal(PIX_1);
    expect(doacoes[0].status).to.equal(CONFIRMADA);

    const gastos = await contrato.listarGastos(1n);
    expect(gastos[0].referenciaComprovante).to.equal("NF-12345");
  });

  it("doação sem validação fica pendente e NÃO entra no saldo (mecanismo da Fase 2)", async function () {
    const { contrato, doador1, fornecedor } = await deployFixture();
    await contrato.criarCampanha("Cestas básicas", 1000n);

    // Doador informa R$ 1.000.000 sem ter pago nada
    await contrato.connect(doador1).doar(1n, 1_000_000n, PIX_1);

    const campanha = await contrato.consultarCampanha(1n);
    expect(campanha.totalPendente).to.equal(1_000_000n);
    expect(campanha.totalArrecadado).to.equal(0n);
    expect(await contrato.saldoCampanha(1n)).to.equal(0n);
    expect(await contrato.metaAtingida(1n)).to.equal(false);
    expect((await contrato.listarDoacoes(1n))[0].status).to.equal(PENDENTE);

    // A ONG não consegue gastar um valor que não foi confirmado
    await expect(
      contrato.registrarGasto(1n, 900_000n, "Gasto indevido", fornecedor.address, "NF-9999")
    ).to.be.revertedWith("Saldo insuficiente na campanha");
  });

  it("a ONG rejeita doação sem Pix no extrato e o valor é descartado", async function () {
    const { contrato, doador1 } = await deployFixture();
    await contrato.criarCampanha("Cestas básicas", 1000n);
    await contrato.connect(doador1).doar(1n, 1_000_000n, PIX_1);

    await expect(contrato.rejeitarDoacao(1n, 0n))
      .to.emit(contrato, "DoacaoRejeitada")
      .withArgs(1n, 0n, 1_000_000n);

    const campanha = await contrato.consultarCampanha(1n);
    expect(campanha.totalPendente).to.equal(0n);
    expect(campanha.totalArrecadado).to.equal(0n);
    expect((await contrato.listarDoacoes(1n))[0].status).to.equal(REJEITADA);

    // Não pode confirmar depois de rejeitar
    await expect(contrato.confirmarDoacao(1n, 0n)).to.be.revertedWith("Doacao ja foi validada");

    // O comprovante é liberado para o doador corrigir o valor e registrar de novo
    await contrato.connect(doador1).doar(1n, 100n, PIX_1);
    expect((await contrato.consultarCampanha(1n)).totalPendente).to.equal(100n);
  });

  it("valida o comprovante Pix e as permissões de validação", async function () {
    const { contrato, doador1, doador2 } = await deployFixture();
    await contrato.criarCampanha("Cestas básicas", 1000n);

    await expect(contrato.connect(doador1).doar(1n, 100n, "")).to.be.revertedWith(
      "Comprovante Pix invalido"
    );
    await expect(contrato.connect(doador1).doar(1n, 100n, "PIX-123")).to.be.revertedWith(
      "Comprovante Pix invalido"
    );

    await contrato.connect(doador1).doar(1n, 100n, PIX_1);

    // O mesmo comprovante não pode ser reaproveitado
    await expect(contrato.connect(doador2).doar(1n, 100n, PIX_1)).to.be.revertedWith(
      "Comprovante Pix ja utilizado"
    );

    // Só a ONG valida
    await expect(contrato.connect(doador1).confirmarDoacao(1n, 0n)).to.be.revertedWith(
      "Apenas a ONG pode executar esta funcao"
    );
    await expect(contrato.connect(doador1).rejeitarDoacao(1n, 0n)).to.be.revertedWith(
      "Apenas a ONG pode executar esta funcao"
    );

    await contrato.confirmarDoacao(1n, 0n);
    await expect(contrato.confirmarDoacao(1n, 0n)).to.be.revertedWith("Doacao ja foi validada");
    await expect(contrato.confirmarDoacao(1n, 5n)).to.be.revertedWith("Doacao nao existe");
  });

  it("aplica as regras de negócio e permissões da Fase 1", async function () {
    const { contrato, doador1, fornecedor } = await campanhaComDoacaoConfirmada(400n);

    await expect(
      contrato.connect(doador1).criarCampanha("Campanha ilegal", 500n)
    ).to.be.revertedWith("Apenas a ONG pode executar esta funcao");

    await expect(
      contrato.connect(doador1).registrarGasto(1n, 10n, "Teste", fornecedor.address, "NF-001")
    ).to.be.revertedWith("Apenas a ONG pode executar esta funcao");

    await expect(
      contrato.registrarGasto(1n, 5000n, "Acima do saldo", fornecedor.address, "NF-002")
    ).to.be.revertedWith("Saldo insuficiente na campanha");

    await expect(contrato.connect(doador1).doar(1n, 0n, PIX_2)).to.be.revertedWith(
      "Valor da doacao deve ser maior que zero"
    );

    await expect(contrato.connect(doador1).doar(99n, 100n, PIX_2)).to.be.revertedWith(
      "Campanha nao existe"
    );
  });

  it("bloqueia novas doações após encerrar, mas permite validar pendentes e gastar o saldo", async function () {
    const { contrato, doador1, doador2, fornecedor } = await campanhaComDoacaoConfirmada(400n);
    await contrato.connect(doador2).doar(1n, 100n, PIX_2);

    await expect(contrato.encerrarCampanha(1n)).to.emit(contrato, "CampanhaEncerrada").withArgs(1n);

    await expect(contrato.connect(doador1).doar(1n, 100n, PIX_3)).to.be.revertedWith(
      "Campanha encerrada"
    );

    // Pix feito antes do encerramento ainda pode ser confirmado
    await contrato.confirmarDoacao(1n, 1n);
    expect(await contrato.saldoCampanha(1n)).to.equal(500n);

    await contrato.registrarGasto(1n, 100n, "Transporte das cestas", fornecedor.address, "NF-12346");
    expect(await contrato.saldoCampanha(1n)).to.equal(400n);
  });
});
