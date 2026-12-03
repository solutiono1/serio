import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Stack from "@/components/Stack";
import Statement from "@/components/Statement";
import ScreenMockup from "@/components/ScreenMockup";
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
        <section className="header-card">
          <Hero />
          <Stack />
        </section>

        <Statement />
        <ScreenMockup />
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
