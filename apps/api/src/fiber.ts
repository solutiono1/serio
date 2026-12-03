export class FiberError extends Error {
  constructor(
    message: string,
    public readonly method: string,
    public readonly detail?: unknown,
  ) {
    super(message);
    this.name = "FiberError";
  }
}

export async function rpc<T>(
  url: string,
  method: string,
  params: unknown[] = [],
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    throw new FiberError(
      `${method}: node unreachable at ${url}`,
      method,
      error instanceof Error ? error.message : error,
    );
  }
  const data = (await response.json()) as {
    result?: T;
    error?: { code: number; message: string; data?: unknown };
  };
  if (data.error) {
    throw new FiberError(
      `${method}: ${data.error.message}`,
      method,
      data.error.data,
    );
  }
  if (data.result === undefined) {
    throw new FiberError(`${method}: empty result`, method);
  }
  return data.result;
}

export type InvoiceStatus =
  | "Open"
  | "Received"
  | "Paid"
  | "Cancelled"
  | "Expired";

export type InvoiceView = {
  invoice_address: string;
  invoice: { currency: string; amount: string };
  status: InvoiceStatus;
};

export type PaymentView = {
  payment_hash: string;
  status: "Created" | "Inflight" | "Success" | "Failed";
  fee: string;
  failed_error: string | null;
};

export const fiber = {
  nodeInfo: (rpcUrl: string) =>
    rpc<{ version: string; pubkey: string; peers_count: string }>(
      rpcUrl,
      "node_info",
    ),
  newInvoice: (
    rpcUrl: string,
    input: {
      amount: string;
      paymentHash: string;
      description: string;
      expirySeconds?: number;
      finalExpiryDeltaMs?: number;
      /** Present for UDT assets. Absent for the native asset. */
      udtTypeScript?: { code_hash: string; hash_type: string; args: string };
    },
  ) =>
    rpc<InvoiceView>(rpcUrl, "new_invoice", [
      {
        amount: input.amount,
        currency: "Fibt",
        payment_hash: input.paymentHash,
        hash_algorithm: "sha256",
        description: input.description,
        expiry: `0x${(input.expirySeconds ?? 86400).toString(16)}`,
        final_expiry_delta: `0x${(input.finalExpiryDeltaMs ?? 57_600_000).toString(16)}`,
        ...(input.udtTypeScript
          ? { udt_type_script: input.udtTypeScript }
          : {}),
      },
    ]),
  getInvoice: (rpcUrl: string, paymentHash: string) =>
    rpc<InvoiceView>(rpcUrl, "get_invoice", [{ payment_hash: paymentHash }]),
  settleInvoice: (rpcUrl: string, paymentHash: string, preimage: string) =>
    rpc<InvoiceView>(rpcUrl, "settle_invoice", [
      { payment_hash: paymentHash, payment_preimage: preimage },
    ]),
  cancelInvoice: (rpcUrl: string, paymentHash: string) =>
    rpc<InvoiceView>(rpcUrl, "cancel_invoice", [{ payment_hash: paymentHash }]),
  sendPayment: (
    rpcUrl: string,
    input: { invoice: string; maxFeeAmount: string },
  ) =>
    rpc<PaymentView>(rpcUrl, "send_payment", [
      { invoice: input.invoice, max_fee_amount: input.maxFeeAmount },
    ]),
  getPayment: (rpcUrl: string, paymentHash: string) =>
    rpc<PaymentView>(rpcUrl, "get_payment", [{ payment_hash: paymentHash }]),
  listChannels: (rpcUrl: string) =>
    rpc<{ channels: Array<Record<string, unknown>> }>(rpcUrl, "list_channels", [
      {},
    ]),
};
