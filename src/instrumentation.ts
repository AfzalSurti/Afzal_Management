// Next.js runs register() once when the server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { sendDeadlineReminders } = await import("@/lib/reminders");
  const check = () =>
    sendDeadlineReminders().catch((error) =>
      console.error("Deadline check failed:", error),
    );

  setTimeout(check, 10_000);
  setInterval(check, 60 * 60 * 1000); // every hour
}
