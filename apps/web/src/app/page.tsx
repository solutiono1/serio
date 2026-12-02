import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Statement from "@/components/Statement";
import Workflow from "@/components/Workflow";
import Ledger from "@/components/Ledger";
import Compare from "@/components/Compare";
import Closing from "@/components/Closing";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main className="page-main">
        <Hero />

        <div className="band shell" aria-label="Stack">
          <span>Fiber Network</span>
          <span>CKB Testnet</span>
          <span>Hold invoice</span>
          <span>Self-custody</span>
        </div>

        <Statement />
        <Workflow />
        <Ledger />
        <Compare />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
