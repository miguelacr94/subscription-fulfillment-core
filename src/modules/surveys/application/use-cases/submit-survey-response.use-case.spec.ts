import { SubmitSurveyResponseUseCase } from './submit-survey-response.use-case';
import { SurveyRepositoryPort } from '../../domain/ports/outbound/survey-repository.port';
import { SurveyVersion } from '../../domain/models/survey-version.model';
import { SurveyQuestion, QuestionType } from '../../domain/models/survey-question.model';
import { SurveyResponse } from '../../domain/models/survey-response.model';

class InMemorySurveyRepository implements SurveyRepositoryPort {
  private versions: SurveyVersion[] = [];
  private responses: SurveyResponse[] = [];

  addVersion(version: SurveyVersion): void {
    this.versions.push(version);
  }

  async findActiveVersion(): Promise<SurveyVersion | null> {
    return this.versions.find((v) => v.isActive) || null;
  }

  async findVersionById(id: string): Promise<SurveyVersion | null> {
    return this.versions.find((v) => v.id === id) || null;
  }

  async saveVersion(version: SurveyVersion): Promise<void> {
    this.versions.push(version);
  }

  async saveResponse(response: SurveyResponse): Promise<void> {
    this.responses.push(response);
  }

  async findResponsesByCustomer(customerId: string): Promise<readonly SurveyResponse[]> {
    return this.responses.filter((r) => r.customerId === customerId);
  }
}

describe('SubmitSurveyResponseUseCase', () => {
  let useCase: SubmitSurveyResponseUseCase;
  let repo: InMemorySurveyRepository;

  const sampleQuestion = new SurveyQuestion({
    id: 'q-pref-roast',
    surveyVersionId: 'sv-v1',
    code: 'COFFEE_ROAST_PREF',
    text: '¿Qué nivel de tueste prefieres en tus cafés de especialidad?',
    type: QuestionType.SINGLE_CHOICE,
    options: [
      { id: 'opt-light', label: 'Tueste Claro (Frutal/Floral)', value: 'light' },
      { id: 'opt-medium', label: 'Tueste Medio (Equilibrado)', value: 'medium' },
      { id: 'opt-dark', label: 'Tueste Oscuro (Chocolatoso)', value: 'dark' },
    ],
    isRequired: true,
    orderIndex: 1,
  });

  const sampleVersion = new SurveyVersion({
    id: 'sv-v1',
    versionNumber: 1,
    title: 'Cuestionario de Preferencias de Café v1',
    description: 'Personaliza el contenido de tu cajita mensual',
    isActive: true,
    questions: [sampleQuestion],
    publishedAt: new Date(),
  });

  beforeEach(() => {
    repo = new InMemorySurveyRepository();
    repo.addVersion(sampleVersion);
    useCase = new SubmitSurveyResponseUseCase(repo);
  });

  it('should store customer responses with immutable question text snapshots', async () => {
    const result = await useCase.execute({
      customerId: 'cust-123',
      surveyVersionId: 'sv-v1',
      answers: [
        {
          questionId: 'q-pref-roast',
          selectedOptionIds: ['opt-light'],
        },
      ],
    });

    expect(result.isSuccess).toBe(true);
    const response = result.getValue();
    expect(response.answers).toHaveLength(1);
    expect(response.answers[0]?.questionCode).toBe('COFFEE_ROAST_PREF');
    expect(response.answers[0]?.questionTextSnapshot).toBe(
      '¿Qué nivel de tueste prefieres en tus cafés de especialidad?',
    );
    expect(response.versionNumberSnapshot).toBe(1);
  });

  it('should reject submission if a required question is missing', async () => {
    const result = await useCase.execute({
      customerId: 'cust-123',
      surveyVersionId: 'sv-v1',
      answers: [],
    });

    expect(result.isSuccess).toBe(false);
    expect(result.error?.errorCode).toBe('MISSING_REQUIRED_QUESTION');
  });
});
