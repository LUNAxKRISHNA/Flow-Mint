/** Kinds of content for a single code, with the fields of their form. */
export const CONTENT_TYPES = {
  text: {
    label: "Link or text",
    detail: "A website, a form, or any words",
    fields: [{ key: "value", label: "Link or text", type: "textarea", placeholder: "https://example.com" }],
  },
  wifi: {
    label: "Wi-Fi",
    detail: "Guests join without typing the password",
    fields: [
      { key: "ssid", label: "Network name" },
      { key: "security", label: "Security", options: { WPA: "WPA or WPA2", WEP: "WEP", nopass: "No password" } },
      { key: "password", label: "Password", hideWhen: (values) => values.security === "nopass" },
      { key: "hidden", label: "The network is hidden", type: "checkbox" },
    ],
  },
  contact: {
    label: "Business card",
    detail: "Saves a person to the phone's contacts",
    fields: [
      { key: "firstName", label: "First name" },
      { key: "lastName", label: "Last name" },
      { key: "jobTitle", label: "Job title" },
      { key: "organisation", label: "Company" },
      { key: "phone", label: "Phone", type: "tel", placeholder: "+91 98765 43210" },
      { key: "email", label: "Email", type: "email", placeholder: "name@example.com" },
      { key: "website", label: "Website", type: "url", placeholder: "example.com" },
    ],
  },
}

/** Values of every form, so that switching between them loses nothing. */
export function emptyContent(type = "text") {
  return { type, text: {}, wifi: { security: "WPA" }, contact: {} }
}

/** Designs made before the business card had separate forms for an email and a phone number. */
export function upgradeContent(content) {
  const { email, phone, ...rest } = content
  if (!email && !phone) return content
  const contact = { phone: phone?.number, email: email?.to, ...rest.contact }
  return { ...rest, contact, type: CONTENT_TYPES[rest.type] ? rest.type : "contact" }
}

const clean = (value) => (value ?? "").trim()
const dial = (value) => clean(value).replace(/[^\d+*#,;]/g, "")
const withScheme = (link) => (/^[a-z][\w+.-]*:\/\//i.test(link) ? link : `https://${link}`)
const escapeWifi = (value) => value.replace(/[\\;,:"]/g, "\\$&")
const escapeCard = (value) => clean(value).replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n")

const BUILDERS = {
  text: ({ value }) => clean(value),

  wifi: ({ ssid, security, password, hidden }) => {
    if (!ssid || (security !== "nopass" && !password)) return ""
    const secret = security === "nopass" ? "" : `P:${escapeWifi(password)};`
    return `WIFI:T:${security};S:${escapeWifi(ssid)};${secret}${hidden ? "H:true;" : ""};`
  },

  contact: ({ firstName, lastName, jobTitle, organisation, phone, email, website }) => {
    const name = [firstName, lastName].map(clean).filter(Boolean).join(" ") || clean(organisation)
    if (!name) return ""
    return [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${escapeCard(lastName)};${escapeCard(firstName)};;;`,
      `FN:${escapeCard(name)}`,
      clean(organisation) && `ORG:${escapeCard(organisation)}`,
      clean(jobTitle) && `TITLE:${escapeCard(jobTitle)}`,
      dial(phone) && `TEL:${dial(phone)}`,
      clean(email) && `EMAIL:${escapeCard(email)}`,
      clean(website) && `URL:${withScheme(clean(website))}`,
      "END:VCARD",
    ].filter(Boolean).join("\r\n")
  },
}

/** The text that phones understand, or "" while something needed is missing. */
export const buildText = (content) => BUILDERS[content.type](content[content.type])

/** What is still needed before there is a code. */
export const MISSING = {
  text: "Enter a link or some text.",
  wifi: "Enter the network name and its password.",
  contact: "Enter a name or a company.",
}

/** "example.com" without "https://" is only text to many phones. */
export const looksLikeBareLink = (text) => /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(text)
