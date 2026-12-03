// Validações usadas por todos os serviços (RNF-01).
// Extraídas na refatoração do relatório de smells: antes, cada serviço tinha a sua cópia.
const { ErroValidacao } = require('./erros');

// Texto obrigatório: tira espaços das pontas e confere o tamanho máximo.
function textoObrigatorio(valor, mensagem, maximo) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  if (texto.length === 0 || texto.length > maximo) {
    throw new ErroValidacao(mensagem);
  }
  return texto;
}

// Id que veio da URL ou do corpo: precisa ser inteiro positivo.
function idPositivo(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) {
    throw new ErroValidacao('Id inválido');
  }
  return n;
}

module.exports = { textoObrigatorio, idPositivo };
