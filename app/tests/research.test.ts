import { expect, it, vi } from "vitest";
import { retrieveSource } from "../worker/research-fetch";
const signal = new AbortController().signal;
it("pins a public IPv4 address and applies the same checks to redirects", async () => {
  const resolve = vi.fn(async (host: string) =>
    host === "source.example" ? ["93.184.216.34"] : ["10.0.0.1"],
  );
  const redirect = vi.fn(async () => ({
    status: 302,
    headers: new Headers({ location: "https://second.example/path" }),
    text: "",
  }));
  await expect(
    retrieveSource("https://source.example/start", signal, resolve, redirect),
  ).rejects.toThrow("destination_denied");
  expect(redirect).toHaveBeenCalledTimes(1);
  expect(redirect).toHaveBeenCalledWith(
    new URL("https://source.example/start"),
    "93.184.216.34",
    signal,
  );
  for (const url of [
    "http://source.example",
    "https://127.0.0.1",
    "https://[::1]",
    "https://user@source.example",
    "https://source.example:8888",
  ]) {
    await expect(
      retrieveSource(url, signal, resolve, redirect),
    ).rejects.toThrow("destination_denied");
  }
});
it("returns a bounded excerpt and treats empty content as unknown", async () => {
  const resolve = async () => ["93.184.216.34"];
  const page = (text: string) => async () => ({
    status: 200,
    headers: new Headers({ "content-type": "text/plain" }),
    text,
  });
  expect(
    (
      await retrieveSource(
        "https://source.example",
        signal,
        resolve,
        page("a".repeat(4000)),
      )
    ).excerpt.length,
  ).toBe(2000);
  await expect(
    retrieveSource("https://source.example", signal, resolve, page("  ")),
  ).rejects.toThrow("empty_source");
});
