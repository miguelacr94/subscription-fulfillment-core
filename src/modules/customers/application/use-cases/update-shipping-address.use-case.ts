import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { CustomerRepositoryPort } from '../../domain/ports/outbound/customer-repository.port';
import { Address } from '../../domain/value-objects/address.vo';
import { Customer } from '../../domain/models/customer.model';
import { Email } from '../../domain/value-objects/email.vo';

export class UpdateShippingAddressException extends DomainException {
  public readonly errorCode = 'UPDATE_SHIPPING_ADDRESS_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface UpdateShippingAddressInput {
  customerId: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  additionalInfo?: string;
  userEmail?: string;
}

export interface UpdateShippingAddressOutput {
  customerId: string;
  shippingAddress: string;
  notice: string;
}

export class UpdateShippingAddressUseCase {
  constructor(private readonly customerRepo: CustomerRepositoryPort) {}

  public async execute(
    input: UpdateShippingAddressInput,
  ): Promise<Result<UpdateShippingAddressOutput, DomainException>> {
    try {
      const address = Address.create({
        street: input.street,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        country: input.country,
        additionalInfo: input.additionalInfo,
      });

      let customer = await this.customerRepo.findById(input.customerId);
      if (!customer) {
        const email = input.userEmail || `${input.customerId}@procode.dev`;
        customer = new Customer({
          id: input.customerId,
          email: Email.create(email),
          firstName: 'Suscriptor',
          lastName: 'Procode',
          shippingAddress: address,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      } else {
        customer.updateShippingAddress(address);
      }

      await this.customerRepo.save(customer);

      return Result.ok({
        customerId: customer.id,
        shippingAddress: address.toFullString(),
        notice: 'Dirección actualizada. Aplicará para todos los despachos no despachados ni cerrados.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al actualizar dirección de envío';
      return Result.fail(new UpdateShippingAddressException(message));
    }
  }
}
