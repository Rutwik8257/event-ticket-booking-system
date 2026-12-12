export const formatPrice = (paise: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);

export const formatDate = (date: string): string =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

export const hasStarted = (date: string): boolean =>
  new Date(date).getTime() <= Date.now();

export const canBookEvent = (
  event: { dateTime: string; seatsAvailable: number }
): boolean =>
  !hasStarted(event.dateTime) &&
  event.seatsAvailable > 0;

export const toLocalDateTime = (date: string): string => {
  const value = new Date(date);

  value.setMinutes(
    value.getMinutes() - value.getTimezoneOffset()
  );

  return value.toISOString().slice(0, 16);
};