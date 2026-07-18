import { Fragment, type ReactNode } from "react"
import { cn } from "@/lib/utils"

export type LegalSlug = "terms" | "privacy" | "imprint"
export type LegalSize = "sm" | "lg"

export const LEGAL_CONTENT: Record<LegalSlug, { title: string; body: string }> = {
  terms: {
    title: "Terms & Conditions",
    body: `Last updated: June 2026

§1 Acceptance of Terms
By accessing or using Acme Studio's services, you agree to be bound by these Terms & Conditions. If you do not agree to these terms, you may not use our services.

These terms constitute a legally binding agreement between you and Acme Studio. Your use of the services signifies your acceptance of these terms and our Privacy Policy.

We reserve the right to modify these terms at any time. Continued use of the services after changes constitutes acceptance of the modified terms.

§2 Definitions
**Acme Studio / We / Us / Our:** Acme Studio (John Doe, 123 Example Street, 12345 Sample City, Germany), including our affiliates, officers, directors, employees, and agents.
**Services:** The Acme Studio platform, including our website, client dashboard, and all related product-video creation, editing, and delivery services.
**User / You / Client:** Any individual or entity that accesses or uses our Services.
**Customer Content:** Any data, text, images, footage, logos, or other materials you upload, submit, or share with us for use in a project.
**Deliverable:** The finished product video and any associated materials we deliver to you.
**Account:** Your registered user account that provides access to our Services.
**Order:** A single request for a video, as configured and submitted through your dashboard.

§3 Eligibility
You must be at least 18 years old to use our Services. By using our Services, you represent and warrant that:
• You are at least 18 years of age
• You have the legal capacity to enter into binding contracts
• You are not prohibited from using the Services under applicable law
• All information you provide is accurate and current

If you are using the Services on behalf of an organization, you represent that you have authority to bind that organization to these terms.

§4 Account Registration
To place an order, you must create an account. You agree to provide accurate, current, and complete information during registration, to maintain the confidentiality of your account credentials, to take responsibility for all activity under your account, and to notify us immediately of any unauthorized use.

We reserve the right to suspend or terminate accounts that violate these terms or provide false information.

§5 Description of Services
Acme Studio creates product videos from the assets and briefs you provide. Depending on your order, this may include editing, motion graphics, sound, voiceover, colour grading, and formatting for different platforms.

**Delivery:** We aim to deliver finished videos by the next business day after a completed order, but delivery times are estimates and not guaranteed. Timelines may be affected by order volume, the quality and completeness of the assets you provide, and the scope of your request.

**Service Availability:** We strive for high availability but do not guarantee uninterrupted access. The Services may be temporarily unavailable for maintenance or updates. We reserve the right to modify, suspend, or discontinue any part of the Services at any time with reasonable notice.

§6 Acceptable Use
You agree not to use our Services for any unlawful or prohibited purpose, including:
• Violating any applicable laws or regulations
• Infringing on intellectual property, privacy, or publicity rights
• Requesting content that is defamatory, obscene, hateful, misleading, or otherwise objectionable
• Transmitting malware, viruses, or harmful code
• Attempting to gain unauthorized access to our systems
• Impersonating others or providing false information
• Reselling or redistributing the Services without authorization

Violation of this policy may result in immediate account suspension or termination, without refund where permitted by law.

§7 Customer Content and Rights
You retain ownership of the Customer Content you provide. By submitting Customer Content, you grant us a limited, non-exclusive license to use, reproduce, modify, and process it solely to create and deliver your Deliverable.

You represent and warrant that you own or have all necessary rights, licenses, consents, and permissions to the Customer Content, including any trademarks, products, people, music, or third-party material it contains, and that our use of it as described will not infringe the rights of any third party.

You are solely responsible for your Customer Content. We may refuse or remove any content that violates these terms or applicable law.

§8 Ownership of Deliverables
Upon full payment for an Order, you receive ownership of, or a worldwide, perpetual license to use, the final Deliverable for your commercial and marketing purposes, including websites, ads, and social media.

Project files, unused footage, source assets, templates, and proprietary editing styles or workflows remain the property of Acme Studio unless otherwise agreed in writing. We may showcase non-confidential Deliverables in our portfolio and marketing unless you request otherwise in writing.

§9 Intellectual Property
All intellectual property rights in the Services themselves — including our website, software, designs, text, graphics, and logos — belong to Acme Studio or our licensors and are protected by applicable law. We grant you a limited, non-exclusive, non-transferable license to access and use the Services for your own business purposes. You may not copy, modify, distribute, sell, or lease any part of the Services without written permission. Any feedback you provide may be used by us without obligation or compensation.

§10 Payment and Billing
**Merchant of Record:** Payments, invoicing, and tax calculation are processed by our authorized Merchant of Record, Digistore24 GmbH. By completing a purchase, you enter into a transaction with Digistore24 as reseller of Acme Studio services, and your invoice will be issued by Digistore24.
**Pricing:** The price of each Order is shown before you confirm your purchase. Prices are subject to change, but changes do not affect Orders already placed.
**Payment Terms:** Orders are paid in advance. All fees are non-refundable except as required by law or as explicitly stated in these terms. You must provide current, complete, and accurate payment information.
**Failed Payments:** If payment fails or is reversed, we may suspend your account and withhold or revoke access to any affected Deliverables until the matter is resolved.
**Taxes:** Fees do not include applicable sales, use, value-added, or similar taxes. Where applicable, these are calculated at checkout and invoiced by our Merchant of Record.
**Refunds:** We generally do not provide refunds once work on an Order has begun. We may provide refunds at our discretion, for example in the case of duplicate charges, billing errors, or where required by applicable consumer protection law.

§11 Revisions and Delivery
Each Order includes the number of revision rounds stated at the time of purchase. Revision requests must be reasonable and within the original scope of the Order. Requests that materially change the brief, or that exceed the included revisions, may require a new Order or an additional fee.

You are responsible for reviewing Deliverables promptly and providing clear, consolidated feedback. We are not responsible for delays caused by late, unclear, or incomplete feedback or assets.

§12 Termination and Cancellation
You may stop using the Services and request deletion of your account at any time. We may suspend or terminate your account if you violate these terms or for other legitimate reasons with reasonable notice.

You may cancel an Order before work has begun. Once work has begun, cancellation does not entitle you to a refund except as required by law. On termination, your right to access the Services ceases, you remain liable for any amounts owed, and provisions intended to survive termination will remain in effect.

§13 Warranties and Disclaimers
THE SERVICES AND DELIVERABLES ARE PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. To the maximum extent permitted by law, we disclaim all warranties, express or implied, including merchantability, fitness for a particular purpose, and non-infringement.

We do not guarantee any particular business, sales, engagement, or marketing outcome from the use of any Deliverable. Any performance figures, statistics, or examples shown on our website are illustrative and not a promise of results. You use the Deliverables at your own risk.

§14 Limitation of Liability
TO THE MAXIMUM EXTENT PERMITTED BY LAW, ACME STUDIO SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF PROFITS, REVENUE, DATA, GOODWILL, OR BUSINESS OPPORTUNITY.

Our total aggregate liability for any claim arising from these terms or the Services, whether in contract, tort, or otherwise, shall not exceed the greater of the amount you paid us for the Order giving rise to the claim or one hundred euros (€100).

These limitations do not apply to liability that cannot be excluded or limited by law, including death or personal injury caused by our negligence, fraud, or wilful misconduct. If you are a consumer, nothing in these terms affects your mandatory statutory rights.

§15 Indemnification
You agree to indemnify, defend, and hold harmless Acme Studio and its affiliates, officers, directors, employees, and agents from any claims, damages, liabilities, costs, and expenses (including reasonable legal fees) arising from or relating to your use or misuse of the Services, your Customer Content, your breach of these terms, or your violation of any law or third-party rights. This obligation survives termination of these terms.

§16 Dispute Resolution
**Informal Resolution:** Before filing any formal claim, you agree to first contact us at mail@example.com to attempt to resolve the dispute informally. We will try to resolve the matter within 60 days.
**Governing Law and Jurisdiction:** These terms are governed by the laws of the Federal Republic of Germany, excluding its conflict-of-law rules and the UN Convention on Contracts for the International Sale of Goods (CISG). To the extent permitted by law, the exclusive place of jurisdiction for all disputes is Sample City, Germany. Mandatory consumer protections in your country of residence remain unaffected.

§17 Data Security and Privacy
We take the security of your data seriously and implement reasonable technical and organizational measures to protect it, including encryption in transit and access controls. You are responsible for keeping your account credentials secure.

We process personal data in accordance with our Privacy Policy. Your data and assets may be stored and processed within the EU and, where appropriate safeguards are in place, with trusted third-party service providers who act on our behalf.

§18 Modifications to Services and Terms
We may modify, update, or discontinue the Services and these terms at any time. When we make material changes to these terms, we will update the "Last updated" date and, where appropriate, notify you by email or via the Services. Changes take effect upon posting (or as otherwise stated). Your continued use of the Services after changes take effect constitutes acceptance.

§19 General Provisions
**Entire Agreement:** These terms, together with our Privacy Policy and any order-specific terms, constitute the entire agreement between you and Acme Studio regarding the Services.
**Severability:** If any provision is found invalid or unenforceable, the remaining provisions remain in full force and effect.
**No Waiver:** Our failure to enforce any right or provision does not constitute a waiver of it.
**Assignment:** You may not assign these terms without our prior written consent. We may assign them to an affiliate, successor, or acquirer.
**Force Majeure:** We are not liable for delays or failures in performance due to circumstances beyond our reasonable control.
**Contact:** For questions about these terms, contact us at mail@example.com, or by mail at Acme Studio, John Doe, 123 Example Street, 12345 Sample City, Germany.`,
  },
  privacy: {
    title: "Privacy Policy",
    body: `Last updated: June 2026

§1 Definitions
**Personal Data:** Any information relating to an identified or identifiable natural person.
**Controller:** The entity that determines the purposes and means of processing personal data. Acme Studio (John Doe) is the controller of your personal data.
**Processor:** An entity that processes personal data on behalf of the controller.
**Services:** Our website, client dashboard, and related product-video services collectively.
**GDPR:** General Data Protection Regulation (EU) 2016/679.
**User / You:** The individual accessing or using our Services.

§2 Controller Contact
The data controller responsible for your personal data is:

**Acme Studio**
John Doe
123 Example Street
12345 Sample City
Germany

**Email:** mail@example.com

For any questions regarding data protection, privacy concerns, or to exercise your rights, please contact us using the information above.

§3 Data We Collect
We collect and process the following categories of personal data:
**Account Information:** Name, email address, company name, password (encrypted), and account preferences.
**Order & Asset Content:** The product photos, footage, logos, briefs, notes, and reference links you upload or submit for a video.
**Usage Data:** Pages visited, features used, orders placed, timestamps, and interaction patterns.
**Device Information:** Browser type, operating system, IP address, and similar technical identifiers.
**Payment Information:** Billing details, handled by our Merchant of Record (we do not store full card data).
**Communications:** The content of messages, support requests, and feedback you send us.

§4 Legal Basis for Processing
We process your personal data under the following legal bases of GDPR Article 6:
• Performance of a contract (Art. 6(1)(b)) — to operate your account, fulfil orders, and deliver videos
• Legitimate interest (Art. 6(1)(f)) — to secure, maintain, and improve the Services and prevent fraud
• Legal obligation (Art. 6(1)(c)) — to meet tax, accounting, and other statutory requirements
• Consent (Art. 6(1)(a)) — where you have given it, such as for optional marketing emails

§5 Your Uploaded Assets
When you upload images, footage, or other content to create a video:
**Processing:** Your assets are processed and edited solely to produce the Deliverable you ordered.
**Storage:** Assets are stored securely with our infrastructure providers for as long as needed to provide the Services.
**Your Control:** You can delete uploaded assets through your dashboard or by contacting us, subject to any legal retention requirements.

§6 Google Sign-In and Google User Data
We offer "Continue with Google" as an optional way to create and sign in to your Acme Studio account, using Google OAuth 2.0. This sign-in is handled through our authentication provider, Appwrite. If you choose this option, Google asks for your consent before sharing a limited set of account information with us.

**Google user data we access:** With your permission, and only through the OAuth scopes you approve, we access:
• **Email address** (.../auth/userinfo.email) — your primary Google Account email, used as your unique account identifier and to send account- and order-related messages.
• **Profile information** (.../auth/userinfo.profile) — your name and, where available, your profile picture, used to set up and personalise your Acme Studio account.
• **Account identifier** (openid) — a Google-provided ID used to securely link your Google sign-in to your Acme Studio account.

**How we use Google user data:** We use this data solely to create, authenticate, secure, and manage your Acme Studio account. We do not use Google user data to serve advertising, we do not sell or rent it, and we do not transfer it to third parties except to our authentication provider (Appwrite) acting on our behalf to operate the sign-in, or where disclosure is required by law.

**Storage and retention:** We store only the basic account data described above (such as your name and email address) as part of your account record, for as long as your account exists. Deleting your account deletes this data, subject to the retention rules in §7 (Data Retention). You can also revoke Acme Studio's access to your Google account at any time via your Google Account settings.

**Limited Use:** Acme Studio's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.

§7 Data Retention
We retain your personal data only for as long as necessary for the purposes for which it was collected:
**Account Data:** For the duration of your account, then deleted within a reasonable period after closure.
**Order & Asset Content:** Until you delete it or close your account, unless a longer period is required by law.
**Payment & Invoice Records:** Retained as required by German tax and commercial law (generally up to 10 years).
**Communications:** Retained for as long as needed to handle your request and for a reasonable period thereafter.

You can request deletion of your data at any time. We will action your request within one month, subject to legal retention obligations.

§8 Service Providers (Processors)
We use trusted third-party providers to operate the Services. They process personal data only on our behalf, under contract, and in line with applicable data protection law. The providers we currently rely on are:

{{subprocessors}}

We may update this list as our Services evolve. For questions about our processors, contact us at mail@example.com.

§9 Your Rights
Under the GDPR and other applicable laws, you have the right to:
• Access the personal data we hold about you (Art. 15)
• Request correction of inaccurate or incomplete data (Art. 16)
• Request erasure of your data (Art. 17)
• Request restriction of processing (Art. 18)
• Receive your data in a portable format (Art. 20)
• Object to certain processing (Art. 21)
• Withdraw consent at any time where processing is based on consent

To exercise these rights, contact us at mail@example.com. We will respond within one month.

§10 Cookies
We use only essential technical cookies necessary for the Services to function, such as authentication and security. We do not use advertising or non-essential tracking cookies without your consent. You can control cookies through your browser settings.

§11 Security
We implement appropriate technical and organizational measures to protect your personal data against unauthorized access, loss, or misuse, including:
• Encryption of data in transit using TLS/SSL
• Access controls and authentication mechanisms
• Regular review of our security practices
• Contracts requiring our processors to safeguard your data

However, no method of transmission or storage is completely secure, and we cannot guarantee absolute security.

§12 Children's Privacy
Our Services are not directed to children under 16, and we do not knowingly collect their personal data. If you believe a child has provided us with personal data, please contact us at mail@example.com and we will delete it.

§13 International Data Transfers
Your data is primarily processed within the European Union. Where a provider processes data outside the European Economic Area, we ensure appropriate safeguards are in place, such as the European Commission's Standard Contractual Clauses or an adequacy decision.

§14 Changes to This Policy
We may update this privacy policy from time to time. We will post the updated version here and update the "Last updated" date. For material changes, we will provide additional notice where appropriate. Your continued use of the Services after changes take effect constitutes acceptance.

§15 Supervisory Authority
If you are in the European Economic Area, you have the right to lodge a complaint with your local data protection supervisory authority. In Germany, this is the data protection authority of your federal state (Land). We encourage you to contact us first at mail@example.com so we can address your concerns directly.`,
  },
  imprint: {
    title: "Imprint",
    body: `Information according to § 5 TMG

**Acme Studio**
John Doe
123 Example Street
12345 Sample City
Germany

§ Contact
**Email:** mail@example.com

§ Responsible for Content (§ 55 Abs. 2 RStV)
John Doe
123 Example Street
12345 Sample City
Germany

§ VAT Identification Number
USt-IdNr.: [to be added] (pursuant to § 27 a UStG)

§ Dispute Resolution
The European Commission provides a platform for online dispute resolution (ODR): https://ec.europa.eu/consumers/odr

We are neither obligated nor willing to participate in dispute resolution proceedings before a consumer arbitration board.

§ Liability for Content
The contents of our pages were created with the utmost care. However, we cannot guarantee the accuracy, completeness, or timeliness of the content. As a service provider, we are responsible for our own content on these pages in accordance with § 7 para. 1 TMG.

§ Liability for Links
Our offer contains links to external websites of third parties, on whose contents we have no influence. Therefore, we cannot assume any liability for these external contents. The respective provider or operator of the linked pages is always responsible for their content.

§ Copyright
The content and works created by the site operators on these pages are subject to German copyright law. Reproduction, editing, distribution, or any kind of use beyond the limits of copyright require the written consent of the respective author or creator.`,
  },
}

