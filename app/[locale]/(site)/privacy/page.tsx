import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/app/components/LegalPage";
import Link from "@/app/i18n/Link";
import { PRIVACY_UPDATED } from "@/app/lib/legal";
import { CONTACT_EMAIL } from "@/app/lib/site-metadata";
import { pageMetadata } from "@/app/lib/site-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy | ROInt.network",
  description: "What ROInt.network collects, what is public by design, what is recorded on the Peaq blockchain, how long data is kept, and your rights.",
  path: "/privacy",
});

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <p>ROInt.network (&ldquo;ROInt&rdquo;, &ldquo;we&rdquo;) is an open research network for machine olfaction. It is independent, non-commercial research, not a company: it is run by its founder, an individual researcher based in Kathmandu, Nepal, named on the <Link href="/about">About</Link> page. That researcher is responsible for the personal data described here (the &ldquo;controller&rdquo; in data-protection law).</p>
        <p>Contact for anything about privacy: {mail}.</p>
      </>
    ),
  },
  {
    id: "scope",
    title: "What this policy covers",
    body: (
      <>
        <p>This policy covers the services we run: the website at roint.network, the contributor app at app.roint.network, the Open API at roint.network/v1, and the network services that ROInt Nodes upload to.</p>
        <p>It does not cover services run by others that you may use alongside ROInt, such as your wallet (for example MetaMask), the Peaq blockchain, block explorers, IPFS gateways, or GitHub. They have their own policies. It also does not cover copies of the open-source software that you or anyone else runs.</p>
      </>
    ),
  },
  {
    id: "collect",
    title: "What we collect, and why",
    body: (
      <>
        <p>ROInt has no accounts and no passwords. Your wallet address is your identity on the network. Giving us your email is always optional: only for a reply, or for the monthly report if you sign up.</p>
        <div className="legal-table">
          <table>
            <thead><tr><th>Data</th><th>When</th><th>Why</th><th>Who can see it</th></tr></thead>
            <tbody>
              <tr><td>Wallet address</td><td>When you connect a wallet, claim a node, sign in to create an API key, or earn rewards</td><td>To record who owns a node, credit and publish rewards, and link API keys to their owner</td><td>Public: explorer, leaderboard, profile pages, and the Peaq blockchain</td></tr>
              <tr><td>Node details: node ID, the chip&apos;s public key, name, avatar, sensors, firmware version, Wi-Fi signal strength, restart history</td><td>When you add a node and every time it uploads</td><td>To run the node, check that its data is genuine, and show its health to you</td><td>Public</td></tr>
              <tr><td>Node location: city, country, and coordinates rounded to about 1 km</td><td>When you add a node. If you don&apos;t choose a place, we estimate the city from your IP address (rounded to about 11 km)</td><td>To place the node on the map and study smell across places</td><td>Public</td></tr>
              <tr><td>Sensor readings and uploads</td><td>Every upload, about every 10 seconds per node</td><td>The purpose of the network: an open, verifiable smell dataset</td><td>Public, and published as open data (see section 4)</td></tr>
              <tr><td>Smell labels and sample sessions you record</td><td>When you name a smell event or record a sample</td><td>To train and evaluate open models</td><td>Public, linked to the node</td></tr>
              <tr><td>Verification photos (two camera photos) and your wallet&apos;s signature over them</td><td>Only if you ask for your node to be verified</td><td>So a reviewer can confirm the hardware is real</td><td>Private: only the reviewers. The result (the verified tick) is public</td></tr>
              <tr><td>API keys</td><td>When you create a key</td><td>To give you a higher rate limit and let you revoke keys</td><td>Private. We store only a hash of each key, never the key itself, plus its usage counts</td></tr>
              <tr><td>IP address</td><td>When you visit or call the API</td><td>Security, debugging, and fair rate limits</td><td>Private (see section 8 for how long)</td></tr>
              <tr><td>Messages you send us: the text, the topic, and, if you give them, your name and email</td><td>When you use the feedback button or the contact form, or email {CONTACT_EMAIL}. We also note the page you sent it from and your language</td><td>To answer you and improve ROInt</td><td>Private: only the team</td></tr>
              <tr><td>Newsletter email address and language</td><td>Only if you sign up for the monthly network report</td><td>To send you the report, in your language when we can</td><td>Private. Every issue has a one-click unsubscribe link</td></tr>
            </tbody>
          </table>
        </div>
        <p>Your node&apos;s Wi-Fi name and password go from your browser to the board over USB and are stored only on the board. They are never sent to us.</p>
        <p>Please don&apos;t put personal information, such as your full name, home address, or phone number, in a node&apos;s name or in smell labels: they are public.</p>
      </>
    ),
  },
  {
    id: "public",
    title: "Public by design, and permanent on-chain",
    body: (
      <>
        <p>ROInt is built so anyone can check its data. That means some information is public, and some is recorded in places that no one, including us, can change or delete:</p>
        <ul>
          <li><b>The Peaq blockchain</b> records each claimed node (its ID, its chip&apos;s public key, and the owner&apos;s wallet address), a fingerprint (Merkle root) of each day&apos;s rewards, every reward claim with its wallet and amount, and fingerprints (hashes) of uploads, daily datasets, and AI models. Blockchain records are permanent.</li>
          <li><b>Daily open datasets</b> (timestamp, node ID, sensor, raw reading, quality flag, and upload hash; no wallet addresses) are published under CC BY 4.0 and stored on IPFS. Anyone may copy them, and copies can&apos;t be recalled.</li>
          <li><b>Donations</b> are blockchain transactions to a public address, so the sending address and amount are public. We don&apos;t link them to a person unless you tell us who you are.</li>
        </ul>
        <p>Please think about this before you claim a node or send a transaction. If you want less linked to you, use a wallet address you keep only for ROInt.</p>
      </>
    ),
  },
  {
    id: "not",
    title: "What we don't do",
    body: (
      <ul>
        <li>No advertising and no advertising trackers.</li>
        <li>No third-party analytics. We count page views ourselves, as daily totals per page, referring site, and campaign, with no cookies, no IP address, and nothing that identifies or follows you. If your browser sends Do Not Track or Global Privacy Control, it isn&apos;t counted at all. Google Analytics is optional: it runs only if you accept it in the banner, and never for advertising.</li>
        <li>We don&apos;t sell or rent personal data.</li>
        <li>We never ask for your recovery phrase or private keys, and never hold your funds.</li>
      </ul>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and storage in your browser",
    body: (
      <>
        <p>Everything below is what the site needs to work or to remember your choices, except Google Analytics. That one is optional: when we use it, a banner asks first, and it loads only if you accept. You can change your answer any time with &ldquo;Cookie settings&rdquo; at the bottom of every page; declining also removes its cookies.</p>
        <div className="legal-table">
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>What it does</th><th>How long</th></tr></thead>
            <tbody>
              <tr><td><code>roint_session</code></td><td>Cookie (HttpOnly)</td><td>Keeps you signed in after you sign a message to manage API keys</td><td>24 hours</td></tr>
              <tr><td><code>roint_wallet_signed_out</code></td><td>Cookie</td><td>Remembers that you disconnected your wallet, on both roint.network and app.roint.network</td><td>1 year, or until you connect again</td></tr>
              <tr><td><code>roint-locale</code></td><td>Cookie</td><td>Remembers the language you picked</td><td>1 year</td></tr>
              <tr><td><code>roint:theme</code>, <code>roint:docs-lang</code></td><td>Local storage</td><td>Light or dark theme, and your preferred code language in the docs</td><td>Until you clear it</td></tr>
              <tr><td><code>roint:consent</code></td><td>Local storage</td><td>Your answer to the analytics banner</td><td>Until you clear it or change it</td></tr>
              <tr><td><code>_ga</code>, <code>_ga_…</code></td><td>Cookies (Google Analytics)</td><td>Only if you accept analytics: tell visits apart so Google Analytics can count returning visitors. No advertising use</td><td>Up to 2 years, or until you decline</td></tr>
              <tr><td><code>roint.campaign</code></td><td>Session storage</td><td>Only if you arrived from a link with a campaign tag (utm_…): which campaign, so the daily totals can credit it. Not sent anywhere else</td><td>Until you close the tab</td></tr>
              <tr><td><code>roint:api-key</code></td><td>Local storage</td><td>Only if you paste an API key into the docs&apos; &ldquo;Try it&rdquo; panel; it stays in your browser</td><td>Until you clear it</td></tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: "others",
    title: "Services that process data for us",
    body: (
      <>
        <p>We use a small number of providers. Each receives only what it needs:</p>
        <ul>
          <li><b>Google Cloud</b> hosts our servers and database.</li>
          <li><b>Google Analytics</b> (Google), only if you accept it: the pages you view, the site you came from, your device and browser type, and an approximate location. Google Analytics doesn&apos;t store IP addresses, and we turn off its advertising features and Google signals.</li>
          <li><b>GeoJS</b> receives the IP address of a request that adds a node without a chosen location, and returns an approximate city. We keep the city, not the IP address.</li>
          <li><b>Pinata (IPFS)</b> stores the daily open datasets, which are public data.</li>
          <li><b>Peaq network RPC providers</b> receive the transactions our servers send to the blockchain. When you use your wallet with ROInt, your wallet talks to the Peaq network directly.</li>
          <li><b>Our email provider</b> handles messages sent to {CONTACT_EMAIL}, our replies, and the monthly report.</li>
          <li><b>Discord and X</b>, only if you follow our links there: their own terms and privacy policies apply. Our pages don&apos;t load their scripts.</li>
          <li><b>GitHub</b> hosts our code. If you open an issue or a pull request, GitHub&apos;s terms and privacy policy apply.</li>
        </ul>
        <p>Our servers and these providers may process data outside your country. Blockchain and IPFS data is copied to computers around the world by design.</p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    body: (
      <div className="legal-table">
        <table>
          <thead><tr><th>Data</th><th>Kept</th></tr></thead>
          <tbody>
            <tr><td>Server access logs (include IP addresses)</td><td>14 days</td></tr>
            <tr><td>Rate-limit counters for requests without a key (keyed by IP address)</td><td>Up to 2 days</td></tr>
            <tr><td>Daily page-view totals (no personal data)</td><td>Kept as statistics</td></tr>
            <tr><td>Contacts for partnerships, research, and press (name, organisation, email, our notes)</td><td>While we are in touch, then up to 2 years, or until you ask us to delete them</td></tr>
            <tr><td>API key usage counts</td><td>35 days</td></tr>
            <tr><td>Sign-in sessions</td><td>24 hours</td></tr>
            <tr><td>The activity feed</td><td>7 days</td></tr>
            <tr><td>Verification photos</td><td>Until the review is done and as a record of it, while the node exists. Ask us and we will delete them; the node then loses its verified tick.</td></tr>
            <tr><td>Nodes, readings, labels, and rewards</td><td>As long as the network runs, because they make up the open dataset</td></tr>
            <tr><td>Emails, feedback, and contact-form messages</td><td>As long as needed to answer and keep a record of the conversation, at most 2 years, or until you ask us to delete them</td></tr>
            <tr><td>Newsletter sign-ups</td><td>Until you unsubscribe. After that we keep only the address marked as unsubscribed, so we never email you again, and delete it on request</td></tr>
            <tr><td>Blockchain and IPFS records</td><td>Permanent; they can&apos;t be deleted</td></tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "legal-bases",
    title: "Our legal bases",
    body: (
      <>
        <p>Where data-protection laws such as the GDPR apply, we rely on:</p>
        <ul>
          <li><b>Providing the service you ask for</b>: registering your node, crediting and publishing rewards, API keys.</li>
          <li><b>Legitimate interests</b>: keeping the network secure and honest (logs, rate limits, detecting spoofed data), and publishing open scientific data, which is the network&apos;s purpose. You can object; see section 10.</li>
          <li><b>Consent</b>: verification photos, a precise location you choose for your node, and the monthly report. You can withdraw consent at any time; this doesn&apos;t affect what was done before.</li>
        </ul>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Depending on where you live, you can ask us to access, correct, or delete your personal data, to restrict or object to how we use it, or to give you a copy in a portable format. You can also complain to your data-protection authority.</p>
        <p>To make a request, email {mail}. Because we have no accounts, we may ask you to sign a short message with your wallet to prove the data is yours. We answer within one month.</p>
        <p>What we can do: change or remove the off-chain records we control, such as a node&apos;s name, avatar, and location, verification photos, labels, and API keys. What no one can do: change records already written to the Peaq blockchain, or recall open datasets that have been published and copied (see section 4).</p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: <p>ROInt is not meant for children. You must be at least 16, or the age of digital consent where you live if that is higher, to claim a node, create an API key, or earn rewards. If you believe a child has given us personal data, contact us and we will delete what we can.</p>,
  },
  {
    id: "security",
    title: "Security",
    body: (
      <>
        <p>Every node signs its uploads with a key created on its own chip, all traffic uses HTTPS, API keys are stored only as hashes, and verification photos are kept private. No system is perfectly secure; if you find a vulnerability, please report it privately as described in our <a href="https://github.com/roint-network/.github/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">security policy</a>.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>If we change this policy, we will update the date at the top. If a change matters to how your data is used, we will also announce it on the site before it takes effect. We keep earlier versions and will share them on request.</p>,
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions or requests about privacy: {mail}. For everything else, see the <Link href="/contact">contact page</Link>.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated={PRIVACY_UPDATED}
      intro="What we collect, what is public by design, what the blockchain keeps for good, and the choices you have."
      summary={[
        "No accounts, no passwords, and no ads. We count page views ourselves, without cookies; Google Analytics runs only if you accept it.",
        "Your wallet address is your identity on ROInt. It and your node's data (readings, location to about 1 km, labels) are public by design.",
        "Node ownership, rewards, and data fingerprints are recorded on the Peaq blockchain, where no one can delete them.",
        "Verification photos stay private. Server logs with IP addresses are kept for 14 days.",
        `You can ask us to see, correct, or delete what we hold: ${CONTACT_EMAIL}.`,
      ]}
      sections={SECTIONS}
      other={{ href: "/terms", label: "Terms of Use" }}
    />
  );
}
