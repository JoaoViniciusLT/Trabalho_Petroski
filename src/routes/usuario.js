// Lê o nome de quem fez a alteração (cabeçalho X-Usuario).
// A tela envia o nome codificado (encodeURIComponent) para aceitar acentos.
function lerUsuario(req) {
  const valor = req.get('X-Usuario');
  if (valor === undefined) return undefined;
  try {
    return decodeURIComponent(valor);
  } catch {
    return valor;
  }
}

module.exports = { lerUsuario };
