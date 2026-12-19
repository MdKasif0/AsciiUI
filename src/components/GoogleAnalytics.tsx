"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { choose, readChoice, startGoogle, stopGoogle, watchChoice, type Choice } from "@/lib/google";

const useChoice = () => useSyncExternalStore<Choice>(watchChoice, readChoice, () => "off");

/** Runs Google Analytics on every page, unless the visitor or their browser said no. It draws nothing. */
export function GoogleAnalytics() {
  const choice = useChoice();
  useEffect(() => {
    if (choice === "yes") startGoogle();
    else if (choice === "no") stopGoogle();
  }, [choice]);
  return null;
}

const STATE: Record<Choice, [string, string]> = {
  yes: ["Google Analytics is on", "Your visit is counted. Turning it off stops that in this browser and deletes the cookies."],
  no: ["Google Analytics is off", "Nothing is being counted in this browser, and no Google cookies are set."],
  off: ["Google Analytics", "It runs on asciiui.site with JavaScript on, and never on test copies of the site."],
};

/** The switch on /privacy. */
export function AnalyticsChoice() {
  const choice = useChoice(), [title, text] = STATE[choice];
  return (
    <div className="flex min-h-[112px] flex-col justify-center gap-2 rounded-lg border border-line bg-panel p-2 sm:flex-row sm:items-center sm:justify-between sm:p-4">
      <div aria-live="polite">
        <p className="text-[17px] font-medium text-ink">{title}</p>
        <p className="mt-[4px] text-[15px] leading-[1.65] text-ink-2">{text}</p>
      </div>
      {choice !== "off" && <Button className="shrink-0 self-start sm:self-auto" onClick={() => choose(choice === "yes" ? "no" : "yes")}>{choice === "yes" ? "Turn it off" : "Turn it on"}</Button>}
    </div>
  );
}
