export function jidToPhone(jid: string): string {
  return jid.split("@")[0] || jid;
}
