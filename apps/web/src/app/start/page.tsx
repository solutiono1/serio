import Link from "next/link";
import { PasskeyIcon, WalletIcon } from "@/components/icons";

export default function Start() {
  return (
    <main className="shell page">
      <Link href="/" className="back">
        ← serio
      </Link>
      <h1>How do you want to start?</h1>
      <p className="lede">Both take under a minute. No seed phrase.</p>

      <div className="doors">
        <Link href="/start/passkey" className="door">
          <PasskeyIcon size={28} />
          <span className="step-n">01</span>
          <h2>Create a Serio identity</h2>
          <p>A passkey protects your key. Nothing to write down.</p>
          <span className="raised small">
            <span className="raised-face">Continue</span>
          </span>
        </Link>

        <Link href="/start/connect" className="door">
          <WalletIcon size={28} />
          <span className="step-n">02</span>
          <h2>Connect a wallet</h2>
          <p>Use JoyID or any CKB wallet you already have.</p>
          <span className="raised secondary small">
            <span className="raised-face">Connect</span>
          </span>
        </Link>
      </div>
    </main>
  );
}
