import { Injectable } from '@nestjs/common';
import { CustomerPaymentMethodRepositoryPort } from '../../domain/ports/outbound/customer-payment-method-repository.port';
import { CustomerPaymentMethod } from '../../domain/models/customer-payment-method.model';

@Injectable()
export class InMemoryCustomerPaymentMethodRepository implements CustomerPaymentMethodRepositoryPort {
  private readonly methods: Map<string, CustomerPaymentMethod> = new Map();

  async save(method: CustomerPaymentMethod): Promise<void> {
    this.methods.set(method.id, method);
  }

  async findById(id: string): Promise<CustomerPaymentMethod | null> {
    return this.methods.get(id) || null;
  }

  async findDefaultByCustomerId(customerId: string): Promise<CustomerPaymentMethod | null> {
    for (const method of this.methods.values()) {
      if (method.customerId === customerId && method.isDefault) {
        return method;
      }
    }
    return null;
  }

  async findAllByCustomerId(customerId: string): Promise<readonly CustomerPaymentMethod[]> {
    return Array.from(this.methods.values()).filter((m) => m.customerId === customerId);
  }

  clear(): void {
    this.methods.clear();
  }
}
