import { CredentialIcon } from "@/components/icons";

export default function CredentialTeaser() {
  return (
    <section className="section credential-teaser" aria-label="Income credential">
      <div className="shell credential-teaser-inner">
        <span className="rise">
          <CredentialIcon size={88} />
        </span>
        <div>
          <h2 className="rise">Every payout builds a record you own.</h2>
          <p className="rise">Totals a lender can verify. Never who paid, never for what.</p>
        </div>
      </div>
    </section>
  );
}
