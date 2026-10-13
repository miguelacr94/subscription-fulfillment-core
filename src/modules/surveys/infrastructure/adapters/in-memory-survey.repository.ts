import { Injectable } from '@nestjs/common';
import { SurveyRepositoryPort } from '../../domain/ports/outbound/survey-repository.port';
import { SurveyVersion } from '../../domain/models/survey-version.model';
import { SurveyResponse } from '../../domain/models/survey-response.model';

@Injectable()
export class InMemorySurveyRepository implements SurveyRepositoryPort {
  private versions: Map<string, SurveyVersion> = new Map();
  private responses: SurveyResponse[] = [];

  async findActiveVersion(): Promise<SurveyVersion | null> {
    for (const v of this.versions.values()) {
      if (v.isActive) {
        return v;
      }
    }
    return null;
  }

  async findVersionById(id: string): Promise<SurveyVersion | null> {
    return this.versions.get(id) || null;
  }

  async saveVersion(version: SurveyVersion): Promise<void> {
    this.versions.set(version.id, version);
  }

  async saveResponse(response: SurveyResponse): Promise<void> {
    this.responses.push(response);
  }

  async findResponsesByCustomer(customerId: string): Promise<readonly SurveyResponse[]> {
    return this.responses.filter((r) => r.customerId === customerId);
  }

  clear(): void {
    this.versions.clear();
    this.responses = [];
  }
}
