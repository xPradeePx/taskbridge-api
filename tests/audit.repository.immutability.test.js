jest.mock('../src/shared/prismaClient', () => ({
  auditEntry: { create: jest.fn(), findMany: jest.fn() },
}));

const auditRepository = require('../src/notifications/audit.repository');

describe('AuditRepository immutability (static contract check)', () => {
  test('no update method exists at any layer', () => {
    expect(auditRepository.update).toBeUndefined();
    expect(auditRepository.updateStatus).toBeUndefined();
  });

  test('no delete method exists at any layer', () => {
    expect(auditRepository.delete).toBeUndefined();
    expect(auditRepository.remove).toBeUndefined();
  });

  test('only create() and findByEntityForOrg() are exposed as public methods', () => {
    const publicMethods = Object.getOwnPropertyNames(Object.getPrototypeOf(auditRepository)).filter(
      (m) => m !== 'constructor'
    );
    expect(publicMethods.sort()).toEqual(['create', 'findByEntityForOrg'].sort());
  });
});