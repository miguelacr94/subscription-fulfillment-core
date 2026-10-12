import { Customer } from '../../models/customer.model';
import { Email } from '../../value-objects/email.vo';

export interface CustomerRepositoryPort {
  save(customer: Customer): Promise<void>;
  findById(id: string): Promise<Customer | null>;
  findByEmail(email: Email): Promise<Customer | null>;
  existsByEmail(email: Email): Promise<boolean>;
}
