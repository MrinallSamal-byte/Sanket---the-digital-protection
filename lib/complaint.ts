// Builds a plain-text incident summary to paste into cybercrime.gov.in or read
// out on the 1930 call. Runs only in the browser; nothing here is uploaded.

export interface ComplaintDetails {
  when: string;
  amount: string;
  method: string;
  transactionId: string;
  yourBank: string;
  suspect: string;
  story: string;
  message: string;
}

export const EMPTY_COMPLAINT: ComplaintDetails = {
  when: '',
  amount: '',
  method: '',
  transactionId: '',
  yourBank: '',
  suspect: '',
  story: '',
  message: '',
};

/** sessionStorage key used to carry a checked message over to /help. */
export const PREFILL_KEY = 'sanket-complaint-prefill';

export function buildComplaint(d: ComplaintDetails): string {
  const line = (label: string, value: string) => `${label}: ${value.trim() || '(not known)'}`;
  return [
    'CYBER FRAUD INCIDENT SUMMARY',
    '',
    line('Date and time of incident', d.when.replace('T', ' ')),
    line('Amount lost (Rs)', d.amount),
    line('How it was paid', d.method),
    line('Transaction / UTR number', d.transactionId),
    line('My bank or wallet', d.yourBank),
    line('Suspect phone / UPI id / account / link', d.suspect),
    '',
    'What happened:',
    d.story.trim() || '(describe in your own words)',
    '',
    'Message received:',
    d.message.trim() || '(attach a screenshot)',
  ].join('\n');
}
