// Erros de regra de negócio. A camada de apresentação traduz cada um para um status HTTP.

class ErroValidacao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.status = 400;
  }
}

class ErroNaoEncontrado extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.status = 404;
  }
}

class ErroConflito extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.status = 409;
  }
}

module.exports = { ErroValidacao, ErroNaoEncontrado, ErroConflito };
