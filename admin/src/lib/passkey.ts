// The browser half of a passkey: the API's WebAuthn options arrive as JSON with base64url bytes, the browser wants
// ArrayBuffers, and the answer goes back as JSON again. Written out rather than PublicKeyCredential.parse*FromJSON,
// which older phone browsers still lack.
const bytes = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0)).buffer;
const text = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

type Descriptor = { id: string; type: "public-key"; transports?: AuthenticatorTransport[] };
const descriptors = (list?: Descriptor[]) => (list ?? []).map((c) => ({ ...c, id: bytes(c.id) }));

export const passkeysSupported = () => typeof window !== "undefined" && "PublicKeyCredential" in window && !!navigator.credentials;

// For useSyncExternalStore: what the browser offers never changes once the page is open, and the server knows nothing.
export const noSubscription = () => () => {};
// "first" on a phone, where a fingerprint beats typing a password and a code on a small keyboard.
export const passkeyPlacement = (): "none" | "first" | "also" =>
  passkeysSupported() ? (matchMedia("(pointer: coarse)").matches ? "first" : "also") : "none";

// The person closed the browser's prompt or it timed out: not an error worth a red alert.
export const cancelled = (error: unknown) => error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "AbortError");

export async function createPasskey(optionsJson: string): Promise<string> {
  const o = JSON.parse(optionsJson);
  const publicKey = { ...o, challenge: bytes(o.challenge), user: { ...o.user, id: bytes(o.user.id) }, excludeCredentials: descriptors(o.excludeCredentials) };
  return answer((await navigator.credentials.create({ publicKey })) as PublicKeyCredential);
}

export async function getPasskey(optionsJson: string): Promise<string> {
  const o = JSON.parse(optionsJson);
  const publicKey = { ...o, challenge: bytes(o.challenge), allowCredentials: descriptors(o.allowCredentials) };
  return answer((await navigator.credentials.get({ publicKey })) as PublicKeyCredential);
}

function answer(credential: PublicKeyCredential) {
  const r = credential.response;
  const response: Record<string, unknown> = { clientDataJSON: text(r.clientDataJSON) };
  if (r instanceof AuthenticatorAttestationResponse) {
    response.attestationObject = text(r.attestationObject);
    response.transports = r.getTransports?.() ?? [];
  } else {
    const a = r as AuthenticatorAssertionResponse;
    response.authenticatorData = text(a.authenticatorData);
    response.signature = text(a.signature);
    response.userHandle = a.userHandle ? text(a.userHandle) : null;
  }
  return JSON.stringify({
    id: credential.id,
    rawId: text(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment,
    response,
    clientExtensionResults: credential.getClientExtensionResults(),
  });
}
