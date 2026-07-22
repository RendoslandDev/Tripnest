/**
 * TripNest End-User Licence Agreement — content and versioning.
 *
 * Bump EULA_VERSION whenever the terms change: the acceptance gate compares it to what the user
 * last accepted (stored server-side and mirrored on the session) and re-prompts on a mismatch.
 * Use a date so "which version did they accept" is legible in the audit trail.
 *
 * Each section carries both the binding `body` and a plain-language `inShort`. The summary is
 * what makes this readable rather than a wall nobody reads — but it never replaces the terms,
 * and the UI says so.
 */

export const EULA_VERSION = '2026-07-21';
export const EULA_EFFECTIVE = '21 July 2026';

export interface EulaSection {
  id: string;
  title: string;
  /** One-line plain-language gist, shown alongside the formal text. */
  inShort: string;
  body: string[];
}

export const EULA_SECTIONS: EulaSection[] = [
  {
    id: 'acceptance',
    title: '1. Acceptance of these terms',
    inShort: 'Using TripNest means you agree to these terms.',
    body: [
      'This End-User Licence Agreement ("Agreement") is a binding contract between you and TripNest '
        + 'governing your use of the TripNest platform, mobile and web applications, and related services '
        + '(together, the "Service").',
      'By creating an account, or by accessing or using the Service, you confirm that you have read, '
        + 'understood and agree to be bound by this Agreement. If you do not agree, you must not use the Service.',
      'You must be at least 18 years of age, or the age of majority in your jurisdiction, to use the Service.',
    ],
  },
  {
    id: 'identity',
    title: '2. Identity verification',
    inShort: 'You must give true identity details; we verify them against the Ghana Card.',
    body: [
      'Certain features require identity verification against the Ghana Card through TripNest’s '
        + 'verification partner. You agree that all information you provide is true, accurate and your own.',
      'You may not impersonate any person, use another person’s identity documents, or create an account '
        + 'on behalf of someone else without their authority.',
      'Your verified legal name is bound to your identity and appears on your member card and on any '
        + 'agreement you sign. It cannot be altered after verification.',
    ],
  },
  {
    id: 'bookings',
    title: '3. Bookings, payments and escrow',
    inShort: 'Payments are held in escrow and released per the booking and cancellation policy.',
    body: [
      'TripNest facilitates bookings between guests and hosts. Payments you make are held in escrow and '
        + 'released to the host according to the booking terms, the listing’s cancellation policy, and '
        + 'applicable law.',
      'You are responsible for reviewing a listing’s price, dates, house rules and cancellation policy '
        + 'before booking. Refunds, where due, are calculated under the policy shown at the time of booking.',
      'TripNest is not a party to the tenancy itself. Rental agreements are concluded between the guest and '
        + 'the host; TripNest provides the tools to record and sign them.',
    ],
  },
  {
    id: 'agreements',
    title: '4. Digital agreements and signatures',
    inShort: 'Agreements you sign in the app are legally binding, just like on paper.',
    body: [
      'When you sign a rental or other agreement through the Service, your electronic signature is intended '
        + 'to have the same legal effect as a handwritten signature.',
      'Each signed agreement is bound to the exact terms presented to you by a cryptographic hash; altering '
        + 'the terms after signing invalidates that binding, which is detectable on the document.',
      'You are responsible for reading an agreement, in a language you understand, before you sign it. '
        + 'Read-aloud and plain-language summaries are provided as aids and do not replace the signed text.',
    ],
  },
  {
    id: 'conduct',
    title: '5. Acceptable use',
    inShort: 'No fraud, harassment, off-platform payment schemes, or illegal listings.',
    body: [
      'You agree not to use the Service to: post false or misleading listings; harass, threaten or defraud '
        + 'any person; solicit payments outside the platform to evade its protections; or list property you '
        + 'have no right to let.',
      'You agree not to attempt to access accounts or data that are not yours, to disrupt the Service, or to '
        + 'reverse-engineer, scrape or resell it except as permitted by law.',
      'TripNest may suspend or terminate accounts that breach this section, and may report unlawful conduct '
        + 'to the relevant authorities.',
    ],
  },
  {
    id: 'safety',
    title: '6. Safety',
    inShort: 'Safety features help, but your own judgement and local laws still apply.',
    body: [
      'The Service offers safety features such as check-ins and alerts to trusted contacts. These are '
        + 'assistance tools, not a substitute for your own judgement, local emergency services, or the law.',
      'TripNest does not guarantee the conduct of any guest, host or third party. Meet, transact and travel '
        + 'with the same care you would exercise generally.',
    ],
  },
  {
    id: 'data',
    title: '7. Your data',
    inShort: 'We collect what we need to run the Service and protect your identity data.',
    body: [
      'TripNest processes your personal data to operate the Service, verify identity, process payments and '
        + 'keep the platform safe, in accordance with its Privacy Policy and applicable data-protection law.',
      'Sensitive identity information, including Ghana Card imagery, is handled by the verification authority '
        + 'and is not redistributed by TripNest.',
    ],
  },
  {
    id: 'liability',
    title: '8. Disclaimers and liability',
    inShort: 'The Service is provided as-is; our liability is limited as far as the law allows.',
    body: [
      'The Service is provided on an "as is" and "as available" basis. To the fullest extent permitted by '
        + 'law, TripNest disclaims all warranties, express or implied, including fitness for a particular purpose.',
      'To the fullest extent permitted by law, TripNest is not liable for indirect, incidental or '
        + 'consequential losses, or for the acts or omissions of guests, hosts or third parties.',
      'Nothing in this Agreement excludes liability that cannot be excluded under applicable law.',
    ],
  },
  {
    id: 'changes',
    title: '9. Changes and termination',
    inShort: 'We can update these terms; you can stop using TripNest at any time.',
    body: [
      'TripNest may update this Agreement. When it does, you will be asked to review and accept the updated '
        + 'terms before continuing to use the Service.',
      'You may stop using the Service and close your account at any time. Certain obligations, including those '
        + 'relating to concluded bookings, payments and signed agreements, survive termination.',
    ],
  },
  {
    id: 'law',
    title: '10. Governing law',
    inShort: 'Ghanaian law governs this agreement.',
    body: [
      'This Agreement is governed by the laws of the Republic of Ghana, and the courts of Ghana have '
        + 'jurisdiction over any dispute arising from it, without prejudice to any mandatory consumer-protection '
        + 'rights you may have.',
      `Effective ${EULA_EFFECTIVE}. This summary and plain-language notes are provided for readability and do `
        + 'not themselves constitute legal advice.',
    ],
  },
];
