import { CLASSIFICATION_RULES } from '../config/classification-rules';
import { ClassifiableEmail } from '../interfaces/classification-interface';
import {
  RuleContext,
  RuleDefinition,
  RuleMatch,
  RuleMatcher,
} from '../interfaces/rule-engine-interface';

const regexCache = new Map<string, RegExp>();

const getPattern = (source: string): RegExp => {
  const cached = regexCache.get(source);
  if (cached) {
    return cached;
  }

  const pattern = new RegExp(source, 'i');
  regexCache.set(source, pattern);
  return pattern;
};

const getMatcherPatterns = (matcher: RuleMatcher): string[] => {
  return [
    matcher.senderAddressPattern,
    matcher.subjectPattern,
    matcher.snippetPattern,
    matcher.listIdPattern,
  ].filter((pattern): pattern is string => Boolean(pattern));
};

// Compile trusted catalog patterns once when this module is loaded.
for (const rule of CLASSIFICATION_RULES) {
  for (const matcher of [...(rule.all ?? []), ...(rule.any ?? [])]) {
    getMatcherPatterns(matcher).forEach(getPattern);
  }
}

const hasHeaderValue = (
  email: ClassifiableEmail,
  header: keyof ClassifiableEmail['headers']
): boolean => Boolean(email.headers[header]?.trim());

const matchesMatcher = (email: ClassifiableEmail, matcher: RuleMatcher): boolean => {
  const checks: boolean[] = [];
  const senderAddress = email.sender.address.toLowerCase();
  const senderDomain = senderAddress.split('@').at(-1);

  if (matcher.senderDomainIn) {
    checks.push(
      Boolean(senderDomain) &&
        matcher.senderDomainIn.some((domain) => senderDomain === domain.toLowerCase())
    );
  }
  if (matcher.senderAddressPattern) {
    checks.push(getPattern(matcher.senderAddressPattern).test(senderAddress));
  }
  if (matcher.subjectPattern) {
    checks.push(getPattern(matcher.subjectPattern).test(email.subject));
  }
  if (matcher.snippetPattern) {
    checks.push(getPattern(matcher.snippetPattern).test(email.snippet));
  }
  if (matcher.headerExists) {
    checks.push(matcher.headerExists.every((header) => hasHeaderValue(email, header)));
  }
  if (matcher.listIdPattern) {
    checks.push(getPattern(matcher.listIdPattern).test(email.headers.listId ?? ''));
  }

  return checks.length > 0 && checks.every(Boolean);
};

const matchesRule = (email: ClassifiableEmail, rule: RuleDefinition): boolean => {
  const hasAll = Boolean(rule.all?.length);
  const hasAny = Boolean(rule.any?.length);
  const allMatched = !hasAll || rule.all!.every((matcher) => matchesMatcher(email, matcher));
  const anyMatched = !hasAny || rule.any!.some((matcher) => matchesMatcher(email, matcher));

  return (hasAll || hasAny) && allMatched && anyMatched;
};

/**
 * Evaluates deterministic rules and returns the highest-priority confident match.
 */
export class RuleEngineService {
  static evaluate(
    context: RuleContext,
    rules: readonly RuleDefinition[] = CLASSIFICATION_RULES
  ): RuleMatch | undefined {
    const matchedRule = rules
      .filter(
        (rule) =>
          rule.enabled &&
          rule.confidence >= context.confidenceThreshold &&
          matchesRule(context.email, rule)
      )
      .sort((left, right) => right.priority - left.priority || right.confidence - left.confidence)[0];

    if (!matchedRule) {
      return undefined;
    }

    return {
      ruleId: matchedRule.id,
      category: matchedRule.category,
      importance: matchedRule.importance,
      confidence: matchedRule.confidence,
      priority: matchedRule.priority,
    };
  }
}
