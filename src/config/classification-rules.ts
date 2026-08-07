import { RuleDefinition } from '../interfaces/rule-engine-interface';
import { EmailCategory, EmailImportance } from '../types/enums';

/**
 * MVP deterministic classification catalog.
 * Rules are ordered by priority by RuleEngineService, not by array position.
 */
export const CLASSIFICATION_RULES: readonly RuleDefinition[] = [
  {
    id: 'otp-code',
    description: 'One-time passwords and verification codes',
    category: EmailCategory.OTP,
    importance: EmailImportance.HIGH,
    confidence: 0.98,
    priority: 100,
    enabled: true,
    any: [
      { subjectPattern: '\\b(otp|one[- ]time password|verification code|security code)\\b' },
      { snippetPattern: '\\b(otp|verification code|security code)\\D{0,30}\\d{4,8}\\b' },
    ],
  },
  {
    id: 'github-notification',
    description: 'GitHub account and repository notifications',
    category: EmailCategory.GITHUB,
    importance: EmailImportance.NORMAL,
    confidence: 0.98,
    priority: 90,
    enabled: true,
    any: [
      { senderDomainIn: ['github.com'] },
      { senderAddressPattern: '@(?:notifications\\.)?github\\.com$' },
    ],
  },
  {
    id: 'calendar-event',
    description: 'Calendar invitations, changes, and reminders',
    category: EmailCategory.CALENDAR,
    importance: EmailImportance.HIGH,
    confidence: 0.9,
    priority: 85,
    enabled: true,
    any: [
      { subjectPattern: '\\b(invitation|invited you|event (?:updated|cancelled)|calendar reminder)\\b' },
      { senderDomainIn: ['calendar.google.com'] },
    ],
  },
  {
    id: 'travel-booking',
    description: 'Travel bookings, boarding passes, and itineraries',
    category: EmailCategory.TRAVEL,
    importance: EmailImportance.HIGH,
    confidence: 0.88,
    priority: 80,
    enabled: true,
    any: [
      { subjectPattern: '\\b(booking confirmation|flight|boarding pass|itinerary|hotel reservation)\\b' },
      { snippetPattern: '\\b(confirmation number|departure time|check-in)\\b' },
    ],
  },
  {
    id: 'payment-receipt',
    description: 'Payment and purchase receipts',
    category: EmailCategory.RECEIPTS,
    importance: EmailImportance.NORMAL,
    confidence: 0.9,
    priority: 78,
    enabled: true,
    any: [
      { subjectPattern: '\\b(receipt|payment (?:received|successful)|order paid)\\b' },
      { snippetPattern: '\\b(thank you for your (?:payment|purchase))\\b' },
    ],
  },
  {
    id: 'bill-due',
    description: 'Bills, invoices, and payment due notices',
    category: EmailCategory.BILLS,
    importance: EmailImportance.HIGH,
    confidence: 0.86,
    priority: 76,
    enabled: true,
    any: [
      { subjectPattern: '\\b(bill|invoice|statement)\\b.*\\b(due|ready|available)\\b' },
      { snippetPattern: '\\b(amount due|payment due|due date)\\b' },
    ],
  },
  {
    id: 'finance-alert',
    description: 'Banking, card, and account activity alerts',
    category: EmailCategory.FINANCE,
    importance: EmailImportance.HIGH,
    confidence: 0.84,
    priority: 74,
    enabled: true,
    any: [
      { subjectPattern: '\\b(transaction|bank|credit card|debit card|account alert)\\b' },
      { snippetPattern: '\\b(?:credited|debited|transaction)\\b.*\\b(?:account|card)\\b' },
    ],
  },
  {
    id: 'shopping-order',
    description: 'Shopping orders, shipping, and delivery updates',
    category: EmailCategory.SHOPPING,
    importance: EmailImportance.NORMAL,
    confidence: 0.84,
    priority: 70,
    enabled: true,
    any: [
      { subjectPattern: '\\b(order (?:confirmed|shipped|delivered)|shipping update|out for delivery)\\b' },
      { snippetPattern: '\\b(track(?:ing)? (?:your )?(?:order|package|shipment))\\b' },
    ],
  },
  {
    id: 'linkedin-notification',
    description: 'LinkedIn messages and network notifications',
    category: EmailCategory.LINKEDIN,
    importance: EmailImportance.NORMAL,
    confidence: 0.98,
    priority: 68,
    enabled: true,
    any: [{ senderDomainIn: ['linkedin.com', 'e.linkedin.com'] }],
  },
  {
    id: 'newsletter-list',
    description: 'Mailing-list newsletters',
    category: EmailCategory.NEWSLETTER,
    importance: EmailImportance.LOW,
    confidence: 0.88,
    priority: 50,
    enabled: true,
    all: [{ headerExists: ['listId', 'listUnsubscribe'] }],
  },
  {
    id: 'promotion-offer',
    description: 'Sales, discounts, and promotional offers',
    category: EmailCategory.PROMOTION,
    importance: EmailImportance.LOW,
    confidence: 0.72,
    priority: 40,
    enabled: true,
    any: [
      { subjectPattern: '\\b(sale|discount|offer|deal|coupon|save \\d+%)\\b' },
      { snippetPattern: '\\b(limited time|shop now|use code)\\b' },
    ],
  },
  {
    id: 'social-notification',
    description: 'Social network activity notifications',
    category: EmailCategory.SOCIAL,
    importance: EmailImportance.LOW,
    confidence: 0.82,
    priority: 35,
    enabled: true,
    any: [
      { senderDomainIn: ['facebookmail.com', 'instagram.com', 'x.com', 'twitter.com'] },
      { subjectPattern: '\\b(tagged you|mentioned you|new follower|friend request)\\b' },
    ],
  },
];
