/**
 * Typed client for the Serio API (internal/api.md).
 *
 * Every shape here was read off the running API, not inferred from the doc — amounts are
 * shannon strings (1 CKB = 100,000,000) with an `amountCkb` number alongside.
 */

/** Same-origin by default: the /api/[...path] route handler proxies to API_ORIGIN. */
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export type Role = "client" | "worker" | "lender";

export type User = {
  id: string;
  handle: string;
  role: Role;
  createdAt: string;
};

export type SessionScope = {
  id: string;
  scope: "passkey" | "dev" | string;
  credentialId: string | null;
  wallet: string | null;
};

export type PasskeySession = {
  token: string;
  user: User;
  session: SessionScope;
};

export type SessionRow = SessionScope & {
  createdAt: string;
  expiresAt: string;
  current: boolean;
};

export type EscrowState =
  | "funded"
  | "paying"
  | "locked"
  | "delivered"
  | "releasing"
  | "released"
  | "refunding"
  | "refunded"
  | "expired";

export type MilestoneState = "draft" | EscrowState;

export type Escrow = {
  id: string;
  state: EscrowState;
  amount: string;
  amountCkb: number;
  currency: string;
  paymentHash: string;
  invoice: string;
  paymentHashOnChain: string | null;
  createdAt: string;
  fundedAt: string | null;
  releasedAt: string | null;
  refundedAt: string | null;
  expiresAt: string;
  milestone?: { id: string; idx: number; title: string; state: MilestoneState };
  project?: { id: string; title: string; clientId: string; workerId: string | null };
};

export type Milestone = {
  id: string;
  projectId: string;
  idx: number;
  title: string;
  amount: string;
  state: MilestoneState;
  escrow?: Escrow | null;
};

export type Project = {
  id: string;
  clientId: string;
  workerId: string | null;
  title: string;
  currency: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  milestones: Milestone[];
};

export type Credential = {
  id: string;
  payload: Record<string, unknown>;
  total: string;
  count: number;
  currency: string;
  signature: string;
  publicKey: string;
  createdAt: string;
};

export type Verification = {
  valid: boolean;
  credentialId: string;
  issuer: string;
  subject: string;
  period: { from: string; to: string };
  total: string;
  count: number;
  currency: string;
  signature: string;
  publicKey: string;
  issuedAt: string;
  anchor: {
    digest: string;
    txHash: string;
    confirmed: boolean;
    status: string;
    explorer: string;
  } | null;
};

/** POST /v1/claims — only the creator sees the token. */
export type ClaimCreated = {
  token: string;
  expiresAt: string;
  escrowId: string;
  amount: string;
  amountCkb: number;
  projectTitle: string;
};

/** GET /v1/claims/:token — the public preview a claim link resolves to. */
export type ClaimStatus = {
  escrowId: string;
  state: EscrowState;
  amount: string;
  amountCkb: number;
  currency: string;
  projectTitle: string;
  expiresAt: string;
  redeemedAt: string | null;
};

export type FxQuote = {
  id: string;
  makerId: string;
  fromAsset: string;
  toAsset: string;
  fromAmount: string;
  toAmount: string;
  rate: string;
  expiresAt: string;
  createdAt: string;
};

export type FxSwap = {
  id: string;
  makerId: string;
  takerId: string;
  fromAsset: string;
  toAsset: string;
  fromAmount: string;
  toAmount: string;
  paymentHash: string;
  makerInvoice: string;
  takerInvoice: string;
  state: "open" | "settling" | "settled" | "cancelled" | string;
  createdAt: string;
  settledAt: string | null;
};

export type Corridor = {
  code: string;
  country: string;
  currency: string;
  rate: string;
  feeBps: number;
  minCkb: string;
  maxCkb: string;
  etaMinutes: number;
  methods: string[];
  partner: string;
};

export type PayoutQuote = {
  corridor: string;
  country: string;
  currency: string;
  amountCkb: string;
  feeCkb: string;
  netCkb: string;
  rate: string;
  localAmount: string;
  feeBps: number;
  etaMinutes: number;
  methods: string[];
  partner: string;
  indicative: boolean;
  expiresAt: string;
};

export type Payout = {
  id: string;
  corridor: string;
  amountCkb: string;
  localCurrency: string;
  localAmount: string;
  rate: string;
  feeBps: number;
  feeCkb: string;
  accountName: string;
  accountNumber: string;
  state: string;
  reference: string;
  createdAt: string;
};

