import webpush from "web-push";
import type { PocketState } from "./types.js";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

const VAPID_SUBJECT = "mailto:opencode-pocket@users.noreply.github.com";

export function generateVapid(): { publicKey: string; privateKey: string } {
  const keys = webpush.generateVAPIDKeys();
  return { publicKey: keys.publicKey, privateKey: keys.privateKey };
}

export interface WebPushResult {
  sent: number;
  failed: number;
  gone: string[];
  errors: string[];
}

export async function sendWebPush(state: PocketState, payload: PushPayload): Promise<WebPushResult> {
  const result: WebPushResult = { sent: 0, failed: 0, gone: [], errors: [] };
  if (!state.vapid || state.subscriptions.length === 0) return result;

  try {
    webpush.setVapidDetails(VAPID_SUBJECT, state.vapid.publicKey, state.vapid.privateKey);
  } catch (error) {
    result.errors.push(String(error));
    return result;
  }

  const body = JSON.stringify(payload);
  for (const sub of state.subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: sub.keys,
          expirationTime: sub.expirationTime ?? null,
        },
        body,
        { TTL: 60 * 60 * 24, urgency: "normal" },
      );
      result.sent++;
    } catch (error: any) {
      result.failed++;
      const status = error?.statusCode;
      if (status === 404 || status === 410) {
        result.gone.push(sub.endpoint);
      } else {
        result.errors.push(`${status ?? "error"}: ${String(error?.body ?? error?.message ?? error)}`.slice(0, 240));
      }
    }
  }
  return result;
}
