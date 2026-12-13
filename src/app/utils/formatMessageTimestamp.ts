export function formatMessageTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const dateOptions: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}),
  };

  const formattedDate = date.toLocaleDateString("en-US", dateOptions);
  const formattedTime = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return `${formattedDate} ${formattedTime}`;
}
