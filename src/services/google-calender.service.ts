import {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_CALENDAR_ID,
  GOOGLE_REDIRECT_URI,
  GOOGLE_SENDER_EMAIL,
} from "../config/env.js";
import { google } from "googleapis";
import { findBookingById } from "../repositories/booking.repository.js";
import { getProjectGoogleRefreshToken } from "../repositories/google-token.repository.js";
import { notFound } from "../utils/api-error.js";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/userinfo.email",
];

export async function isProjectCalendarConfigured(): Promise<boolean> {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    return false;
  }
  return Boolean(await getProjectGoogleRefreshToken());
}

export function getGoogleOauthClient(): InstanceType<
  typeof google.auth.OAuth2
> {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new Error("Google OAuth is not configured");
  }

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
  );
}

export function getSetupAuthUrl() {
  const client = getGoogleOauthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state: "setup",
  });
}

export async function exchangeSetupCode(code: string) {
  const client = getGoogleOauthClient();

  const { tokens } = await client.getToken(code);

  if (!tokens.refresh_token) {
    throw new Error("No refresh token found");
  }

  client.setCredentials(tokens);

  const oauth2 = google.oauth2({
    version: "v2",
    auth: client,
  }); // using this oauth2 object we can get the user's info

  const { data } = await oauth2.userinfo.get();

  return {
    refreshToken: tokens.refresh_token,
    email: data.email ?? GOOGLE_SENDER_EMAIL,
  };
}

export async function getGoogleCalendarClient(): Promise<InstanceType<
  typeof google.auth.OAuth2
>> {
  const refreshToken = await getProjectGoogleRefreshToken();
  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REDIRECT_URI ||
    !refreshToken
  ) {
    throw new Error("Google project calendar is not configured");
  }

  const client = getGoogleOauthClient();
  client.setCredentials({ refresh_token: refreshToken });
  return client;
}

export async function createGoogleCalendarEvent(bookingId: number) {
  const booking = await findBookingById(bookingId);
  if (!booking || booking.status !== "CONFIRMED") {
    throw notFound("Booking not found or not confirmed");
  }

  const calendar = google.calendar({
    version: "v3",
    auth: await getGoogleCalendarClient(),
  });
  const event = await calendar.events.insert({
    calendarId: GOOGLE_CALENDAR_ID,
    conferenceDataVersion: 1,
    sendUpdates: "all",
    requestBody: {
      summary: `${booking.eventType.title} with ${booking.host.name} is confirmed`,
      description: [
        booking.eventType.description,
        booking.inviteeNotes ? `Invitee note: ${booking.inviteeNotes}` : "",
      ].filter(Boolean).join("\n\n"),
      start: {
        dateTime: booking.slot.startAt.toISOString(),
        timeZone: booking.host.timezone,
      },
      end: {
        dateTime: booking.slot.endAt.toISOString(),
        timeZone: booking.host.timezone,
      },
      attendees: [
        { email: booking.host.email, displayName: booking.host.name },
        { email: booking.inviteeEmail, displayName: booking.inviteeName },
      ],
      conferenceData: {
        createRequest: {
          requestId: booking.id.toString(),
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    },
  });

  const meetLink =
    event.data.conferenceData?.entryPoints?.find(
      (entry) => entry.entryPointType === "video",
    )?.uri ??
    event.data.hangoutLink ??
    null;
  if (!event.data.id || !meetLink) {
    throw new Error("Failed to create Google Calendar event");
  }

  return { meetLink, calendarEventId: event.data.id };
}
