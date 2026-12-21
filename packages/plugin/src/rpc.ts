import { Rpc } from "@opencode/plugin/rpc";

const object = { type: "object" } as const;

const deliverable = {
  type: "object",
  properties: {
    id: { type: "string" },
    path: { type: "string" },
    directory: { type: "string" },
    name: { type: "string" },
    kind: { type: "string" },
    origin: { type: "string", enum: ["agent", "auto"] },
    title: { type: "string" },
    note: { type: "string" },
    sessionID: { type: "string" },
    sessionTitle: { type: "string" },
    size: { type: "number" },
    mtime: { type: "number" },
    createdAt: { type: "number" },
    updatedAt: { type: "number" },
    sharedAt: { type: "number" },
  },
  required: ["id", "path", "directory", "name", "kind", "origin", "createdAt", "updatedAt"],
  additionalProperties: false,
} as const;

const change = {
  type: "object",
  properties: {
    id: { type: "string" },
    path: { type: "string" },
    directory: { type: "string" },
    name: { type: "string" },
    kind: { type: "string" },
    sessionID: { type: "string" },
    origin: { type: "string", enum: ["auto", "agent"] },
    at: { type: "number" },
  },
  required: ["id", "path", "directory", "name", "kind", "sessionID", "origin", "at"],
  additionalProperties: false,
} as const;

const emptyInput = { type: "object", properties: {}, additionalProperties: false } as const;

const listOutput = (item: unknown) =>
  ({
    type: "object",
    properties: { items: { type: "array", items: item } },
    required: ["items"],
    additionalProperties: false,
  }) as const;

export const PocketRpc = Rpc.define({
  id: "pocket",
  methods: {
    info: {
      input: emptyInput,
      output: {
        type: "object",
        properties: {
          version: { type: "string" },
          appUrl: { type: "string" },
          webPush: { type: "boolean" },
          nativePush: { type: "boolean" },
          vapidPublicKey: { type: "string" },
          subscriptions: { type: "number" },
          lanAddresses: { type: "array", items: { type: "string" } },
        },
        required: ["version", "webPush", "nativePush", "subscriptions"],
        additionalProperties: false,
      },
    },
    upload: {
      input: {
        type: "object",
        properties: {
          directory: { type: "string" },
          path: { type: "string" },
          data: { type: "string" },
          overwrite: { type: "boolean" },
        },
        required: ["directory", "path", "data"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          path: { type: "string" },
          size: { type: "number" },
          error: { type: "string" },
        },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    mkdir: {
      input: {
        type: "object",
        properties: {
          directory: { type: "string" },
          path: { type: "string" },
        },
        required: ["directory", "path"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          path: { type: "string" },
          error: { type: "string" },
        },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    preview: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        required: ["sessionID"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          url: { type: "string" },
          title: { type: "string" },
        },
        additionalProperties: false,
      },
    },
    setPreview: {
      input: {
        type: "object",
        properties: {
          sessionID: { type: "string" },
          url: { type: "string" },
          title: { type: "string" },
        },
        required: ["sessionID", "url"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          url: { type: "string" },
          title: { type: "string" },
        },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    clearPreview: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        required: ["sessionID"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    deliverables: {
      input: emptyInput,
      output: listOutput(deliverable),
    },
    changes: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        additionalProperties: false,
      },
      output: listOutput(change),
    },
    share: {
      input: {
        type: "object",
        properties: {
          paths: { type: "array", items: { type: "string" }, minItems: 1 },
          title: { type: "string" },
          note: { type: "string" },
          sessionID: { type: "string" },
        },
        required: ["paths"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          items: { type: "array", items: deliverable },
          urls: { type: "array", items: { type: "string" } },
        },
        required: ["items", "urls"],
        additionalProperties: false,
      },
    },
    remove: {
      input: {
        type: "object",
        properties: { id: { type: "string" } },
        required: ["id"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    clearChanges: {
      input: {
        type: "object",
        properties: { sessionID: { type: "string" } },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" } },
        required: ["ok"],
        additionalProperties: false,
      },
    },
    subscribe: {
      input: {
        type: "object",
        properties: {
          endpoint: { type: "string" },
          keys: {
            type: "object",
            properties: {
              p256dh: { type: "string" },
              auth: { type: "string" },
            },
            required: ["p256dh", "auth"],
            additionalProperties: false,
          },
          expirationTime: { type: "number" },
          userAgent: { type: "string" },
        },
        required: ["endpoint", "keys"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" }, count: { type: "number" } },
        required: ["ok", "count"],
        additionalProperties: false,
      },
    },
    unsubscribe: {
      input: {
        type: "object",
        properties: { endpoint: { type: "string" } },
        required: ["endpoint"],
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: { ok: { type: "boolean" }, count: { type: "number" } },
        required: ["ok", "count"],
        additionalProperties: false,
      },
    },
    testNotification: {
      input: {
        type: "object",
        properties: {
          title: { type: "string" },
          body: { type: "string" },
        },
        additionalProperties: false,
      },
      output: {
        type: "object",
        properties: {
          ok: { type: "boolean" },
          webSent: { type: "number" },
          webFailed: { type: "number" },
          native: { type: "boolean" },
          errors: { type: "array", items: { type: "string" } },
        },
        required: ["ok", "webSent", "webFailed", "native"],
        additionalProperties: false,
      },
    },
  },
  events: {
    updated: {
      schema: {
        type: "object",
        properties: { reason: { type: "string" } },
        required: ["reason"],
        additionalProperties: false,
      },
    },
  },
});

export type PocketRpcDef = typeof PocketRpc;

/** Shapes shared with the PWA (kept loose: these mirror src/types.ts). */
export type PocketInfo = {
  version: string;
  appUrl?: string;
  webPush: boolean;
  nativePush: boolean;
  vapidPublicKey?: string;
  subscriptions: number;
  lanAddresses?: string[];
};

export type PocketDeliverable = {
  id: string;
  path: string;
  directory: string;
  name: string;
  kind: string;
  origin: "agent" | "auto";
  title?: string;
  note?: string;
  sessionID?: string;
  sessionTitle?: string;
  size?: number;
  mtime?: number;
  createdAt: number;
  updatedAt: number;
  sharedAt?: number;
};

export type PocketChange = {
  id: string;
  path: string;
  directory: string;
  name: string;
  kind: string;
  sessionID: string;
  origin: "auto" | "agent";
  at: number;
};

export type PocketShareResult = { items: PocketDeliverable[]; urls: string[] };
export type PocketNotificationResult = {
  ok: boolean;
  webSent: number;
  webFailed: number;
  native: boolean;
  errors?: string[];
};

// Keep `object` referenced for future schema helpers without tripping noUnusedLocals.
export const _schemaObject = object;
