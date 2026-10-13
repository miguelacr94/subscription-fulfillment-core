import { UpdateShippingAddressUseCase } from './update-shipping-address.use-case';
import { InMemoryCustomerRepository } from '../../infrastructure/adapters/in-memory-customer.repository';
import { Customer } from '../../domain/models/customer.model';
import { Email } from '../../domain/value-objects/email.vo';
import { Address } from '../../domain/value-objects/address.vo';

describe('UpdateShippingAddressUseCase', () => {
  let customerRepo: InMemoryCustomerRepository;
  let useCase: UpdateShippingAddressUseCase;

  beforeEach(() => {
    customerRepo = new InMemoryCustomerRepository();
    useCase = new UpdateShippingAddressUseCase(customerRepo);
  });

  it('debe actualizar la dirección de un cliente existente antes del corte', async () => {
    const existing = new Customer({
      id: 'cust-addr-1',
      email: Email.create('cliente@procode.dev'),
      firstName: 'María',
      lastName: 'Gómez',
      shippingAddress: Address.create({
        street: 'Calle 10 # 5-20',
        city: 'Medellín',
        state: 'Antioquia',
        postalCode: '050021',
        country: 'Colombia',
      }),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await customerRepo.save(existing);

    const result = await useCase.execute({
      customerId: 'cust-addr-1',
      street: 'Avenida El Poblado # 25-50 Apto 901',
      city: 'Medellín',
      state: 'Antioquia',
      postalCode: '050022',
      country: 'Colombia',
      additionalInfo: 'Dejar con el conserje',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.getValue().shippingAddress).toContain('Avenida El Poblado');
    expect(result.getValue().shippingAddress).toContain('Dejar con el conserje');

    const updated = await customerRepo.findById('cust-addr-1');
    expect(updated?.shippingAddress?.street).toBe('Avenida El Poblado # 25-50 Apto 901');
  });

  it('debe auto-aprovisionar y guardar la dirección si el cliente aún no existía en el repo', async () => {
    const result = await useCase.execute({
      customerId: 'cust-new-user',
      userEmail: 'nuevo@procode.dev',
      street: 'Carrera 15 # 85-30',
      city: 'Bogotá',
      state: 'Cundinamarca',
      postalCode: '110221',
      country: 'Colombia',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.getValue().customerId).toBe('cust-new-user');

    const created = await customerRepo.findById('cust-new-user');
    expect(created).toBeDefined();
    expect(created?.shippingAddress?.street).toBe('Carrera 15 # 85-30');
  });

  it('debe rechazar direcciones con datos incompletos o inválidos', async () => {
    const result = await useCase.execute({
      customerId: 'cust-invalid',
      street: 'A', // Demasiado corto
      city: 'Bogotá',
      state: 'Cundinamarca',
      postalCode: '110221',
      country: 'Colombia',
    });

    expect(result.isSuccess).toBe(false);
    expect(result.error?.message).toContain('Dirección de envío inválida');
  });
});
