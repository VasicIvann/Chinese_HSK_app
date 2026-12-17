import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LanguageProvider, useLanguage } from "@/lib/i18n";
import { getLanguage } from "@/lib/i18n/language";

function Probe() {
  const { language, setLanguage } = useLanguage();
  return (
    <>
      <p data-testid="lang">{language}</p>
      <button onClick={() => setLanguage("fr")}>fr</button>
    </>
  );
}

describe("language chosen before signing in", () => {
  it("gives way to the account's language once it loads, in the UI and for the API", async () => {
    window.localStorage.removeItem("hsk.access_token");
    window.localStorage.setItem("hsk.language", "en");
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <LanguageProvider>
          <Probe />
        </LanguageProvider>
      </QueryClientProvider>
    );
    // Signed out: the learner picks French (e.g. on the sign-in page).
    await act(async () => screen.getByText("fr").click());
    expect(screen.getByTestId("lang")).toHaveTextContent("fr");
    // Signs in to an account saved in English: its settings arrive.
    await act(async () => {
      window.localStorage.setItem("hsk.access_token", "t");
      client.setQueryData(["account-settings"], { hsk_version: "3.0", pinyin_locked: false, language: "en" });
    });
    await waitFor(() => expect(screen.getByTestId("lang")).toHaveTextContent("en"));
    await waitFor(() => expect(getLanguage()).toBe("en")); // the X-Language header follows the same language
    window.localStorage.removeItem("hsk.access_token");
  });
});