export type Health = {
  ok: boolean;
  db: boolean;
  nodes: { client: { ok: boolean; version?: string }; worker: { ok: boolean; version?: string } };
  sandboxPay: boolean;
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the Serio API. Is it running?");
  }

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const data = (await response.json()) as { error?: string; message?: string };
      message = data.error ?? data.message ?? message;
    } catch {
      // response had no JSON body; keep the status line
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  health: () => request<Health>("/health"),

  createSession: (handle: string, role: Role) =>
    request<{ token: string; user: User }>("/v1/dev/session", {
      method: "POST",
      body: { handle, role },
    }),

  /** WebAuthn: server issues the challenge, the device signs it, the server verifies. */
  passkeyRegisterOptions: (handle: string, role: Role) =>
    request<{ options: Record<string, unknown>; handle: string; userId: string }>(
      "/v1/auth/register/options",
      { method: "POST", body: { handle, role } }
    ),

  passkeyRegisterVerify: (handle: string, response: unknown) =>
    request<PasskeySession>("/v1/auth/register/verify", {
      method: "POST",
      body: { handle, response },
    }),

  passkeyLoginOptions: (handle: string) =>
    request<{ options: Record<string, unknown>; handle: string }>("/v1/auth/login/options", {
      method: "POST",
      body: { handle },
    }),

  passkeyLoginVerify: (handle: string, response: unknown) =>
    request<PasskeySession>("/v1/auth/login/verify", {
      method: "POST",
      body: { handle, response },
    }),

  getSession: (token: string) => request<SessionScope>("/v1/auth/session", { token }),

  listSessions: (token: string) => request<SessionRow[]>("/v1/auth/sessions", { token }),

  revokeSession: (token: string, id: string) =>
    request<{ revoked: string }>(`/v1/auth/sessions/${id}`, { method: "DELETE", token }),

  bindWallet: (token: string, address: string) =>
    request<SessionScope>("/v1/auth/wallet", { method: "POST", body: { address }, token }),

  createFxQuote: (
    token: string,
    input: { makerHandle: string; fromAsset: string; toAsset: string; fromAmount: string }
  ) => request<FxQuote>("/v1/fx/quotes", { method: "POST", body: input, token }),

  createFxSwap: (token: string, quoteId: string) =>
    request<FxSwap>("/v1/fx/swaps", { method: "POST", body: { quoteId }, token }),

  getFxSwap: (token: string, id: string) => request<FxSwap>(`/v1/fx/swaps/${id}`, { token }),

  fundFxSwap: (token: string, id: string) =>
    request<{ swap: FxSwap; payment: { status: string; fee: string } }>(
      `/v1/fx/swaps/${id}/fund`,
      { method: "POST", token }
    ),

  settleFxSwap: (token: string, id: string) =>
    request<FxSwap>(`/v1/fx/swaps/${id}/settle`, { method: "POST", token }),

  listCorridors: () => request<Corridor[]>("/v1/corridors"),

  quotePayout: (input: { corridor: string; amountCkb: string }) =>
    request<PayoutQuote>("/v1/payouts/quote", { method: "POST", body: input }),

  createPayout: (
    token: string,
    input: {
      corridor: string;
      amountCkb: string;
      accountName: string;
      accountNumber: string;
      method?: string;
    }
  ) => request<{ payout: Payout; quote: PayoutQuote }>("/v1/payouts", {
    method: "POST",
    body: input,
    token,
  }),

  listPayouts: (token: string) => request<Payout[]>("/v1/payouts", { token }),

  listProjects: (token: string) => request<Project[]>("/v1/projects", { token }),

  getProject: (token: string, id: string) => request<Project>(`/v1/projects/${id}`, { token }),

  createProject: (
    token: string,
    input: {
      title: string;
      workerHandle?: string;
      currency?: "CKB" | "RUSD";
      milestones: { title: string; amount: string }[];
    }
  ) => request<Project>("/v1/projects", { method: "POST", body: input, token }),

  fundMilestone: (token: string, milestoneId: string) =>
    request<Escrow>(`/v1/milestones/${milestoneId}/fund`, { method: "POST", token }),

  payEscrow: (token: string, escrowId: string) =>
    request<{ escrow: Escrow }>(`/v1/escrows/${escrowId}/pay`, { method: "POST", token }),

  getEscrow: (token: string, escrowId: string) =>
    request<Escrow>(`/v1/escrows/${escrowId}`, { token }),

  deliverEscrow: (token: string, escrowId: string) =>
    request<Escrow>(`/v1/escrows/${escrowId}/deliver`, { method: "POST", token }),

  approveEscrow: (token: string, escrowId: string) =>
    request<Escrow>(`/v1/escrows/${escrowId}/approve`, { method: "POST", token }),

  rejectEscrow: (token: string, escrowId: string) =>
    request<Escrow>(`/v1/escrows/${escrowId}/reject`, { method: "POST", token }),

  issueCredential: (token: string, from: string, to: string) =>
    request<Credential>("/v1/income", { method: "POST", body: { from, to }, token }),

  listCredentials: (token: string) => request<Credential[]>("/v1/income", { token }),

  verifyCredential: (id: string) => request<Verification>(`/verify/${id}`),

  createClaim: (token: string, escrowId: string) =>
    request<ClaimCreated>("/v1/claims", { method: "POST", body: { escrowId }, token }),

  previewClaim: (claimToken: string) => request<ClaimStatus>(`/v1/claims/${claimToken}`),

  redeemClaim: (token: string, claimToken: string) =>
    request<{ project: Project; escrowId: string; amount: string; amountCkb: number }>(
      `/v1/claims/${claimToken}/redeem`,
      { method: "POST", token }
    ),

  /**
   * Live escrow state. Read with fetch rather than EventSource: the stream is behind
   * `Authorization` (apps/api requireUser) and EventSource cannot send headers — and putting the
   * token in the query string would leak it into logs. Returns an unsubscribe function.
   */
  subscribeEscrow(
    escrowId: string,
    token: string,
    onState: (escrow: Partial<Escrow>) => void
  ): () => void {
    const controller = new AbortController();

    void (async () => {
      try {
        const response = await fetch(`${BASE}/v1/escrows/${escrowId}/events`, {
          headers: { authorization: `Bearer ${token}`, accept: "text/event-stream" },
          signal: controller.signal,
        });
        if (!response.ok || !response.body) return;

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";
          for (const frame of frames) {
            const data = frame
              .split("\n")
              .find((line) => line.startsWith("data:"))
              ?.slice(5)
              .trim();
            if (!data) continue;
            try {
              onState(JSON.parse(data) as Partial<Escrow>);
            } catch {
              // a malformed frame is not worth tearing the stream down for
            }
          }
        }
      } catch {
        // aborted, or the stream dropped; the page still has its polled state
      }
    })();

    return () => controller.abort();
  },
};
