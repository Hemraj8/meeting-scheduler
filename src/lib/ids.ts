/** Postgres throws on an id that isn't a UUID. Checking first turns that into "not found". */
export const isUuid = (text: string) =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text);