/** Third-party data processors used to operate the Services. */
const SUBPROCESSORS = [
  {
    name: "Appwrite",
    purpose: "Backend, authentication, database & file storage",
    address: "Appwrite Inc., 121 Menachem Begin Rd, Tel Aviv 6701203, Israel",
    url: "https://appwrite.io/privacy",
  },
  {
    name: "Digistore24",
    purpose: "Payment processing, invoicing & merchant of record",
    address: "Digistore24 GmbH, St.-Godehard-Straße 32, 31139 Hildesheim, Germany",
    url: "https://www.digistore24.com/page/privacy",
  },
  {
    name: "Google",
    purpose: "Google sign-in (OAuth) identity provider — email, basic profile & account ID",
    address: "Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland",
    url: "https://policies.google.com/privacy",
  },
]

export const SUBPROCESSORS_TEXT = SUBPROCESSORS.map(
  (p) => `${p.name} ${p.purpose} ${p.address}`
).join(" ")

function SubprocessorsTable({ query }: { query: string }) {
  return (
    <div className="mb-4 overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Provider</th>
            <th className="px-3 py-2 font-medium">Purpose</th>
            <th className="px-3 py-2 font-medium">Address</th>
            <th className="px-3 py-2 font-medium">Legal</th>
          </tr>
        </thead>
        <tbody>
          {SUBPROCESSORS.map((p, i) => (
            <tr key={p.name} className="border-t align-top">
              <td className="px-3 py-2 font-medium text-foreground">{highlight(p.name, query, `sp-n-${i}`)}</td>
              <td className="px-3 py-2">{highlight(p.purpose, query, `sp-p-${i}`)}</td>
              <td className="px-3 py-2">{highlight(p.address, query, `sp-a-${i}`)}</td>
              <td className="px-3 py-2">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-foreground underline underline-offset-2 hover:text-primary"
                >
                  {p.url.replace(/^https?:\/\//, "")}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Wraps case-insensitive matches of `query` within plain text in a <mark>. */
function highlight(text: string, query: string, keyPrefix: string): ReactNode {
  if (!query) return text
  const lower = text.toLowerCase()
  const q = query.toLowerCase()
  const nodes: ReactNode[] = []
  let from = 0
  let idx = lower.indexOf(q)
  while (idx !== -1) {
    if (idx > from) nodes.push(text.slice(from, idx))
    nodes.push(
      <mark key={`${keyPrefix}-hl-${idx}`} className="rounded bg-primary/30 px-0.5 text-foreground">
        {text.slice(idx, idx + q.length)}
      </mark>
    )
    from = idx + q.length
    idx = lower.indexOf(q, from)
  }
  if (from < text.length) nodes.push(text.slice(from))
  return nodes
}

/** Inline renderer: handles **bold**, email addresses, URLs, and search highlight. */
function renderInline(text: string, keyPrefix: string, query = ""): ReactNode[] {
  const parts = text.split(
    /(\*\*[^*]+\*\*|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|https?:\/\/[^\s]+)/
  )
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`
    const bold = part.match(/^\*\*([^*]+)\*\*$/)
    if (bold) {
      return (
        <strong key={key} className="font-medium text-foreground">
          {highlight(bold[1], query, key)}
        </strong>
      )
    }
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a key={key} href={`mailto:${part}`} className="text-foreground underline underline-offset-2 hover:text-primary">
          {highlight(part, query, key)}
        </a>
      )
    }
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={key}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-foreground underline underline-offset-2 hover:text-primary"
        >
          {highlight(part, query, key)}
        </a>
      )
    }
    return <span key={key}>{highlight(part, query, key)}</span>
  })
}

/** Renders a single body block (heading, paragraph, list, or multi-line group). */
function renderBlock(block: string, key: string, query: string, size: LegalSize = "sm"): ReactNode {
  // Subprocessors table token
  if (block === "{{subprocessors}}") {
    return <SubprocessorsTable key={key} query={query} />
  }

  // Section heading: the block's first line starts with "§". Render that line as
  // a heading; if the block has more lines, render the remainder as its own block.
  if (block.startsWith("§")) {
    const nl = block.indexOf("\n")
    const headingText = nl === -1 ? block : block.slice(0, nl)
    const rest = nl === -1 ? "" : block.slice(nl + 1).trim()
    const heading = (
      <h3
        key={`${key}-h`}
        className={cn(
          "mt-8 mb-3 border-b border-border/60 pb-1.5 font-heading font-semibold tracking-tight text-foreground first:mt-0",
          size === "lg" ? "text-xl" : "text-base"
        )}
      >
        {highlight(headingText, query, key)}
      </h3>
    )
    if (!rest) return heading
    return (
      <Fragment key={key}>
        {heading}
        {renderBlock(rest, `${key}-body`, query, size)}
      </Fragment>
    )
  }

  // "Last updated" line
  if (/^Last updated:/i.test(block)) {
    return (
      <p key={key} className="mb-6 text-xs text-muted-foreground/70">
        {block}
      </p>
    )
  }

  const lines = block.split("\n").filter((l) => l.trim())
  const hasBullets = lines.some((l) => l.trim().startsWith("•"))

  if (hasBullets) {
    const lead = lines.filter((l) => !l.trim().startsWith("•"))
    const bullets = lines.filter((l) => l.trim().startsWith("•"))
    return (
      <div key={key} className="mb-4">
        {lead.map((l, j) => (
          <p key={`${key}-l-${j}`} className="mb-2">
            {renderInline(l, `${key}-l-${j}`, query)}
          </p>
        ))}
        <ul className="ml-5 list-disc space-y-1">
          {bullets.map((b, j) => (
            <li key={`${key}-bu-${j}`}>{renderInline(b.replace(/^•\s*/, ""), `${key}-bu-${j}`, query)}</li>
          ))}
        </ul>
      </div>
    )
  }

  // Multi-line block (e.g. address / label groups)
  if (lines.length > 1) {
    return (
      <div key={key} className="mb-4 space-y-1">
        {lines.map((l, j) => (
          <p key={`${key}-m-${j}`}>{renderInline(l, `${key}-m-${j}`, query)}</p>
        ))}
      </div>
    )
  }

  // Regular paragraph
  return (
    <p key={key} className="mb-4">
      {renderInline(block, key, query)}
    </p>
  )
}

/** Renders a legal body, grouped into sections so search can filter them. */
export function LegalBody({
  body,
  query = "",
  size = "sm",
}: {
  body: string
  query?: string
  /** `sm` for the compact modal, `lg` for the full-page legal routes. */
  size?: LegalSize
}) {
  const blocks = body.split("\n\n").map((b) => b.trim()).filter(Boolean)

  // Group blocks under their preceding "§" heading (preamble has no heading).
  type Group = { heading: string | null; blocks: string[] }
  const groups: Group[] = []
  let current: Group = { heading: null, blocks: [] }
  for (const block of blocks) {
    if (block.startsWith("§") && !block.includes("\n")) {
      if (current.heading || current.blocks.length) groups.push(current)
      current = { heading: block, blocks: [block] }
    } else {
      current.blocks.push(block)
    }
  }
  if (current.heading || current.blocks.length) groups.push(current)

  const q = query.trim().toLowerCase()
  const visible = q
    ? groups.filter((g) =>
        g.blocks
          .join("\n")
          .replace("{{subprocessors}}", SUBPROCESSORS_TEXT)
          .toLowerCase()
          .includes(q)
      )
    : groups

  if (visible.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No results for “{query}”.
      </p>
    )
  }

  return (
    <div className="text-sm leading-relaxed text-muted-foreground">
      {visible.map((g, gi) =>
        g.blocks.map((block, bi) => renderBlock(block, `g-${gi}-b-${bi}`, query, size))
      )}
    </div>
  )
}
