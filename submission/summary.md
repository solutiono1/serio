# Serio — Project Summary

Serio is non-custodial escrow, instant payouts, and a portable income credential for cross-border
contract work, built directly on Nervos CKB and the Fiber Network.

**The problem.** Freelancers and outsourcing agencies in Southeast Asia get paid through platforms
(Upwork, Fiverr, Deel-style payroll) that hold their money in a third party's custody until that
party decides to release it. The common complaint is not speed, it is control: accounts frozen "for
review," payouts delayed weeks, funds that are already earned sitting in someone else's hands while
the worker waits for permission to get paid.

**What Serio does.** A client funds a milestone through a Fiber hold invoice. The money is locked
on the network itself, not in Serio's custody, Serio only holds a sealed preimage and releases it on
the client's signed approval, or a timeout returns the funds automatically. There is no custom smart
contract: the escrow is the hold invoice mechanism Fiber already provides. When a milestone
releases, the worker can issue a signed income credential, a portable, verifiable record of what
they actually earned, so a lender or another platform can check it without a bank statement and
without seeing who paid them or for what.

**Why Fiber, specifically.** Hold invoices give Serio a trust-minimised escrow primitive for free:
conditional settlement, an HTLC-level timeout, and real off-chain speed. Measured on testnet across
three real Fiber nodes: 100/100 successful hold-invoice settlements, lock median 181 to 260ms, settle
median 126 to 128ms, end to end median 385ms, and automatic refund on cancel in about 284ms. Channel
open, the slow on-chain step, took 8 to 55 seconds. None of this is simulated; it is the actual
network.

**Auth.** Passkey-first, no seed phrase in the default flow, wallet optional for anyone who wants
one.

**Status today.** The escrow lifecycle (fund, lock, deliver, approve/release, reject/refund), an
atomic CKB/RUSD FX swap, corridor payouts for PH/VN/ID, worker-owned Fiber nodes, and the income
credential with optional on-chain anchoring are all live against the hosted interface and real
Fiber testnet nodes. The off-ramp partner integration is explicitly labelled mock; everything in the
money path is real.
