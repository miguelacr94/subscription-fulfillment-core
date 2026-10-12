import { Customer } from '../../domain/models/customer.model';
import { Email } from '../../domain/value-objects/email.vo';
import { Address, AddressProps } from '../../domain/value-objects/address.vo';
import { CustomerRepositoryPort } from '../../domain/ports/outbound/customer-repository.port';
import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { v4 as uuidv4 } from 'uuid';

export class CustomerAlreadyExistsException extends DomainException {
  public readonly errorCode = 'CUSTOMER_ALREADY_EXISTS';
  constructor(email: string) {
    super(`Ya existe un cliente registrado con el correo "${email}".`);
  }
}

export interface RegisterCustomerInput {
  email: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
  shippingAddress?: AddressProps;
}

export class RegisterCustomerUseCase {
  constructor(private readonly customerRepo: CustomerRepositoryPort) {}

  public async execute(input: RegisterCustomerInput): Promise<Result<Customer, DomainException>> {
    const emailVo = Email.create(input.email);
    const exists = await this.customerRepo.existsByEmail(emailVo);

    if (exists) {
      return Result.fail(new CustomerAlreadyExistsException(input.email));
    }

    const addressVo = input.shippingAddress ? Address.create(input.shippingAddress) : undefined;
    const now = new Date();

    const customer = new Customer({
      id: uuidv4(),
      email: emailVo,
      firstName: input.firstName,
      lastName: input.lastName,
      passwordHash: input.passwordHash,
      shippingAddress: addressVo,
      createdAt: now,
      updatedAt: now,
    });

    await this.customerRepo.save(customer);
    return Result.ok(customer);
  }
}
