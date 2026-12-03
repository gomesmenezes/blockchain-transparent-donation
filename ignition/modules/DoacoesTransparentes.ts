import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("DoacoesTransparentesModule", (m) => {
  const doacoesTransparentes = m.contract("DoacoesTransparentes");

  return { doacoesTransparentes };
});
