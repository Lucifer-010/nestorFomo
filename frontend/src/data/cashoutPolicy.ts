export interface PolicySection {
  number: string;
  title: string;
  body: string[];
  bullets?: string[];
}

export const CASHOUT_POLICY_TITLE =
  'Wallet Activation, Security Stake & Withdrawal Protection Policy';

export const CASHOUT_POLICY_SUBTITLE =
  'Official Platform Policy · Web3 Withdrawal Framework';

export const CASHOUT_POLICY_SECTIONS: PolicySection[] = [
  {
    number: '1',
    title: 'Introduction',
    body: [
      'At our platform, the security of our users, digital assets, and transactions is a priority. To strengthen transaction security, reduce fraudulent withdrawal attempts, and promote responsible wallet usage, we have introduced a Wallet Activation and Security Stake Policy.',
      'Under this policy, users requesting withdrawals must connect an active and compatible cryptocurrency wallet and maintain a security stake equivalent to 15% of the requested withdrawal amount. This stake serves as a temporary security measure during a mandatory three-hour transaction review period.',
    ],
  },
  {
    number: '2',
    title: 'Wallet Connection & Activation Requirements',
    body: [
      'Before a withdrawal request can be processed, users must connect a compatible cryptocurrency wallet to their platform account.',
      'Important: Connecting a wallet does not require users to disclose their private keys, passwords, or recovery phrases.',
    ],
    bullets: [
      'The wallet must be active and accessible.',
      'The user must demonstrate control of the wallet through an approved cryptographic signature verification process.',
      'The wallet must support the blockchain network used for the transaction.',
      'The wallet must have sufficient available funds to meet the 15% security stake requirement.',
      'The wallet must not be subject to restrictions preventing the required smart-contract interaction.',
    ],
  },
  {
    number: '3',
    title: 'Mandatory 15% Wallet Security Stake',
    body: [
      'All withdrawal requests are subject to a security stake requirement equivalent to 15% of the requested withdrawal amount (Security Stake = Withdrawal Amount × 15%).',
      'The security stake is separate from the requested withdrawal amount and is not intended to function as a platform service fee. For example: a $1,000 withdrawal requires a $150 refundable stake; a $5,000 withdrawal requires a $750 refundable stake.',
    ],
  },
  {
    number: '4',
    title: 'Purpose & Benefits of the Security Stake',
    body: [
      'The Wallet Security Stake mechanism provides enhanced wallet verification, additional fraud prevention, improved transaction accountability, a dedicated three-hour user protection window, and stronger ecosystem security.',
    ],
  },
  {
    number: '5',
    title: 'Three-Hour Security Review Period',
    body: [
      'Every qualifying withdrawal transaction is subject to a mandatory three-hour security review period beginning once the 15% security stake is confirmed and the withdrawal is initiated.',
    ],
    bullets: [
      'Stage 1 — Withdrawal Initiation: User submits request and completes wallet verification.',
      'Stage 2 — Security Stake Confirmation: Required 15% security stake is locked under disclosed smart-contract terms.',
      'Stage 3 — Security Review Begins: Three-hour countdown starts from confirmation.',
      'Stage 4 — Fraud Monitoring & Reporting: Users can contact official support immediately if suspicious activity is noticed.',
      'Stage 5 — Security Stake Release: After 3 hours, the stake becomes eligible for automatic release if no unresolved fraud report exists.',
    ],
  },
  {
    number: '6',
    title: 'Security Stake Refund Policy',
    body: [
      'The 15% security stake is designed to be refundable and is not a permanent deposit, withdrawal penalty, or platform revenue charge. Once the mandatory three-hour review period expires with no unresolved fraud report, the stake is released back to the designated user-controlled wallet.',
    ],
  },
  {
    number: '7',
    title: 'Fraud Reporting & Unauthorized Transaction Protection',
    body: [
      'Monitor your account and connected wallet during the three-hour review window. Contact official support immediately if you notice a withdrawal you did not initiate, unauthorized wallet connection activity, suspicious changes to withdrawal details, or suspected account compromise.',
    ],
  },
  {
    number: '8',
    title: 'Withdrawal Eligibility & Compliance',
    body: [
      'To qualify for withdrawal processing, users must maintain an active account in good standing, connect a compatible wallet, complete ownership verification, meet the 15% security stake requirement, and comply with platform security requirements.',
    ],
  },
  {
    number: '9',
    title: 'Smart Contract Security & Transparency',
    body: [
      'Where implemented through a smart contract, the contract records the stake amount, user wallet address, and timestamp, enforces the 3-hour review window, prevents premature release, and provides independently verifiable blockchain explorer records. No user should ever be required to provide private keys or recovery phrases.',
    ],
  },
  {
    number: '10',
    title: 'Network Fees & Transaction Costs',
    body: [
      'Blockchain network or gas fees are separate from the refundable 15% security stake and are always disclosed before authorization.',
    ],
  },
  {
    number: '11',
    title: 'User Responsibilities',
    body: [
      'Users are responsible for keeping wallet credentials confidential, never disclosing private keys or recovery phrases, reviewing transaction details before signing, and reporting suspicious activity immediately. The platform will never require users to disclose their recovery phrases or private keys.',
    ],
  },
  {
    number: '12',
    title: 'Limitations, Disputes & Consent',
    body: [
      'Blockchain transactions may be irreversible once confirmed. By initiating a withdrawal request, you acknowledge that you have read and agreed to the 15% refundable security stake, mandatory 3-hour review period, and fraud reporting terms.',
    ],
  },
];
