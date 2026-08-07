import { ClassifiableEmail } from './classification-interface';
import { EmailHeaders } from './email-message-interface';
import { EmailCategory, EmailImportance } from '../types/enums';

/**
 * Fields inside one matcher are ANDed. A rule can compose matchers with all/any.
 * Pattern strings keep rule definitions serializable and provider-independent.
 */
export interface RuleMatcher {
  senderDomainIn?: string[];
  senderAddressPattern?: string;
  subjectPattern?: string;
  snippetPattern?: string;
  headerExists?: (keyof EmailHeaders)[];
  listIdPattern?: string;
}

export interface RuleDefinition {
  id: string;
  description: string;
  category: EmailCategory;
  importance: EmailImportance;
  confidence: number;
  priority: number;
  enabled: boolean;
  all?: RuleMatcher[];
  any?: RuleMatcher[];
}

export interface RuleContext {
  email: ClassifiableEmail;
  confidenceThreshold: number;
}

export interface RuleMatch {
  ruleId: string;
  category: EmailCategory;
  importance: EmailImportance;
  confidence: number;
  priority: number;
}

export interface RuleEngine {
  evaluate(context: RuleContext): RuleMatch | undefined;
}
