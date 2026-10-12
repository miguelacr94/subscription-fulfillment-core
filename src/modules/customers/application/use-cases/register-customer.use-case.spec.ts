import { RegisterCustomerUseCase } from './register-customer.use-case';
import { CustomerRepositoryPort } from '../../domain/ports/outbound/customer-repository.port';
import { Customer } from '../../domain/models/customer.model';
import { Email } from '../../domain/value-objects/email.vo';

class InMemoryCustomerRepository implements CustomerRepositoryPort {
  private items: Customer[] = [];

  async save(customer: Customer): Promise<void> {
    this.items.push(customer);
  }

  async findById(id: string): Promise<Customer | null> {
    return this.items.find((c) => c.id === id) || null;
  }

  async findByEmail(email: Email): Promise<Customer | null> {
    return this.items.find((c) => c.email.equals(email)) || null;
  }

  async existsByEmail(email: Email): Promise<boolean> {
    return this.items.some((c) => c.email.equals(email));
  }
}

describe('RegisterCustomerUseCase', () => {
  let useCase: RegisterCustomerUseCase;
  let repo: InMemoryCustomerRepository;

  beforeEach(() => {
    repo = new InMemoryCustomerRepository();
    useCase = new RegisterCustomerUseCase(repo);
  });

  it('should register a new customer successfully', async () => {
    const result = await useCase.execute({
      email: 'test@procode.dev',
      firstName: 'Ana',
      lastName: 'García',
      passwordHash: 'secure_argon2_hash_value',
      shippingAddress: {
        street: 'Calle 100 #15-20',
        city: 'Bogotá',
        state: 'Cundinamarca',
        postalCode: '110111',
        country: 'Colombia',
      },
    });

    expect(result.isSuccess).toBe(true);
    const customer = result.getValue();
    expect(customer.email.value).toBe('test@procode.dev');
    expect(customer.fullName).toBe('Ana García');
    expect(customer.shippingAddress?.city).toBe('Bogotá');
  });

  it('should fail when email is already registered', async () => {
    await useCase.execute({
      email: 'duplicate@procode.dev',
      firstName: 'Ana',
      lastName: 'García',
      passwordHash: 'hash1',
    });

    const result = await useCase.execute({
      email: 'duplicate@procode.dev',
      firstName: 'Pedro',
      lastName: 'López',
      passwordHash: 'hash2',
    });

    expect(result.isSuccess).toBe(false);
    expect(result.error?.errorCode).toBe('CUSTOMER_ALREADY_EXISTS');
  });
});
