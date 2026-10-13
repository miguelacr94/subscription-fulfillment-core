import { Injectable } from '@nestjs/common';
import { CustomerRepositoryPort } from '../../domain/ports/outbound/customer-repository.port';
import { Customer } from '../../domain/models/customer.model';
import { Email } from '../../domain/value-objects/email.vo';

@Injectable()
export class InMemoryCustomerRepository implements CustomerRepositoryPort {
  private readonly customers: Map<string, Customer> = new Map();

  async save(customer: Customer): Promise<void> {
    this.customers.set(customer.id, customer);
  }

  async findById(id: string): Promise<Customer | null> {
    return this.customers.get(id) || null;
  }

  async findByEmail(email: Email): Promise<Customer | null> {
    for (const customer of this.customers.values()) {
      if (customer.email.equals(email)) {
        return customer;
      }
    }
    return null;
  }

  async existsByEmail(email: Email): Promise<boolean> {
    const existing = await this.findByEmail(email);
    return existing !== null;
  }

  clear(): void {
    this.customers.clear();
  }
}
