import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/app/components/LegalPage";
import Link from "@/app/i18n/Link";
import { TERMS_UPDATED } from "@/app/lib/legal";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Use | ROInt.network",
  description: "Rules for using ROInt.network: a public testnet beta, tROINT test rewards with no value, open data under CC BY 4.0, and fair use of the Open API.",
  path: "/terms",
});

const GITHUB = "https://github.com/roint-network";
const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "agreement",
    title: "These terms",
    body: (
      <>
        <p>These Terms of Use (&ldquo;Terms&rdquo;) are an agreement between you and the operator of ROInt (&ldquo;ROInt&rdquo;, &ldquo;we&rdquo;), which runs roint.network, app.roint.network, the Open API, and the network services nodes upload to (together, the &ldquo;Services&rdquo;).</p>
        <p>ROInt is independent, non-commercial research. It is not a company: it is run by its founder, an individual researcher based in Kathmandu, Nepal, named on the <Link href="/about">About</Link> page, with help from open-source contributors.</p>
        <p>By using the Services, for example by connecting a wallet, adding a node, creating an API key, or calling the API, you agree to these Terms and confirm you have read our <Link href="/privacy">Privacy Policy</Link>. If you use the Services for an organisation, you confirm you may accept these Terms for it. If you don&apos;t agree, please don&apos;t use the Services.</p>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "Who can use ROInt",
    body: <p>You must be at least 16, or the age of digital consent where you live if that is higher, to claim a node, create an API key, or earn rewards. You may not use the Services if the law where you live forbids it, or if you are subject to sanctions that prohibit it.</p>,
  },
  {
    id: "beta",
    title: "A public testnet beta",
    body: (
      <>
        <p>ROInt is an experimental research network in public beta. It runs on the Peaq Agung <b>testnet</b>, and its smart contracts have <b>not been audited</b>. In particular:</p>
        <ul>
          <li>Features, reward rules, and limits may change, pause, or stop, sometimes without notice.</li>
          <li>Testnet data, balances, and records may be reset, for example when we move to new contracts or a new network.</li>
          <li>We don&apos;t promise that the Services will be available, error-free, or kept running for any period.</li>
        </ul>
      </>
    ),
  },
  {
    id: "wallet",
    title: "Your wallet",
    body: (
      <ul>
        <li>Your wallet is yours. We never see or ask for your recovery phrase or private keys, and we never hold your funds.</li>
        <li>You are responsible for keeping your wallet safe and for every transaction and signature you approve. Blockchain transactions can&apos;t be reversed.</li>
        <li>Anyone who messages you asking for your recovery phrase, a private key, or money &ldquo;from ROInt&rdquo; is not us.</li>
      </ul>
    ),
  },
  {
    id: "nodes",
    title: "Your nodes and the data they send",
    body: (
      <>
        <p>When you add a node or contribute data (readings, smell labels, sample sessions), you agree that:</p>
        <ul>
          <li><b>It&apos;s real and honest.</b> Readings come from the actual sensor in the place you say, and labels are your honest judgement. Don&apos;t spoof, replay, simulate, or tamper with data, or pass simulated data off as real.</li>
          <li><b>You may run it there.</b> You own or may use the hardware, and you have permission to install it where it is.</li>
          <li><b>It becomes open data.</b> You allow us to publish your node&apos;s readings, labels, and sample sessions, with its public details and approximate location, as open data under the <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> licence, and to record their fingerprints on the blockchain. Published data can&apos;t be withdrawn (see our <Link href="/privacy#public">Privacy Policy</Link>).</li>
          <li><b>It contains no one&apos;s personal information.</b> Don&apos;t put personal details in node names or labels.</li>
          <li><b>The hardware is your responsibility.</b> MQ sensor heaters get hot and draw real current. Build and power your node safely, follow the parts&apos; datasheets, and never leave a node somewhere it could cause a fire or harm.</li>
        </ul>
      </>
    ),
  },
  {
    id: "rewards",
    title: "tROINT test rewards",
    body: (
      <>
        <p>tROINT is a <b>test token with no monetary value</b>. It is not for sale, not an investment, and not a promise of any future token, payment, or conversion.</p>
        <ul>
          <li>Rewards follow the rules published on the <Link href="/leaderboard">leaderboard</Link> page at the time, such as the amount per valid upload and the daily cap per node.</li>
          <li>We may change those rules, correct errors, reset balances, or withhold or remove rewards earned with invalid, suspicious, or simulated data.</li>
          <li>Claiming rewards is a blockchain transaction that you send and pay the network fee for.</li>
        </ul>
      </>
    ),
  },
  {
    id: "api",
    title: "The Open API and datasets",
    body: (
      <>
        <p>The Open API and the daily datasets are free to use, including commercially, under these rules:</p>
        <ul>
          <li><b>Fair use.</b> Stay within the published rate limits, and don&apos;t try to get around them, for example with many keys or addresses. Don&apos;t use the API in a way that harms the Services or other users.</li>
          <li><b>Keys.</b> API keys are for you; keep them secret. We may revoke a key that is leaked or misused.</li>
          <li><b>Credit.</b> The data is licensed under CC BY 4.0: credit &ldquo;ROInt.network contributors&rdquo; and link to roint.network when you use it.</li>
          <li><b>No guarantee.</b> Data and AI outputs come from low-cost sensors and experimental models. They may be wrong, incomplete, or delayed.</li>
        </ul>
      </>
    ),
  },
  {
    id: "safety",
    title: "Not for safety, health, or legal decisions",
    body: <p>ROInt readings are raw, uncalibrated, qualitative signals, not gas concentrations, air-quality indexes, or measurements from certified instruments. AI outputs are experimental. Never rely on ROInt to detect gas leaks, fire, smoke, or other dangers, to make medical or health decisions, or to meet legal or regulatory requirements. Use certified equipment for those.</p>,
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>Don&apos;t use the Services to:</p>
        <ul>
          <li>break the law, or infringe anyone&apos;s rights;</li>
          <li>attack, overload, or disrupt the Services, or access parts of them you aren&apos;t meant to;</li>
          <li>upload malware or harmful code;</li>
          <li>impersonate ROInt or other people, or harass anyone;</li>
          <li>collect other people&apos;s personal data from the Services.</li>
        </ul>
        <p>Studying and testing the open-source code is welcome. If you find a security problem, report it privately under our <a href={`${GITHUB}/.github/blob/main/SECURITY.md`} target="_blank" rel="noopener noreferrer">security policy</a> rather than exploiting it.</p>
      </>
    ),
  },
  {
    id: "open-source",
    title: "Open-source software, licences, and the ROInt name",
    body: (
      <>
        <ul>
          <li><b>Code</b> in the <a href={GITHUB} target="_blank" rel="noopener noreferrer">ROInt repositories</a> is licensed under Apache-2.0 unless a repository says otherwise. Those licences, not these Terms, govern your use of the code.</li>
          <li><b>Documentation and open datasets</b> are licensed under CC BY 4.0.</li>
          <li><b>The ROInt name and logo</b> identify this project. You may use them to refer to ROInt, following the <Link href="/brand">brand kit</Link>, but not in a way that suggests we endorse you, or for a different network or token.</li>
        </ul>
        <p>These Terms cover the Services we run. If you run your own copy of the software, you run it on your own terms.</p>
      </>
    ),
  },
  {
    id: "donations",
    title: "Donations",
    body: <p>We don&apos;t accept donations online at the moment, and there is no official donation address. Anyone asking you to send money or crypto to ROInt isn&apos;t us. To sponsor sensor kits or partner with us, write to us as described on the <Link href="/support">support page</Link>. Support from sponsors and partners never buys tokens, rewards, voting rights, or any share of the project.</p>,
  },
  {
    id: "third-parties",
    title: "Other services",
    body: <p>ROInt works with services we don&apos;t control, such as wallets, the Peaq blockchain, block explorers, and IPFS. Your use of them is governed by their own terms, and we aren&apos;t responsible for them.</p>,
  },
  {
    id: "suspension",
    title: "Suspension and ending",
    body: (
      <>
        <p>We may suspend or remove a node, exclude a wallet from rewards, or revoke an API key if it breaks these Terms, sends invalid or spoofed data, or puts the network or its users at risk. Where reasonable, we will tell you why.</p>
        <p>You can stop using the Services at any time. What these Terms say about open data, safety, licences, no warranty, and the limits of our responsibility still applies after you stop.</p>
      </>
    ),
  },
  {
    id: "disclaimer",
    title: "No warranty",
    body: <p>To the extent the law allows, the Services, data, and models are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind, including that they are accurate, reliable, fit for a particular purpose, or uninterrupted.</p>,
  },
  {
    id: "liability",
    title: "Limits of our responsibility",
    body: (
      <>
        <p>To the extent the law allows, we are not liable for indirect or consequential losses, for lost data, profits, or tokens, for losses caused by blockchain networks, wallets, or other third-party services, or for damage caused by hardware you build or run.</p>
        <p>Nothing in these Terms limits liability that can&apos;t be limited by law, or takes away rights you have as a consumer where you live.</p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and disputes",
    body: (
      <>
        <p>These Terms are governed by the laws of Nepal. If something goes wrong, please write to {mail} first: we will try to resolve it with you informally within 30 days.</p>
        <p>If that doesn&apos;t work, the courts of Kathmandu, Nepal have jurisdiction. If you use the Services as a consumer, you also keep the protection of the mandatory laws of the country where you live, and you may bring a claim in its courts where that law allows.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: <p>We may update these Terms as the project grows. We will change the date at the top and, for changes that matter, announce them on the site before they take effect. If you keep using the Services after a change takes effect, the new Terms apply.</p>,
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions about these Terms: {mail}.</p>,
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Use"
      updated={TERMS_UPDATED}
      intro="The rules for using ROInt.network: an open research network, running as a public testnet beta."
      summary={[
        "ROInt is independent, non-commercial research run by one researcher in Nepal, not a company.",
        "ROInt is an experimental testnet beta. The contracts are unaudited, and things may change or be reset.",
        "tROINT is a test token with no monetary value. It's not for sale and not an investment.",
        "Data your node sends is published as open data under CC BY 4.0, and its fingerprints go on the blockchain.",
        "Send honest data from real sensors. Spoofed or simulated data loses its rewards.",
        "Readings are not safety measurements. Never use ROInt to detect gas leaks or make health decisions.",
        "The Open API is free within fair-use limits. The code is open source under Apache-2.0.",
      ]}
      sections={SECTIONS}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
