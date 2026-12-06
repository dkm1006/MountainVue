import { createApp, defineComponent, h, isReactive, nextTick } from "vue";

import { RequestValidationError } from "../.mountainvue";
import { RequestValidationError as DetailRequestValidationError } from "../app/detail/.mountainvue";
import {
  RequestValidationError as HomeRequestValidationError,
  useServer,
} from "../app/home/.mountainvue";

const baseUrl = process.env.MOUNTAINVUE_BASE_URL!;
const serverData = JSON.parse(process.env.MOUNTAINVUE_SERVER_DATA_JSON!);
const nativeFetch = global.fetch.bind(globalThis);
const serverGlobal = globalThis as typeof globalThis & { SERVER_DATA?: unknown };

beforeAll(() => {
  serverGlobal.SERVER_DATA = serverData;
  global.fetch = ((input, init) => {
    if (typeof input === "string" && input.startsWith("/")) {
      input = new URL(input, baseUrl).toString();
    }

    const headers = new Headers(init?.headers || {});
    if (!headers.has("referer")) {
      headers.set("referer", `${baseUrl}/`);
    }

    return nativeFetch(input, {
      ...init,
      headers,
    });
  }) as typeof fetch;
});

afterAll(() => {
  global.fetch = nativeFetch;
  delete serverGlobal.SERVER_DATA;
});

describe("generated useServer integration", () => {
  it("renders sideeffect updates through the original reactive server object", async () => {
    expect(HomeRequestValidationError).toBe(RequestValidationError);
    expect(DetailRequestValidationError).toBe(RequestValidationError);

    let serverState!: ReturnType<typeof useServer>;
    const Probe = defineComponent({
      setup() {
        serverState = useServer();
        return () => h("div", `${serverState.current_count}:${serverState.render_token}`);
      },
    });

    const container = document.createElement("div");
    const app = createApp(Probe);
    app.mount(container);

    try {
      const { increment_count, increment_count_only, get_message } = serverState;
      const expectStableActions = () => {
        expect(serverState.increment_count).toBe(increment_count);
        expect(serverState.increment_count_only).toBe(increment_count_only);
        expect(serverState.get_message).toBe(get_message);
      };

      expect(isReactive(serverState)).toBe(true);
      expect(container.textContent).toBe("0:1");
      expect(
        serverState.linkGenerator.detailController({ item_id: "generated-link" }),
      ).toBe("/detail/generated-link");

      await expect(serverState.increment_count({
        requestBody: {
          // @ts-expect-error Deliberately test the server's validation error.
          count: "invalid",
        },
      })).rejects.toBeInstanceOf(RequestValidationError);
      expect((await serverState.get_message()).passthrough.message).toBe("count=0");

      await serverState.increment_count({ requestBody: { count: 1 } });
      await nextTick();
      expect(container.textContent).toBe("1:2");
      expectStableActions();

      await serverState.increment_count_only({ requestBody: { count: 2 } });
      await nextTick();
      expect(container.textContent).toBe("3:2");
      expectStableActions();
      expect((await serverState.get_message()).passthrough.message).toBe("count=3");
    } finally {
      app.unmount();
    }
  });
});
