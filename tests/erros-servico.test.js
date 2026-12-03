const { ErroValidacao, ErroNaoEncontrado, ErroConflito } = require('../src/services/erros');

describe('Erros de regra de negócio', () => {
  test('ErroValidacao tem status 400', () => {
    const erro = new ErroValidacao('campo inválido');
    expect(erro.status).toBe(400);
    expect(erro.message).toBe('campo inválido');
    expect(erro).toBeInstanceOf(Error);
  });

  test('ErroNaoEncontrado tem status 404', () => {
    const erro = new ErroNaoEncontrado('não achei');
    expect(erro.status).toBe(404);
  });

  test('ErroConflito tem status 409', () => {
    const erro = new ErroConflito('em uso');
    expect(erro.status).toBe(409);
  });
});