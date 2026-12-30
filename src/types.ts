export type RouteView =
  | 'home'
  | 'explore'
  | 'quickExplore'
  | 'campaign'
  | 'agents'
  | 'refer'
  | 'tasks'
  | 'myTasks'
  | 'watchEarn'
  | 'dailyBonus'
  | 'wallet'
  | 'ongoing'
  | 'leaderboard'
  | 'profile'
  | 'history'
  | 'gmail'
  | 'auth'
  | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  mobile: string;
  email: string;
  authMethod: 'google' | 'password';
  referralCode: string;
  referredByCode: string | null;
  verifiedReferralsCount: number;
  referralRewardBatchesClaimed: number;
  agentsBalance: number;
  walletBalanceInr: number;
  gamePointsBalance: number;
  createdAt: number;
}

export interface AgentOffer {
  id: string;
  title: string;
  priceInr: number;
  agentsCount: number;
  description: string;
  deliveryNote: string;
  active: boolean;
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AgentRequest {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  offerId: string;
  offerTitle: string;
  priceInr: number;
  agentsCount: number;
  paymentMethod: 'WALLET' | 'UPI_REF';
  paymentRef: string;
  contactOptIn: string;
  status: RequestStatus;
  createdAt: number;
  resolvedAt?: number;
  adminNote?: string;
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  referrerCode: string;
  referredUserId: string;
  referredName: string;
  referredMobileMasked: string;
  status: RequestStatus;
  createdAt: number;
  resolvedAt?: number;
}

export interface BotTask {
  id: string;
  title: string;
  botHandle: string;
  description: string;
  rewardLabel: string;
  unlockFeeInr: number;
  active: boolean;
}

export interface BotTaskSubmission {
  id: string;
  taskId: string;
  taskTitle: string;
  unlockFeeInr: number;
  userId: string;
  userName: string;
  paymentRef: string;
  telegramUsername: string;
  proofNote: string;
  status: RequestStatus;
  createdAt: number;
  resolvedAt?: number;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'AGENT_PURCHASE' | 'AGENT_REFUND' | 'TASK_UNLOCK' | 'TASK_REWARD' | 'POINTS_GAME';
  currency: 'INR' | 'POINTS';
  amount: number;
  description: string;
  reference: string;
  status: RequestStatus;
  createdAt: number;
}

export interface DepositRequest {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  amountInr: number;
  servicePurpose: string;
  utrReference: string;
  status: RequestStatus;
  createdAt: number;
  resolvedAt?: number;
}

export interface RedGreenRound {
  id: string;
  userId: string;
  userName: string;
  prediction: 'RED' | 'GREEN';
  result: 'RED' | 'GREEN';
  blockIndex: number;
  stake: number;
  won: boolean;
  multiplier: number;
  payout: number;
  netDelta: number;
  nonce: string;
  verificationHash: string;
  engine: string;
  timestamp: number;
}

export interface ElementalMatchRecord {
  id: string;
  userId: string;
  outcome: 'WIN' | 'LOSS' | 'DRAW';
  turns: number;
  playerHpLeft: number;
  rivalHpLeft: number;
  pointsAwarded: number;
  timestamp: number;
}

export interface GmailServiceRequest {
  id: string;
  userId: string;
  userName: string;
  serviceType: 'EMAIL_SETUP' | 'INBOX_ORGANIZATION' | 'SIGNATURE_TEMPLATE';
  contactEmail: string;
  notes: string;
  status: RequestStatus;
  createdAt: number;
  resolvedAt?: number;
}

export interface UserHistoryItem {
  id: string;
  category: 'AGENT' | 'REFERRAL' | 'TASK' | 'WALLET' | 'RED_GREEN' | 'ELEMENTAL' | 'GMAIL';
  title: string;
  detail: string;
  status: string;
  timestamp: number;
}

export interface AdminDashboardData {
  emergencyStop?: { enabled: boolean; maintenanceMode: boolean; reason: string; updatedAt: number | null };
  agentOffers: AgentOffer[];
  agentRequests: AgentRequest[];
  referrals: ReferralRecord[];
  botTasks: BotTask[];
  taskSubmissions: BotTaskSubmission[];
  depositRequests: DepositRequest[];
  withdrawalRequests: Array<{ id: string; userId: string; userName: string; amountInr: number; upiId: string; accountName: string; status: RequestStatus; createdAt: number; resolvedAt?: number }>;
  gmailRequests: GmailServiceRequest[];
  stats: {
    usersCount: number;
    pendingAgentRequests: number;
    pendingReferrals: number;
    pendingDeposits: number;
    pendingWithdrawals: number;
    pendingTasks: number;
    pendingGmail: number;
  };
}
