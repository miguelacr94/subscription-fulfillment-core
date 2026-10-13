import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { InMemoryCustomerRepository } from './infrastructure/adapters/in-memory-customer.repository';
import { UpdateShippingAddressUseCase } from './application/use-cases/update-shipping-address.use-case';
import { RegisterCustomerUseCase } from './application/use-cases/register-customer.use-case';

@Module({
  controllers: [CustomersController],
  providers: [
    InMemoryCustomerRepository,
    {
      provide: UpdateShippingAddressUseCase,
      useFactory: (repo: InMemoryCustomerRepository) => {
        return new UpdateShippingAddressUseCase(repo);
      },
      inject: [InMemoryCustomerRepository],
    },
    {
      provide: RegisterCustomerUseCase,
      useFactory: (repo: InMemoryCustomerRepository) => {
        return new RegisterCustomerUseCase(repo);
      },
      inject: [InMemoryCustomerRepository],
    },
  ],
  exports: [
    InMemoryCustomerRepository,
    UpdateShippingAddressUseCase,
    RegisterCustomerUseCase,
  ],
})
export class CustomersModule {}
