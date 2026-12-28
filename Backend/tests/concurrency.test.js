const prisma = require('../src/config/prisma');
const { generateNumber } = require('../src/utils/counter');
const { randomUUID } = require('crypto');

describe('Concurrency & Counter Locking Tests', () => {
  const testCompanyId = randomUUID();

  afterAll(async () => {
    // Clean up test counters
    await prisma.counter.deleteMany({
      where: { scopeId: testCompanyId },
    });
    await prisma.$disconnect();
  });

  test('Concurrent number generation should produce 10 strictly sequential, unique identifiers with zero collision', async () => {
    const concurrentCount = 10;
    const prefix = 'INV';

    // Dispatch 10 simultaneous generation requests at the exact same millisecond
    const promises = Array.from({ length: concurrentCount }).map(() =>
      generateNumber('invoice', testCompanyId, prefix, 4)
    );

    const generatedNumbers = await Promise.all(promises);

    // Verify exactly 10 items
    expect(generatedNumbers).toHaveLength(concurrentCount);

    // Verify all are unique (Set size equals array length)
    const uniqueNumbers = new Set(generatedNumbers);
    expect(uniqueNumbers.size).toBe(concurrentCount);

    // Verify sequential format (INV-0001 through INV-0010)
    for (let i = 1; i <= concurrentCount; i++) {
      const expected = `${prefix}-${String(i).padStart(4, '0')}`;
      expect(uniqueNumbers.has(expected)).toBe(true);
    }
  });
});
