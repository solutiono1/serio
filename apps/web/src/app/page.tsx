import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Stack from "@/components/Stack";
import Statement from "@/components/Statement";
import Workflow from "@/components/Workflow";
import Proof from "@/components/Proof";
import Ledger from "@/components/Ledger";
import Compare from "@/components/Compare";
import CredentialTeaser from "@/components/CredentialTeaser";
import Faq from "@/components/Faq";
import Closing from "@/components/Closing";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main className="page-main">
        <Hero />
        <Stack />

        <div className="band shell" aria-label="Stack">
          <span>Nervos CKB · Fiber</span>
          <span>Non-custodial</span>
          <span>126ms median settle</span>
          <span>Trust-minimised, not trustless</span>
        </div>

        <Statement />
        <Workflow />
        <Proof />
        <Ledger />
        <Compare />
        <CredentialTeaser />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
