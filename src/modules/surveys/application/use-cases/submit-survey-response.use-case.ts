import { SurveyResponse, AnswerItem } from '../../domain/models/survey-response.model';
import { SurveyRepositoryPort } from '../../domain/ports/outbound/survey-repository.port';
import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { v4 as uuidv4 } from 'uuid';

export class SurveyNotActiveException extends DomainException {
  public readonly errorCode = 'SURVEY_NOT_ACTIVE';
  constructor(versionId: string) {
    super(`La encuesta con versión "${versionId}" no está disponible o no se encuentra activa.`);
  }
}

export class MissingRequiredQuestionException extends DomainException {
  public readonly errorCode = 'MISSING_REQUIRED_QUESTION';
  constructor(questionCode: string) {
    super(`La pregunta obligatoria con código "${questionCode}" no ha sido respondida.`);
  }
}

export interface AnswerSubmissionInput {
  questionId: string;
  selectedOptionIds?: string[];
  textValue?: string;
}

export interface SubmitSurveyResponseInput {
  customerId: string;
  surveyVersionId: string;
  subscriptionId?: string;
  answers: AnswerSubmissionInput[];
}

export class SubmitSurveyResponseUseCase {
  constructor(private readonly surveyRepo: SurveyRepositoryPort) {}

  public async execute(input: SubmitSurveyResponseInput): Promise<Result<SurveyResponse, DomainException>> {
    const surveyVersion = await this.surveyRepo.findVersionById(input.surveyVersionId);

    if (!surveyVersion || !surveyVersion.isActive) {
      return Result.fail(new SurveyNotActiveException(input.surveyVersionId));
    }

    // Validar preguntas requeridas
    for (const question of surveyVersion.questions) {
      if (question.isRequired) {
        const found = input.answers.find((a) => a.questionId === question.id);
        const hasOptions = found?.selectedOptionIds && found.selectedOptionIds.length > 0;
        const hasText = found?.textValue && found.textValue.trim().length > 0;

        if (!found || (!hasOptions && !hasText)) {
          return Result.fail(new MissingRequiredQuestionException(question.code));
        }
      }
    }

    // Construir snapshot inmutable de respuestas
    const processedAnswers: AnswerItem[] = [];
    for (const answerInput of input.answers) {
      const question = surveyVersion.findQuestionById(answerInput.questionId);
      if (question) {
        processedAnswers.push({
          questionId: question.id,
          questionCode: question.code,
          questionTextSnapshot: question.text,
          selectedOptionIds: answerInput.selectedOptionIds ? [...answerInput.selectedOptionIds] : undefined,
          textValue: answerInput.textValue,
        });
      }
    }

    const response = new SurveyResponse({
      id: uuidv4(),
      customerId: input.customerId,
      subscriptionId: input.subscriptionId,
      surveyVersionId: surveyVersion.id,
      versionNumberSnapshot: surveyVersion.versionNumber,
      answers: processedAnswers,
      submittedAt: new Date(),
    });

    await this.surveyRepo.saveResponse(response);
    return Result.ok(response);
  }
}
