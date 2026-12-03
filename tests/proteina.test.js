// TDD do H-07: estes testes foram escritos ANTES do cálculo existir e falharam primeiro.
const { calcularProteina } = require('../src/services/marmitaService');

describe('H-07: proteína total da marmita (RF-04, RNF-04)', () => {
  test('150 g de Frango (31 g/100 g) + 100 g de Arroz (2,5 g/100 g) = 49,0 g', () => {
    const itens = [
      { gramas: 150, proteina_100g: 31 },
      { gramas: 100, proteina_100g: 2.5 },
    ];
    expect(calcularProteina(itens)).toBe(49);
  });

  test('marmita sem itens tem 0,0 g', () => {
    expect(calcularProteina([])).toBe(0);
  });

  test('arredonda para 1 casa decimal só no final', () => {
    // 3 itens de 0,1 g cada: somar arredondando a cada passo daria erro;
    // no final, 0,30000000000000004 vira 0,3.
    const itens = [
      { gramas: 100, proteina_100g: 0.1 },
      { gramas: 100, proteina_100g: 0.1 },
      { gramas: 100, proteina_100g: 0.1 },
    ];
    expect(calcularProteina(itens)).toBe(0.3);
  });

  test.each([
    [[{ gramas: 33, proteina_100g: 10 }], 3.3],
    [[{ gramas: 125, proteina_100g: 25.3 }], 31.6],
    [[{ gramas: 200, proteina_100g: 13 }, { gramas: 50, proteina_100g: 8.8 }], 30.4],
    [[{ gramas: 1, proteina_100g: 4 }], 0],
    [[{ gramas: 2000, proteina_100g: 100 }], 2000],
    [[{ gramas: 175, proteina_100g: 23.6 }, { gramas: 80, proteina_100g: 3.5 }], 44.1],
    [[{ gramas: 10, proteina_100g: 0.5 }, { gramas: 10, proteina_100g: 0.5 }], 0.1],
  ])('caso conferido à mão: %j = %p g', (itens, esperado) => {
    expect(calcularProteina(itens)).toBe(esperado);
  });
});
