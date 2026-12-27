import Footer from "@/components/layout/Footer"
import { ISSUES_URL } from "@/components/layout/links"
import { CAN_EMAIL } from "@/shared/mail/handoff"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"

/** Change this whenever the text below changes. */
const UPDATED = "27 December 2026"

const Part = ({ title, children }) => (
  <section className="border-t border-foreground/20 pt-8">
    <h2 className="text-xl font-bold tracking-tight">{title}</h2>
    <div className="mt-4 space-y-4 leading-relaxed text-foreground/80">{children}</div>
  </section>
)

const Points = ({ children }) => <ul className="list-disc space-y-2 pl-5">{children}</ul>

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4">{children}</a>
)

/** What FlowMint does with data. Google reads this too, before it lets everyone use FlowMail, so it has to match the code. */
export default function Privacy() {
  usePageTitle("Privacy policy")

  return (
    <>
      <main className="min-h-screen system-grid pt-28 pb-24">
        <div className="mx-auto max-w-3xl px-6">
          <PageHeader label="Privacy policy" title="Your files" accent="stay yours.">
            What FlowMint does with your data. Last updated on {UPDATED}.
          </PageHeader>

          <div className="mt-14 space-y-10">
            <Part title="In short">
              <Points>
                <li>FlowMint has no accounts and no server that receives your files. The tools run in your browser.</li>
                <li>Your designs, lists, PDFs, and images stay on your device{CAN_EMAIL && ", unless you choose to email them with FlowMail"}.</li>
                <li>FlowMint has no ads, and does not sell your data.</li>
              </Points>
            </Part>

            <Part title="What is saved in your browser">
              <p>So that you can continue later, FlowMint saves some of your work in the storage of your browser. It is not sent to us.</p>
              <Points>
                <li><strong>FlowGen:</strong> your template, its fields and settings, and the name of your CSV file.</li>
                <li><strong>FlowCode:</strong> the content and design of your QR codes.</li>
                {CAN_EMAIL && <li><strong>FlowMail:</strong> your subject, message, and settings, the name of your CSV file, and a short code for each address that you emailed, so that nobody gets the same email twice. The code is not the address, but someone with your browser and the address could check for a match.</li>}
                <li><strong>FlowImage:</strong> your last settings, including the text of a watermark.</li>
              </Points>
              <p>The rows of your lists, and the files that you open in FlowPDF and FlowImage, are not saved.</p>
              <p>Saved work stays until you delete the project, or clear the data of this site in your browser. Anyone who uses the same browser profile can open it.</p>
            </Part>

            {CAN_EMAIL && (
              <Part title="FlowMail and your Google account">
                <p>FlowMail sends emails from your own Gmail account. When you send, Google asks you to choose an account and to allow FlowMint to send email for you. This is the only permission that it asks for.</p>
                <Points>
                  <li><strong>What it can do:</strong> send the emails that you wrote, to the addresses that you chose, when you click to send.</li>
                  <li><strong>What it cannot do:</strong> read, search, change, or delete your emails, or see your contacts.</li>
                  <li><strong>What we receive:</strong> nothing. Your browser gives the emails and their files straight to Google. They do not pass through a server of ours.</li>
                  <li><strong>What is kept:</strong> Google gives your browser a temporary key, which lasts about an hour. It is only kept in memory, and is gone when you close or reload the page.</li>
                </Points>
                <p>We do not use data from your Google account for ads or to train AI, and we do not sell it or give it to anyone else. FlowMint’s use of information received from Google APIs will adhere to the <Out href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</Out>, including the Limited Use requirements.</p>
                <p>Sent emails are kept in the Sent folder of your Gmail, where you can delete them. You can take the permission away at any time in the <Out href="https://myaccount.google.com/connections">settings of your Google account</Out>.</p>
                <p>If you email other people, you are responsible for having the right to use their addresses and details.</p>
              </Part>
            )}

            <Part title="Other services">
              <p>To load and run this site, your browser contacts these services. Like any website, they see your IP address and some details of your browser.</p>
              <Points>
                <li><strong>Vercel</strong> hosts the site, and counts visits with Vercel Web Analytics. It records details such as the page address, the site that you came from, your country, and your kind of device and browser. It uses no cookies, and does not follow you to other sites. A page address can contain the random code of a project, but not its content. See the <Out href="https://vercel.com/docs/analytics/privacy-policy">privacy details of Vercel</Out>.</li>
                <li><strong>Google Fonts</strong> provides the fonts, on every page. {!CAN_EMAIL && <>See the <Out href="https://policies.google.com/privacy">privacy policy of Google</Out>.</>}</li>
                {CAN_EMAIL && <li><strong>Google sign-in and Gmail</strong> are contacted only when you use FlowMail. The sign-in is loaded when you open a mailing, and Google may use its own cookies for it. See the <Out href="https://policies.google.com/privacy">privacy policy of Google</Out>.</li>}
              </Points>
            </Part>

            <Part title="Changes and questions">
              <p>If FlowMint starts to handle data differently, this page will change first, with a new date at the top.</p>
              <p>FlowMint is an open project, so you can read its code. For a question, <Out href={ISSUES_URL}>open an issue on GitHub</Out>. Issues are public, so leave out anything private.</p>
            </Part>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
