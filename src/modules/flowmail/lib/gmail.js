import { CLIENT_ID } from "@/shared/mail/handoff"

const SCOPE = "https://www.googleapis.com/auth/gmail.send" // can send, but not read
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"
const SCRIPT_URL = "https://accounts.google.com/gsi/client"
const TIME_LIMIT = 120_000 // ms for one email

/**
 * A problem with Gmail, with a message for the user. `kind` says what it means for the email:
 * - `rejected`: not sent, and only this email is affected
 * - `busy`: not sent, but it may work in a moment
 * - `stopped`: not sent, and the next ones would fail too
 * - `unsure`: it may have been sent
 */
export class GmailError extends Error {
  constructor(kind, message, options) {
    super(message, options)
    this.kind = kind
  }
}

let scriptPromise = null

/** Load Google's sign-in. Only called once a mailing is open, so nobody else contacts Google for it. */
export function loadSignIn() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SCRIPT_URL
    script.onload = () => resolve(window.google.accounts.oauth2)
    script.onerror = () => {
      script.remove()
      scriptPromise = null // so that it can be tried again
      reject(new GmailError("stopped", "Google's sign-in could not be loaded. Check your internet connection and any ad blocker, then try again."))
    }
    document.head.append(script)
  })
  return scriptPromise
}

/**
 * Ask the user to choose an account and allow sending. Call it from a click, or the browser blocks the window.
 * @returns {Promise<{ token: string, expiresAt: number }>} It is only ever kept in memory.
 */
export async function signIn() {
  const oauth2 = await loadSignIn()
  return new Promise((resolve, reject) => {
    const fail = (message) => reject(new GmailError("stopped", message))
    oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      prompt: "select_account",
      callback: (reply) => {
        if (reply.error) {
          fail("Google did not give permission. If this is a school or work account, its administrator may not allow it.")
        } else if (!oauth2.hasGrantedAllScopes(reply, SCOPE)) {
          fail("FlowMint was not allowed to send email. Sign in again, and tick the box that allows it.")
        } else {
          resolve({ token: reply.access_token, expiresAt: Date.now() + Number(reply.expires_in) * 1000 })
        }
      },
      error_callback: ({ type }) =>
        fail(type === "popup_failed_to_open"
          ? "Your browser blocked the Google window. Allow pop-ups for this site and try again."
          : "The Google window was closed before you finished signing in."),
    }).requestAccessToken()
  })
}

/** What a reply other than success means. */
export function toGmailError(status, body) {
  const reasons = (body?.error?.errors ?? []).map((error) => error.reason)
  const has = (...names) => reasons.some((reason) => names.includes(reason))

  if (status === 401) return new GmailError("stopped", "Your Google sign-in has ended. Sign in again to continue.")
  if (has("dailyLimitExceeded", "quotaExceeded")) {
    return new GmailError("stopped", "Gmail's sending limit is reached. Try again in 24 hours.")
  }
  if (status === 429 || has("rateLimitExceeded", "userRateLimitExceeded")) {
    return new GmailError("busy", "Gmail is not accepting more email for now. You may have reached its daily limit, so try again later, or in 24 hours.")
  }
  if (status === 403) {
    return new GmailError("stopped", "Gmail did not allow this. The account may not have Gmail, or its administrator may not allow it.")
  }
  if (status >= 500) return new GmailError("unsure", "Gmail had a problem, so this email may not have been sent.")
  return new GmailError("rejected", "Gmail did not accept this email. Check the address.")
}

/**
 * Send one email.
 * @param {string} token
 * @param {string} raw - From `buildMessage`.
 * @throws {GmailError}
 */
export async function sendMessage(token, raw) {
  let reply
  try {
    reply = await fetch(SEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(TIME_LIMIT),
    })
  } catch (err) {
    throw new GmailError("unsure", "The connection was lost, so this email may not have been sent.", { cause: err })
  }
  if (!reply.ok) throw toGmailError(reply.status, await reply.json().catch(() => null))
}
